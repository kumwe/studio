import { CORE_PRODUCTION_BLOCK_TYPES, CORE_PRODUCTION_PATTERN_IDS } from '@kumwe/studio-core';
import { render, type TemplateResult } from 'lit';
import { describe, expect, it } from 'vitest';
import {
  renderBlockPreview,
  renderColumnsPreview,
  renderPatternPreview,
} from '../src/block-preview.js';

function drawing(template: TemplateResult): string {
  const tile = document.createElement('button');
  render(template, tile);
  const visual = tile.querySelector('svg');
  expect(visual?.getAttribute('aria-hidden')).toBe('true');
  expect(visual?.getAttribute('focusable')).toBe('false');
  expect(tile.textContent.trim()).toBe('');
  const paths = Array.from(tile.querySelectorAll('path'), (path) => path.getAttribute('d'));
  expect(paths.length).toBeGreaterThan(0);
  return paths.join(' ');
}

describe('visual library', () => {
  it('distinguishes each built-in block, layout preset and starter pattern from the fallback', () => {
    const images = [
      ...Object.values(CORE_PRODUCTION_BLOCK_TYPES).map(renderBlockPreview),
      ...CORE_PRODUCTION_PATTERN_IDS.map(renderPatternPreview),
      ...[2, 3, 4].map(renderColumnsPreview),
      renderBlockPreview('example/other'),
    ];
    expect(new Set(images.map(drawing)).size).toBe(images.length);
  });

  it('keeps unrelated contributions with familiar names on the same static fallback', () => {
    const fallback = drawing(renderBlockPreview('example/other'));
    expect(drawing(renderBlockPreview('example/image'))).toBe(fallback);
    expect(drawing(renderPatternPreview('example/hero'))).toBe(fallback);
  });
});
