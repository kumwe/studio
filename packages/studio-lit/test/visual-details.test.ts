import { afterEach, describe, expect, it } from 'vitest';
import { createCoreProductionPatterns } from '@kumwe/studio-core';
import { createBlueprintFixture, createStudioConfigurationFixture } from '@kumwe/studio-testkit';
import {
  defineKumweStudio,
  KumweStudioElement,
  type StudioDocumentChangeDetail,
} from '../src/index.js';
import { STUDIO_LOCAL_CANVAS_VIEWPORTS } from '../src/local-canvas.js';

afterEach(() => {
  document.body.replaceChildren();
});

const animation = '[data-scalar-key="property:design.animation"] select';
const gridEntry = '.outline-entry[data-node-id="features"]';
const cardEntry = '.inspector-item[data-node-id="feature-one"]';

function entry(title: string) {
  return {
    read: (path: readonly string[]) => (path[0] === 'title' ? title : undefined),
    write: () => {
      throw new Error('Visual editing must not write to the Entry.');
    },
  };
}

async function mount(mode: 'editable' | 'read-only' | 'legacy' = 'editable') {
  defineKumweStudio();
  const shell = new KumweStudioElement();
  const session = createStudioConfigurationFixture({
    sessionState: mode === 'read-only' ? 'read-only' : 'editable',
  });
  if (mode !== 'legacy') {
    session.hostCapabilities.capabilities.push(
      { id: 'studio.renderer/typography', version: '1.0.0' },
      { id: 'studio.renderer/page-typography', version: '1.0.0' },
      { id: 'studio.renderer/motion', version: '1.0.0' },
    );
  }
  shell.configuration = { session };
  shell.entryValues = entry('Current title');
  const patterns = structuredClone(createCoreProductionPatterns());
  const section = patterns.find((pattern) => pattern.id === 'studio.pattern/hero')?.roots[0];
  const grid = patterns.find((pattern) => pattern.id === 'studio.pattern/feature-grid')?.roots[0];
  const first = grid?.slots.items?.[0];
  const action = section?.slots.content?.[0]?.slots.items?.find(
    (node) => node.id === 'hero-action',
  );
  if (!section || !grid || !first || !action) throw new Error('Missing feature grid fixture');
  section.slots.content = [grid];
  first.slots.actions = [action];
  first.bindings.title = {
    source: { kind: 'entry-field', fieldPath: ['title'] },
    onError: 'error',
    onNull: 'empty',
    transforms: [],
  };
  first.properties.design = { animation: 'fade' };
  shell.document = createBlueprintFixture({ roots: [section] });
  document.body.append(shell);
  await shell.updateComplete;
  const root = shell.shadowRoot;
  if (!root) throw new Error('Missing Studio shadow root');

  const changes: StudioDocumentChangeDetail[] = [];
  shell.addEventListener('studio-document-change', (event) => {
    changes.push((event as CustomEvent<StudioDocumentChangeDetail>).detail);
  });
  function card() {
    const result = shell.document?.roots[0]?.slots.content?.[0]?.slots.items?.[0];
    if (!result) throw new Error('Missing first card');
    return result;
  }
  function find(selector: string) {
    const element = shell.shadowRoot?.querySelector<HTMLElement>(selector);
    if (!element) throw new Error(`Missing ${selector}`);
    return element;
  }
  function field(selector: string) {
    const input = find(selector);
    if (!(input instanceof HTMLInputElement || input instanceof HTMLSelectElement)) {
      throw new Error(`Expected an input or select for ${selector}`);
    }
    return input;
  }
  async function click(selector: string) {
    find(selector).click();
    await shell.updateComplete;
  }
  async function change(selector: string, value: string) {
    const input = field(selector);
    input.value = value;
    input.dispatchEvent(new Event('change'));
    await shell.updateComplete;
  }
  async function openCard() {
    await click(gridEntry);
    await click(cardEntry);
  }
  return { shell, root, changes, card, find, field, click, change, openCard, first };
}

