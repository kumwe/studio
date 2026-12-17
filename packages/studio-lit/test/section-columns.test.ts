import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CORE_LAYOUT_BLOCK_TYPES as layout,
  createCoreProductionPatterns,
} from '@kumwe/studio-core';
import type { BlueprintNode } from '@kumwe/studio-protocol';
import { createBlueprintFixture, createStudioConfigurationFixture } from '@kumwe/studio-testkit';
import { defineKumweStudio, KumweStudioElement } from '../src/index.js';
import { STUDIO_LOCAL_CANVAS_VIEWPORTS } from '../src/local-canvas.js';

afterEach(() => {
  document.body.replaceChildren();
});

function hero() {
  const section = createCoreProductionPatterns().find((p) => p.id === 'studio.pattern/hero')
    ?.roots[0];
  if (!section) throw new Error('Missing hero fixture');
  return structuredClone(section);
}

async function mount(section = hero(), mode: 'blueprint' | 'read-only' | 'hybrid' = 'blueprint') {
  defineKumweStudio();
  const shell = new KumweStudioElement();
  const session = createStudioConfigurationFixture({
    composite: mode === 'hybrid' ? 'hybrid' : 'single',
    sessionState: mode === 'read-only' ? 'read-only' : 'editable',
  });
  session.preview.initialViewport = 'expanded';
  shell.configuration = { session };
  shell.viewports = [...STUDIO_LOCAL_CANVAS_VIEWPORTS];
  shell.document = createBlueprintFixture({ roots: [section] });
  document.body.append(shell);
  await shell.updateComplete;
  shell.selectNode(section.id);
  shell.revealInspector();
  await shell.updateComplete;
  function find(selector: string) {
    const element = shell.shadowRoot?.querySelector<HTMLButtonElement>(selector);
    if (!element) throw new Error(`Missing ${selector}`);
    return element;
  }
  function row() {
    const result = shell.document?.roots[0]?.slots.content?.find(
      (child) => child.type === layout.columns,
    );
    if (!result) throw new Error('No columns in section');
    return result;
  }
  function count() {
    const result = shell.shadowRoot?.querySelector<HTMLSelectElement>(
      '.inspector-content[open] .column-count',
    );
    if (!result) throw new Error('Missing columns control');
    return result;
  }
  async function choose(value: number) {
    const select = count();
    select.value = String(value);
    select.dispatchEvent(new Event('change'));
    await shell.updateComplete;
  }
  return { shell, find, row, count, choose };
}

