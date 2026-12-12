import { describe, expect, it, vi } from 'vitest';
import type { BlueprintNode, JsonValue } from '@kumwe/studio-protocol';
import { renderStudioWeb } from '../src/index.js';

const coordinate = { type: 'org.example/field', version: '1.0.0' } as const;

function field(value: JsonValue): BlueprintNode {
  return {
    ...coordinate,
    id: 'sample',
    authoring: { mode: 'content' },
    bindings: {
      value: {
        source: { kind: 'static-value', value },
        onError: 'error',
        onNull: 'empty',
        transforms: [],
      },
    },
    slots: {},
    properties: {},
  };
}

describe('local field projection', () => {
  it.each<{ valueType: string; value: JsonValue; text: string }>([
    { valueType: 'text', value: '<p> & hello', text: '&lt;p&gt; &amp; hello' },
    { valueType: 'integer', value: 0, text: '0' },
    { valueType: 'boolean', value: false, text: 'false' },
    { valueType: 'decimal', value: '1.200', text: '1.200' },
    { valueType: 'decimal', value: 1.5, text: '1.5' },
    { valueType: 'date', value: '2026-11-30', text: '2026-11-30' },
    { valueType: 'date-time', value: '2026-11-30T12:00:00Z', text: '2026-11-30T12:00:00Z' },
    {
      valueType: 'media',
      value: { src: '/private', alt: '<photo>', id: 'asset' },
      text: '&lt;photo&gt;',
    },
    {
      valueType: 'resource',
      value: { url: '/private', label: 'Title', id: 'item' },
      text: 'Title',
    },
    { valueType: 'resource', value: { id: 'item' }, text: 'item' },
    {
      valueType: 'rich-text',
      value: {
        content: [{ text: 'Hi ', marks: [{ href: '/private' }] }, { content: [{ text: '<img>' }] }],
      },
      text: 'Hi &lt;img&gt;',
    },
    { valueType: 'integer', value: '7', text: '' },
    { valueType: 'boolean', value: 1, text: '' },
    { valueType: 'text', value: { text: 'unavailable' }, text: '' },
    { valueType: 'text', value: null, text: '' },
    { valueType: 'media', value: { src: '/private' }, text: '' },
  ])('projects $valueType as inert text ($text)', async ({ valueType, value, text }) => {
    const resolveMedia = vi.fn();
    const result = await renderStudioWeb(
      { roots: [field(value)] },
      { localFields: [{ ...coordinate, valueType }], resolveMedia },
    );
    const element = valueType === 'rich-text' ? 'article' : 'p';
    expect(result.html).toContain(`<${element} data-studio-part="value">${text}</${element}>`);
    expect(result.html).not.toContain('/private');
    expect(result.enhancements).toEqual([]);
    expect(resolveMedia).not.toHaveBeenCalled();
  });

  it('requires explicit, exact field admission before resolving a value', async () => {
    const resolveBinding = vi.fn();
    const document = { roots: [field('private')] };
    const exact = { ...coordinate, valueType: 'text' };
    for (const context of [
      {},
      { localFields: [{ ...exact, version: '2.0.0' }] },
      { localFields: [{ ...exact, valueType: 'custom' }] },
    ]) {
      const result = await renderStudioWeb(document, { ...context, resolveBinding });
      expect(result.html).toContain('Unsupported Studio block org.example/field');
      expect(result.html).not.toContain('private');
    }
    expect(resolveBinding).not.toHaveBeenCalled();
  });

  it('bounds Unicode without splitting a code point or interpreting markup', async () => {
    const text = '🌻'.repeat(99_999);
    const result = await renderStudioWeb(
      { roots: [field({ content: [{ text }, { text: '<tail' }] })] },
      { localFields: [{ ...coordinate, valueType: 'rich-text' }] },
    );
    expect(result.html).toContain(`${text}&lt;</article>`);
  });
});
