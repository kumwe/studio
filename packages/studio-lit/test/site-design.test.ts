import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  StudioSiteDesign,
  createStudioStandaloneRuntime,
  createStudioStandaloneProject,
} from '../src/index.js';
import type { StudioSiteStyle } from '@kumwe/studio-protocol';

afterEach(() => document.body.replaceChildren());

describe('Website design', () => {
  it('keeps imports atomic, validates before applying, and never shares the live object', () => {
    const design = new StudioSiteDesign({ style: { header: 'Start' } });
    const change = vi.fn();
    design.addEventListener('change', change);
    const detached = design.style;
    detached.header = 'Detached';
    expect(design.style.header).toBe('Start');
    design.importJson('{"footer":"End"}');
    expect(design.dirty).toBe(true);
    expect(() => design.importJson('{"header":"a","header":"b"}')).toThrow();
    expect(() =>
      design.importJson('{"menu":[{"url":"javascript:void(0)","label":"Bad"}]}'),
    ).toThrow();
    expect(design.style).toEqual({ footer: 'End' });
    expect(change).toHaveBeenCalledTimes(1);
    design.undo();
    expect(design.dirty).toBe(false);
    design.redo();
    expect(design.style).toEqual({ footer: 'End' });
    design.replace({ header: 'Another site' });
    expect(design.canUndo || design.canRedo).toBe(false);
  });

  it('retains rejected changes until a host accepts them, and serializes concurrent attempts', async () => {
    const save = vi
      .fn<(draft: StudioSiteStyle) => Promise<StudioSiteStyle>>()
      .mockRejectedValueOnce(new Error('Forbidden'))
      .mockResolvedValueOnce({ header: 'Accepted' });
    const design = new StudioSiteDesign({ save });
    design.edit({ header: 'Draft' });
    await Promise.all([design.save(), design.save()]);
    expect(save).toHaveBeenCalledTimes(1);
    expect(design.status).toBe('failed');
    expect(design.style.header).toBe('Draft');
    expect(design.dirty).toBe(true);
    await design.save();
    expect(design.status).toBe('saved');
    expect(design.style.header).toBe('Accepted');
    expect(design.dirty).toBe(false);
  });

  it('edits a shared H1 role, navigates back, and keeps isolated page history and downloads', async () => {
    const download = vi.fn();
    const editor = createStudioStandaloneRuntime({ download });
    const other = createStudioStandaloneRuntime();
    document.body.append(editor, other);
    await editor.updateComplete;
    const contextual = editor.contextualElement;
    await contextual?.updateComplete;
    const shell = contextual?.blueprintElement;
    if (!shell) throw new Error('Missing blueprint');
    await shell.updateComplete;
    const root = shell.shadowRoot;
    const find = (selector: string) => {
      const value = root?.querySelector<HTMLElement>(selector);
      if (!value) throw new Error('Missing ' + selector);
      return value;
    };
    async function click(selector: string) {
      const target = find(selector);
      target.focus();
      target.click();
      await shell?.updateComplete;
    }
    const original = editor.exportProjectJson();
    const changes: StudioSiteStyle[] = [];
    editor.addEventListener('studio-site-style-change', (event) =>
      changes.push((event as CustomEvent<StudioSiteStyle>).detail),
    );
    await click('.site-launch [data-site-open=website]');
    expect(find('[data-site-open=pages] small').textContent).toBe('Typography for this page');
    expect(root?.querySelector('[data-site-open=modules]')).toBeNull();
    await click('.site-panel [data-site-open=style]');
    await click('.site-panel [data-site-open=typography]');
    const input = find('[data-role=default] select[name=font]');
    if (!(input instanceof HTMLSelectElement)) throw new Error('Missing font selector');
    input.value = 'serif';
    input.dispatchEvent(new Event('change'));
    await shell.updateComplete;
    expect(changes).toEqual([{ typography: { h1: { default: { font: 'serif' } } } }]);
    expect(editor.exportProjectJson()).toBe(original);
    expect(other.siteStyle).toEqual({});
    expect(shell.dirty).toBe(false);
    await click('.site-history button:first-child');
    expect(editor.siteStyle).toEqual({});
    await click('.site-history button:last-child');
    expect(editor.siteStyle).toEqual(changes[0]);
    await click('.site-head .panel-back');
    expect(root?.activeElement).toBe(find('.site-panel [data-site-open=typography]'));
    await click('.site-head .panel-back');
    expect(root?.activeElement).toBe(find('.site-home [data-site-open=style]'));
    await click('.site-panel [data-site-open=pages]');
    expect(root?.querySelector('.page-style-link, .site-launch [data-site-open=style]')).toBeNull();
    await click('.site-panel .page-options summary');
    await click('.site-panel .page-options .edit-global-type');
    await click('.site-head .panel-back');
    expect(find('.site-panel').dataset.siteView).toBe('pages');
    await click('.site-head .panel-back');
    await click('.site-panel [data-site-open=settings]');
    await click('.site-panel fieldset button');
    expect(download).toHaveBeenCalledWith({
      filename: 'kumwe-site-style.json',
      mediaType: 'application/json',
      json: JSON.stringify(changes[0]),
    });
    editor.importProjectJson(createStudioStandaloneProject());
    await editor.updateComplete;
    expect(editor.siteStyle).toEqual(changes[0]);
  });
});

it('filters only host supplied page names and leaves navigation up to the host', async () => {
  const editor = createStudioStandaloneRuntime();
  editor.sitePages = [
    { id: 'one', label: 'Contact' },
    { id: 'two', label: 'Team' },
  ];
  const opened = vi.fn();
  editor.addEventListener('studio-site-page', (e) => {
    opened((e as CustomEvent<string>).detail);
  });
  document.body.append(editor);
  await editor.updateComplete;
  await editor.contextualElement?.updateComplete;
  const shell = editor.contextualElement?.blueprintElement;
  if (!shell) throw Error('Missing shell');
  await shell.updateComplete;
  const find = (selector: string) => {
    const element = shell.shadowRoot?.querySelector<HTMLElement>(selector);
    if (!element) throw new Error('Missing ' + selector);
    return element;
  };
  find('.site-launch button').click();
  await shell.updateComplete;
  expect(find('[data-site-open=pages] small').textContent).toBe('Switch pages');
  find('[data-site-open=pages]').click();
  await shell.updateComplete;
  const input = find('input[type=search][placeholder="Search pages"]') as HTMLInputElement;
  input.value = 'none';
  input.dispatchEvent(new Event('input'));
  await shell.updateComplete;
  expect(find('.site-panel fieldset [role=status]').textContent).toMatch(/No pages/);
  input.value = ' teAM ';
  input.dispatchEvent(new Event('input'));
  await shell.updateComplete;
  expect(find('.site-panel .site-row').textContent?.trim()).toBe('Team');
  expect(opened).not.toHaveBeenCalled();
  find('.site-panel .site-row').click();
  expect(opened).toHaveBeenCalledWith('two');
});