describe('Studio grid and visual editing', () => {
  it('edits page styles without selecting a block, and returns to the previous field with local exceptions intact', async () => {
    const { shell, root, changes, click, change, openCard, first, find, card } = await mount();
    const outer = 'aside.outline .page-style-link';
    const inner = 'aside.inspector .page-style-link';
    const back = 'aside.inspector .panel-back';
    await click(outer);
    await change('[data-style=font]', 'serif');
    expect(shell.document?.typography).toEqual({ heading: { font: 'serif' } });
    expect(changes.at(-1)?.command?.type).toBe('studio.command/set-page-typography');
    expect(card()).toEqual(first);
    await click(back);
    expect(root.activeElement).toBe(find(outer));
    await openCard();
    await click('.text-style-link');
    await click('.text-style-parts button:last-child');
    await change('[data-style=decoration]', 'overline');
    await click(inner);
    expect(find('.text-style-parts button:last-child').getAttribute('aria-pressed')).toBe('true');
    await change('[data-style=font]', 'system');
    expect(shell.document?.typography).toEqual({
      heading: { font: 'serif' },
      body: { font: 'system' },
    });
    expect(card().typography).toEqual({ body: { decoration: 'overline' } });
    await click(back);
    expect(root.activeElement).toBe(find(inner));
    expect(find('.inspector-settings[open] [data-style=font] option').textContent).toContain(
      'Page',
    );
    expect(card().bindings).toEqual(first.bindings);
    expect(shell.selection).toEqual([first.id]);
    await click(inner);
    await click('.text-style-header button');
    expect(shell.document?.typography).toEqual({ heading: { font: 'serif' } });
    await click(back);
    await click(back);
    expect(shell.selection).toEqual(['features']);
  });

  it('shows a grid once in the section, opens its items, and keeps rearranging available', async () => {
    const { root, shell, click, find, changes } = await mount();
    expect(
      [...root.querySelectorAll('.outline-entry')].map((button) =>
        button.getAttribute('data-node-id'),
      ),
    ).toEqual(['hero', 'features']);
    await click(gridEntry);
    expect(shell.selection).toEqual(['features']);
    expect(root.querySelectorAll('.inspector-content[open] .inspector-item')).toHaveLength(3);
    expect(find('.inspector-item[data-node-id="feature-two"]').textContent).toContain(
      'Feature two',
    );
    await click(cardEntry);
    expect(shell.selection).toEqual(['feature-one']);
    await click('aside.inspector .panel-back');
    expect(root.activeElement).toBe(find(cardEntry));
    await click('.arrange-items');
    expect(root.querySelectorAll('.outline-entry[data-node-id^="feature-"]')).toHaveLength(3);
    expect(changes).toEqual([]);
  });

  it.each(['with', 'without'])('resizes the expanded grid %s host viewports', async (mode) => {
    const { shell, click, field, root, change, changes } = await mount();
    if (mode === 'with') {
      shell.viewports = [...STUDIO_LOCAL_CANVAS_VIEWPORTS];
      await shell.updateComplete;
      await click('.viewport-switcher [data-viewport-id="expanded"]');
    } else {
      expect(shell.activeViewport).toBeUndefined();
    }
    await click(gridEntry);
    await click('.inspector-settings > summary');
    expect(root.querySelectorAll('[data-scalar-key="property:columns"]')).toHaveLength(1);
    await change('.grid-count', '3');
    expect(changes).toHaveLength(1);
    expect(shell.document?.roots[0]?.slots.content?.[0]?.responsive?.columns).toEqual({
      expanded: 3,
      medium: 2,
    });
    expect(field('.grid-count').value).toBe('3');
    shell.undo();
    await shell.updateComplete;
    expect(field('.grid-count').value).toBe('4');
  });

  it('adds and changes a decorative icon without replacing an existing action or entry binding', async () => {
    const { shell, openCard, click, card, changes, first } = await mount();
    await openCard();
    await click('.card-icon-choices [aria-label="Star"]');
    const icon = card().slots.actions?.[0];
    expect(icon).toMatchObject({
      type: 'studio.core/icon',
      properties: { name: 'card-star', decorative: true },
    });
    expect(card().slots.actions?.slice(1)).toEqual(first.slots.actions);
    expect(card().bindings).toEqual(first.bindings);
    expect(changes[0]?.command?.type).toBe('studio.command/insert-node');
    await click('.card-icon-choices [aria-label="Heart"]');
    expect(card().slots.actions?.[0]).toMatchObject({
      id: icon?.id,
      properties: { name: 'card-heart' },
    });
    expect(changes[1]?.command?.type).toBe('studio.command/set-property');
    shell.undo();
    await shell.updateComplete;
    expect(card().slots.actions?.[0]).toEqual(icon);
    shell.undo();
    await shell.updateComplete;
    expect(card()).toEqual(first);
  });

  it('styles a linked title independently of the summary, rejects invalid colors and resets one part', async () => {
    const { shell, root, openCard, click, change, field, find, changes, card, first } =
      await mount();
    await openCard();
    const title = '[data-scalar-key="port:title"] input';
    expect(field(title).value).toBe('Current title');
    await click('.inspector-content[open] .text-style-link');
    expect(root.activeElement).toBe(find('.inspector-settings[open] .text-style h3'));
    await change('.text-hex', 'not a color');
    expect(find('.text-hex').hasAttribute('data-checked')).toBe(true);
    expect(changes).toEqual([]);
    const input = field('.text-hex');
    input.value = 'aBc';
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await shell.updateComplete;
    expect(input.value).toBe('#aabbcc');
    expect(changes[0]?.command).toMatchObject({
      type: 'studio.command/set-typography',
      payload: { nodeId: first.id, typography: { heading: { color: '#aabbcc' } } },
    });
    await change('[data-style="font"]', 'serif');
    await change('[data-style="decoration"]', 'underline');
    await change('[data-style="weight"]', 'bold');
    await change('[data-style="style"]', 'italic');
    const heading = {
      color: '#aabbcc',
      font: 'serif',
      decoration: 'underline',
      weight: 'bold',
      style: 'italic',
    };
    expect(card().typography).toEqual({ heading });
    shell.entryValues = entry('New title from Kumwe');
    await shell.updateComplete;
    expect(field(title).value).toBe('New title from Kumwe');
    expect(card().bindings).toEqual(first.bindings);
    await click('.text-style-parts button:last-child');
    expect(field('.text-hex').value).toBe('');
    await change('#color-picker', '#123456');
    expect(card().typography).toEqual({ heading, body: { color: '#123456' } });
    await click('.text-style-header button');
    expect(card().typography).toEqual({ heading });
    await click('.text-style-parts button:first-child');
    await click('.text-style-header button');
    expect(card()).toEqual(first);
    expect(changes.every(({ command }) => command?.type === 'studio.command/set-typography')).toBe(
      true,
    );
  });

  it('exposes only parameters used by each animation, preserving linked content and prior settings', async () => {
    const { openCard, click, change, field, changes, root, card, first } = await mount();
    await openCard();
    await click('.inspector-settings > summary');
    expect(root.querySelector('.motion-controls [name="direction"]')).toBeNull();
    await change('.motion-controls [name="duration"]', '9000');
    expect(changes).toEqual([]);
    expect(field('.motion-controls [name="duration"]').value).toBe('450');
    await change(animation, 'slide');
    await change('.motion-controls [name="direction"]', 'left');
    await change('.motion-controls [name="distance"]', '72');
    await change('.motion-controls [name="duration"]', '825');
    await change('.motion-controls [name="delay"]', '120');
    await change('.motion-controls [name="easing"]', 'linear');
    const motion = { direction: 'left', distance: 72, duration: 825, delay: 120, easing: 'linear' };
    expect(card().motion).toEqual(motion);
    expect(changes.at(-1)?.command).toMatchObject({
      type: 'studio.command/set-motion',
      payload: { nodeId: first.id, motion },
    });
    await change(animation, 'parallax');
    expect(root.querySelectorAll('.motion-controls [name]')).toHaveLength(2);
    expect(field('.motion-controls [name="direction"]').value).toBe('left');
    await change(animation, 'none');
    expect(root.querySelector('.motion-controls')).toBeNull();
    expect(card().motion).toEqual(motion);
    expect(card().bindings).toEqual(first.bindings);
    expect(card().properties.design).toEqual({ animation: 'none' });
  });

  it('keeps base animation editing available on legacy hosts without optional renderer commands', async () => {
    const { openCard, click, change, root, changes } = await mount('legacy');
    await openCard();
    expect(root.querySelector('.text-style-link, .text-style, .page-style-link')).toBeNull();
    await click('.inspector-settings > summary');
    await change(animation, 'slide');
    expect(root.querySelector('.motion-controls')).toBeNull();
    expect(changes.map(({ command }) => command?.type)).toEqual(['studio.command/set-property']);
  });

  it('allows read-only inspection but ignores even synthetic edits', async () => {
    const { openCard, click, change, root, changes, find, card, first } = await mount('read-only');
    await openCard();
    expect(root.querySelector('.card-icon-choices button:enabled')).toBeNull();
    await click('.text-style-link');
    for (const selector of [
      '[data-style="font"]',
      '.text-hex',
      animation,
      '.motion-controls [name="duration"]',
    ]) {
      expect(find(selector).hasAttribute('disabled')).toBe(true);
    }
    await change('[data-style="font"]', 'mono');
    await change('.text-hex', 'def');
    await change('.motion-controls [name="duration"]', '700');
    expect(card()).toEqual(first);
    expect(changes).toEqual([]);
  });
});
