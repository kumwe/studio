import { afterEach, describe, expect, it } from 'vitest';
import { createCoreProductionPatterns } from '@kumwe/studio-core';
import { createBlueprintFixture, createStudioConfigurationFixture } from '@kumwe/studio-testkit';
import { defineKumweStudio, KumweStudioElement } from '../src/index.js';

afterEach(() => {
  document.body.replaceChildren();
});

async function openInspector(patternName: string, nodeId: string, readOnly = false) {
  defineKumweStudio();
  const shell = new KumweStudioElement();
  const pattern = createCoreProductionPatterns().find(
    (entry) => entry.id === `studio.pattern/${patternName}`,
  );
  if (!pattern) throw new Error('Missing test pattern');
  shell.configuration = {
    session: createStudioConfigurationFixture({
      sessionState: readOnly ? 'read-only' : 'editable',
    }),
  };
  shell.document = createBlueprintFixture({ roots: pattern.roots });
  document.body.append(shell);
  await shell.updateComplete;
  shell.selectNode(nodeId);
  shell.revealInspector();
  await shell.updateComplete;

  const find = (selector: string): HTMLElement => {
    const element = shell.shadowRoot?.querySelector<HTMLElement>(`aside.inspector ${selector}`);
    if (!element) throw new Error(`Missing inspector element ${selector}`);
    return element;
  };
  const summary = (name: string) => find(`details.inspector-${name} > summary`);
  return { shell, find, summary };
}

describe('focused inspector', () => {
  it('changes sections by keyboard, keeps fields mounted, and records only the actual edit', async () => {
    const { shell, find, summary } = await openInspector('hero', 'hero-title');
    const content = summary('content');
    const settings = summary('settings');
    const advanced = summary('advanced');
    const field = find('.inspector-content[open] [data-scalar-key="port:text"] input');
    if (!(field instanceof HTMLInputElement)) throw new Error('Expected title field');
    expect(field.value).toBe('Build something meaningful');
    const previous = shell.stateVersion;

    content.focus();
    content.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    await shell.updateComplete;
    expect(shell.shadowRoot?.activeElement).toBe(settings);
    expect(content.parentElement?.hasAttribute('open')).toBe(false);
    const level = find('.inspector-settings[open] [data-scalar-key="property:level"] select');
    expect(shell.stateVersion).toBe(previous);
    if (!(level instanceof HTMLSelectElement)) throw new Error('Expected heading level menu');
    level.value = '2';
    level.dispatchEvent(new Event('change'));
    await shell.updateComplete;
    expect(shell.document?.roots[0]?.slots.content?.[0]?.slots.items?.[0]?.properties.level).toBe(
      3,
    );

    settings.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    await shell.updateComplete;
    expect(shell.shadowRoot?.activeElement).toBe(advanced);
    expect(advanced.parentElement?.hasAttribute('open')).toBe(true);
    advanced.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    await shell.updateComplete;
    expect(shell.shadowRoot?.activeElement).toBe(content);
    expect(find('.inspector-content[open] [data-scalar-key="port:text"] input')).toBe(field);
    shell.undo();
    await shell.updateComplete;
    expect(shell.document?.roots[0]?.slots.content?.[0]?.slots.items?.[0]?.properties.level).toBe(
      2,
    );
  });

  it('opens a named grid item, focuses its visible field and returns to the renamed item', async () => {
    const { shell, find, summary } = await openInspector('feature-grid', 'features');
    const target = 'button.inspector-item[data-node-id="feature-two"]';
    expect(find(target).textContent).toContain('Feature two');
    find(target).click();
    await shell.updateComplete;
    expect(shell.selection).toEqual(['feature-two']);
    const title = find('.inspector-content[open] [data-scalar-key="port:title"] input');
    expect(shell.shadowRoot?.activeElement).toBe(title);
    if (!(title instanceof HTMLInputElement)) throw new Error('Expected card title field');
    title.value = 'Waterproof';
    title.dispatchEvent(new Event('input'));
    await shell.updateComplete;
    const edited = shell.stateVersion;
    summary('settings').click();
    await shell.updateComplete;
    find('button.panel-back').click();
    await shell.updateComplete;
    expect(shell.selection).toEqual(['features']);
    expect(summary('content').parentElement?.hasAttribute('open')).toBe(true);
    expect(find(target).textContent).toContain('Waterproof');
    expect(shell.shadowRoot?.activeElement).toBe(find(target));
    expect(shell.stateVersion).toBe(edited);
    expect(find('button.inspector-item-add[data-slot="items"]').hasAttribute('disabled')).toBe(
      false,
    );
  });

  it('keeps inspection and localized navigation available for read-only layouts', async () => {
    const { shell, find, summary } = await openInspector('feature-grid', 'features', true);
    shell.messages = { 'studio.shell/inspector-advanced': { defaultMessage: 'Gevorderd' } };
    await shell.updateComplete;
    expect(summary('advanced').textContent?.trim()).toBe('Gevorderd');
    expect(shell.shadowRoot?.querySelector('.inspector-item-add')).toBeNull();
    find('button.inspector-item').click();
    await shell.updateComplete;
    expect(shell.selection).toEqual(['feature-one']);
    expect(find('[data-scalar-key="port:title"] input').hasAttribute('disabled')).toBe(true);
    summary('advanced').click();
    await shell.updateComplete;
    expect(
      find('.inspector-advanced[open] .inspector-add-property-name').hasAttribute('disabled'),
    ).toBe(true);
  });
});