describe('Section and Columns controls', () => {
  it('wraps mixed content as one undoable host edit, retaining node ids, order and dynamic bindings', async () => {
    const section = hero();
    const children = section.slots.content?.[0]?.slots.items;
    if (!children?.[0]) throw new Error('Missing hero content');
    section.slots.content = children;
    children[0].bindings.text = {
      source: { kind: 'entry-field', fieldPath: ['headline'] },
      onError: 'error',
      onNull: 'empty',
      transforms: [],
    };
    const original = structuredClone(section);
    const { shell, row, count, choose } = await mount(section);
    expect(count().value).toBe('1');
    expect(count().options).toHaveLength(12);
    const changes = vi.fn();
    shell.addEventListener('studio-document-change', changes);
    await choose(4);
    expect(changes).toHaveBeenCalledTimes(1);
    expect(shell.selection).toEqual([section.id]);
    expect(count().value).toBe('4');
    expect(row().properties.columns).toBe(1);
    expect(row().responsive?.columns).toEqual({ medium: 2, expanded: 4 });
    expect(row().slots.items).toHaveLength(4);
    expect(row().slots.items?.[0]?.slots.items).toEqual(original.slots.content);
    shell.undo();
    await shell.updateComplete;
    expect(shell.document?.roots).toEqual([original]);
    shell.redo();
    await shell.updateComplete;
    expect(row().slots.items?.[0]?.slots.items).toEqual(original.slots.content);
  });

  it('adds columns to an empty section and reflows existing cells without duplicating them', async () => {
    const section = hero();
    section.slots.content = [];
    const { shell, find, row, choose, count } = await mount(section);
    find('.column-add').click();
    await shell.updateComplete;
    expect(row().slots.items).toHaveLength(2);
    expect(count().value).toBe('2');
    find('.column-add').click();
    await shell.updateComplete;
    expect(row().slots.items).toHaveLength(3);
    await choose(12);
    expect(count().value).toBe('12');
    const cells = structuredClone(row().slots.items);
    expect(cells).toHaveLength(12);
    await choose(2);
    expect(count().value).toBe('2');
    expect(row().slots.items).toEqual(cells);
    await choose(12);
    expect(row().slots.items).toEqual(cells);
    find('.column-add').click();
    await shell.updateComplete;
    expect(count().value).toBe('12');
    expect(row().slots.items).toHaveLength(13);
  });

  it('opens a column directly from Section and returns to the same cell', async () => {
    const { shell, find, choose } = await mount(hero());
    await choose(4);
    const position = '.column-cells[data-columns="4"] button[data-node-id="hero-stack"]';
    const selection = shell.selection;
    find(position).click();
    await shell.updateComplete;
    expect(shell.selection).toEqual(['hero-stack']);
    find('button.panel-back').click();
    await shell.updateComplete;
    expect(shell.selection).toEqual(selection);
    expect(shell.shadowRoot?.activeElement).toBe(find(position));
  });

  it('reuses a single stack and opens the selected column, with Back restoring focus', async () => {
    const section = hero();
    const { shell, row, find, choose } = await mount(section);
    await choose(4);
    expect(row().slots.items?.[0]).toEqual(section.slots.content?.[0]);
    find(`button.inspector-item[data-node-id="${row().id}"]`).click();
    await shell.updateComplete;
    const position = '.column-cells[data-columns="4"] button[data-node-id="hero-stack"]';
    find(position).click();
    await shell.updateComplete;
    expect(shell.selection).toEqual(['hero-stack']);
    find('button.panel-back').click();
    await shell.updateComplete;
    expect(shell.selection).toEqual([row().id]);
    expect(shell.shadowRoot?.activeElement).toBe(find(position));
  });

  it('changes only the chosen viewport and leaves siblings outside existing rows', async () => {
    const section = hero();
    const columns: BlueprintNode = {
      type: layout.columns,
      id: 'row',
      version: '1.0.0',
      authoring: { mode: 'structural' },
      properties: { columns: 1 },
      bindings: {},
      responsive: { columns: { expanded: 4, medium: 2 } },
      slots: { items: [] },
    };
    const second = { ...structuredClone(columns), id: 'row-two' };
    section.slots.content?.push(columns, second);
    const { shell, row, find, choose, count } = await mount(section);
    expect(shell.shadowRoot?.querySelectorAll('.column-count')).toHaveLength(2);
    find('.viewport-switcher [data-viewport-id="medium"]').click();
    await shell.updateComplete;
    expect(count().value).toBe('2');
    await choose(3);
    expect(row().responsive?.columns).toEqual({ expanded: 4, medium: 3 });
    expect(row().properties.columns).toBe(1);
    find('.viewport-switcher [data-viewport-id="compact"]').click();
    await shell.updateComplete;
    await choose(2);
    expect(row().properties.columns).toBe(2);
    expect(row().responsive?.columns).toEqual({ expanded: 4, medium: 3 });
    expect(shell.document?.roots[0]?.slots.content?.[0]).toEqual(section.slots.content?.[0]);
    expect(shell.document?.roots[0]?.slots.content?.[2]).toEqual(second);
  });

  it('checks permissions throughout a subtree before offering to move it', async () => {
    const section = hero();
    const nested = section.slots.content?.[0]?.slots.items?.[0];
    if (!nested) throw new Error('Missing heading');
    nested.authoring.requiredPermission = 'studio.test/layout';
    const { count, find } = await mount(section);
    expect(count().disabled).toBe(true);
    expect(find('.column-add').disabled).toBe(true);
  });

  it('keeps hybrid edits structural and preserves the original stack', async () => {
    const section = hero();
    section.authoring = { mode: 'structural' };
    const { count, choose, row } = await mount(section, 'hybrid');
    expect(count().disabled).toBe(false);
    await choose(2);
    expect(row().slots.items?.[0]).toEqual(section.slots.content?.[0]);
    expect(count().disabled).toBe(true);
  });

  it('does not expose structural changes in a read-only session or a locked hybrid region', async () => {
    const { find, count, shell } = await mount(hero(), 'read-only');
    expect(count().disabled).toBe(true);
    expect(find('.column-add').disabled).toBe(true);
    shell.remove();
    const section = hero();
    section.authoring = { mode: 'content' };
    const hybrid = await mount(section, 'hybrid');
    expect(hybrid.count().disabled).toBe(true);
    expect(hybrid.find('.column-add').disabled).toBe(true);
  });
});
