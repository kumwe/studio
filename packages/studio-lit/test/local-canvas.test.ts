import { StudioLocalCanvas } from '../src/local-canvas.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  coreProductionInitialProperties,
  createCoreProductionBlockDefinitions,
} from '@kumwe/studio-core';
import type {
  AuthoringSessionSnapshot,
  BlueprintNode,
  FieldDefinition,
} from '@kumwe/studio-protocol';
import {
  createStudioStandaloneProject,
  createStudioStandaloneRuntime,
  defineKumweStudio,
  type KumweStudioElement,
  type KumweStudioStandaloneElement,
} from '../src/index.js';

function headingProject(text: string): AuthoringSessionSnapshot {
  const project = createStudioStandaloneProject();
  const definition = createCoreProductionBlockDefinitions().find(
    (item) => item.type === 'studio.core/heading',
  );
  if (definition === undefined) throw new Error('Missing heading definition.');
  const node: BlueprintNode = {
    id: 'page-heading',
    type: definition.type,
    version: definition.version,
    authoring: { mode: 'content' },
    properties: coreProductionInitialProperties('studio.core/heading'),
    slots: {},
    bindings: {
      text: {
        source: { kind: 'static-value', value: text },
        onError: 'error',
        onNull: 'empty',
        transforms: [],
      },
    },
  };
  project.state.blueprint.roots = [node];
  return project;
}

async function settle(element: KumweStudioStandaloneElement): Promise<KumweStudioElement> {
  await element.updateComplete;
  const contextual = element.contextualElement;
  if (contextual === undefined) throw new Error('Missing contextual editor.');
  await contextual.updateComplete;
  const shell = contextual.blueprintElement;
  if (shell === undefined) throw new Error('Missing Blueprint editor.');
  await shell.updateComplete;
  await shell.canvasReady;
  await shell.updateComplete;
  return shell;
}

function renderedRoot(shell: KumweStudioElement): ShadowRoot {
  const root = shell.shadowRoot?.querySelector('.local-canvas-host')?.shadowRoot;
  if (root == null) throw new Error('Missing rendered canvas root.');
  return root;
}

function liveRegionText(shell: KumweStudioElement): string {
  return shell.shadowRoot?.querySelector('[aria-live="polite"]')?.textContent ?? '';
}

function panelView(shell: KumweStudioElement): string | null {
  return shell.shadowRoot?.querySelector('.workspace')?.getAttribute('data-panel-view') ?? null;
}

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe('public standalone visual canvas', () => {
  it('renders the real semantic heading under isolated styles and escapes authored markup', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch');
    const element = createStudioStandaloneRuntime({
      initialProject: headingProject('<img src=x onerror=alert(1)>A page'),
    });
    document.body.append(element);
    const shell = await settle(element);
    const canvas = renderedRoot(shell);
    expect(canvas.querySelector('h2')?.textContent).toBe('<img src=x onerror=alert(1)>A page');
    expect(canvas.querySelector('img,script,style,iframe')).toBeNull();
    expect(canvas.querySelectorAll('[data-studio-node]')).toHaveLength(1);
    expect(shell.shadowRoot?.querySelector('.structural-canvas-fallback')).toBeNull();
    expect(canvas.adoptedStyleSheets).toHaveLength(2);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('keeps rendered instances isolated and rebuilds the same visible page after export/import', async () => {
    const first = createStudioStandaloneRuntime({ initialProject: headingProject('First page') });
    const second = createStudioStandaloneRuntime();
    document.body.append(first, second);
    const left = await settle(first);
    const right = await settle(second);
    expect(renderedRoot(left).querySelector('h2')?.textContent).toBe('First page');
    expect(renderedRoot(right).querySelectorAll('[data-studio-node]')).toHaveLength(0);
    second.importProjectJson(first.exportProjectJson());
    await settle(second);
    expect(renderedRoot(right).querySelector('h2')?.textContent).toBe('First page');
    first.remove();
    expect(renderedRoot(right).querySelector('h2')?.textContent).toBe('First page');
  });

  it('updates Entry-bound content without replacing the Blueprint binding', async () => {
    const project = headingProject('Unused static text');
    const field: FieldDefinition = {
      id: 'title',
      kind: 'string',
      label: { key: 'studio.local/title', defaultMessage: 'Title' },
      required: false,
      localized: false,
      cardinality: 'one',
      authoring: { control: 'studio.control/single-line-text', order: 0 },
    };
    project.state.model.fields = [field];
    project.state.entry.values = { title: 'Original title' };
    const node = project.state.blueprint.roots[0];
    if (node === undefined) throw new Error('Missing heading.');
    node.bindings.text = {
      source: { kind: 'entry-field', fieldPath: ['title'] },
      onError: 'error',
      onNull: 'empty',
      transforms: [],
    };
    const element = createStudioStandaloneRuntime({ initialProject: project });
    document.body.append(element);
    const shell = await settle(element);
    expect(renderedRoot(shell).querySelector('h2')?.textContent).toBe('Original title');
    element.contextualElement?.setEntryValue(['title'], 'Changed title');
    await settle(element);
    expect(renderedRoot(shell).querySelector('h2')?.textContent).toBe('Changed title');
    expect(element.project.state.blueprint.roots[0]?.bindings.text).toEqual(node.bindings.text);
  });

  it('selects a rendered node through the public shell and does not navigate a link', async () => {
    const element = createStudioStandaloneRuntime({
      initialProject: headingProject('Selectable title'),
    });
    document.body.append(element);
    const shell = await settle(element);
    const scrollIntoView = vi
      .spyOn(HTMLElement.prototype, 'scrollIntoView')
      .mockImplementation(() => undefined);
    renderedRoot(shell).querySelector<HTMLElement>('h2')?.click();
    await shell.updateComplete;
    expect(shell.selection).toEqual(['page-heading']);
    expect(shell.shadowRoot?.querySelector('.inspector')?.textContent).toContain('page-heading');
    // A page click reveals the outline entry without taking focus from the page.
    await shell.updateComplete;
    const entry = shell.shadowRoot?.querySelector<HTMLButtonElement>(
      'button.outline-entry[data-node-id="page-heading"]',
    );
    expect(entry?.getAttribute('aria-pressed')).toBe('true');
    expect(scrollIntoView.mock.contexts).toContain(entry);
    expect(shell.shadowRoot?.activeElement).toBeNull();
    // A page click opens the details layer, announced once, still without focus.
    expect(panelView(shell)).toBe('details');
    expect(liveRegionText(shell)).toBe('Showing Inspector for Heading');
    expect(shell.shadowRoot?.activeElement).toBeNull();
  });

  it('reveals the heading on the local canvas and focuses its editor with one outline click', async () => {
    const element = createStudioStandaloneRuntime({
      initialProject: headingProject('Revealed title'),
    });
    document.body.append(element);
    const shell = await settle(element);
    const scrollIntoView = vi
      .spyOn(HTMLElement.prototype, 'scrollIntoView')
      .mockImplementation(() => undefined);
    const entry = shell.shadowRoot?.querySelector<HTMLButtonElement>(
      'button.outline-entry[data-node-id="page-heading"]',
    );
    if (entry == null) throw new Error('Missing outline entry.');
    entry.click();
    await shell.updateComplete;
    await shell.updateComplete;
    expect(shell.selection).toEqual(['page-heading']);
    const rendered = renderedRoot(shell).querySelector('[data-studio-node="page-heading"]');
    expect(rendered).not.toBeNull();
    expect(scrollIntoView.mock.contexts).toContain(rendered);
    // A panel-originated selection never scrolls the panel itself.
    expect(scrollIntoView.mock.contexts).not.toContain(entry);
    expect(panelView(shell)).toBe('details');
    expect(liveRegionText(shell)).toBe('Showing Inspector for Heading');
    expect(shell.shadowRoot?.activeElement?.closest('aside.inspector')).not.toBeNull();
    expect(shell.shadowRoot?.activeElement).toHaveProperty('value', 'Revealed title');
  });

  it('demotes the local-canvas heading and keeps its caption', async () => {
    const element = createStudioStandaloneRuntime({
      initialProject: headingProject('Captioned page'),
    });
    document.body.append(element);
    const shell = await settle(element);
    const heading = shell.shadowRoot?.querySelector('.local-canvas-region > h2');
    expect(heading?.classList.contains('assistive')).toBe(true);
    expect(heading?.textContent?.trim()).toBe('Page canvas');
    expect(
      shell.shadowRoot?.querySelector('.local-canvas-region .preview-status')?.textContent,
    ).toContain('Local rendering');
    // The local canvas forces direct manipulation on, so no edit control renders.
    expect(shell.shadowRoot?.querySelector('.canvas-edit-toggle')).toBeNull();
  });

  it('inserts directly without a host listener, honors cancellation, and does not duplicate a legacy synchronous insertion', async () => {
    defineKumweStudio();
    const local = createStudioStandaloneRuntime();
    document.body.append(local);
    const original = await settle(local);
    const shell = document.createElement('kumwe-studio');
    shell.configuration = original.configuration;
    shell.document = structuredClone(original.document);
    document.body.append(shell);
    await shell.updateComplete;
    const insert = (): void => {
      shell.shadowRoot?.querySelector<HTMLButtonElement>('.palette button')?.click();
    };
    insert();
    await shell.updateComplete;
    expect(shell.document?.roots).toHaveLength(1);
    const cancel = (event: Event): void => event.preventDefault();
    shell.addEventListener('studio-insert-request', cancel);
    shell.selectNode(undefined);
    insert();
    expect(shell.document?.roots).toHaveLength(1);
    shell.removeEventListener('studio-insert-request', cancel);
    const legacy = (): void => {
      const document = shell.document;
      const configuration = shell.configuration;
      const first = document?.roots[0];
      if (document === undefined || configuration === undefined || first === undefined)
        throw new Error('Missing legacy insertion context.');
      shell.execute({
        artifactId: document.id,
        baseStateVersion: shell.stateVersion,
        contractVersion: document.contractVersion,
        id: 'legacy-insert',
        kind: 'command',
        sessionGeneration: configuration.session.sessionGeneration,
        type: 'studio.command/insert-node',
        payload: {
          destination: { position: 1 },
          node: { ...structuredClone(first), id: 'legacy-node' },
        },
      });
    };
    shell.addEventListener('studio-insert-request', legacy);
    insert();
    expect(shell.document?.roots).toHaveLength(2);
    expect(shell.document?.roots.map((node) => node.id)).toEqual(['section-1', 'legacy-node']);
  });
});

describe('local animation previews', () => {
  it('coalesces automatic previews, starts manual replay immediately and cancels queued playback on edits', async () => {
    const draft = headingProject('Badge').state.blueprint;
    const first = draft.roots[0];
    if (!first) throw new Error('Expected a heading.');
    first.properties.design = { animation: 'slide' };
    const second = { ...structuredClone(first), id: 'second' };
    draft.roots.push(second);
    const host = document.createElement('div');
    document.body.append(host);
    const canvas = new StudioLocalCanvas(host, {
      onActivated: vi.fn(),
      onGeometry: vi.fn(),
      onState: vi.fn(),
    });
    const playing = (): string | null | undefined =>
      host.shadowRoot?.querySelector('[data-studio-play]')?.getAttribute('data-studio-node');
    try {
      await canvas.update(draft, {}, 1200);
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      canvas.playMotion('page-heading', true);
      await vi.advanceTimersByTimeAsync(80);
      canvas.playMotion('second', true);
      await vi.advanceTimersByTimeAsync(80);
      expect(playing()).toBeUndefined();
      await vi.advanceTimersByTimeAsync(100);
      expect(playing()).toBe('second');
      canvas.playMotion('second', true);
      canvas.playMotion('page-heading');
      await Promise.resolve();
      expect(playing()).toBe('page-heading');
      await vi.advanceTimersByTimeAsync(200);
      expect(playing()).toBe('page-heading');
      canvas.playMotion('page-heading', true);
      canvas.reveal('second');
      await vi.advanceTimersByTimeAsync(200);
      expect(playing()).toBeUndefined();
      canvas.playMotion('page-heading', true);
      await vi.advanceTimersByTimeAsync(20);
      second.properties.level = 3;
      await canvas.update(draft, {}, 1200);
      await vi.advanceTimersByTimeAsync(200);
      expect(playing()).toBeUndefined();
    } finally {
      vi.useRealTimers();
      canvas.dispose();
    }
  });

  it('measures the resting target while it moves and releases it at the end, including a short badge animation', async () => {
    const draft = headingProject('Badge').state.blueprint;
    const first = draft.roots[0];
    if (!first) throw new Error('Expected a heading.');
    first.type = 'studio.core/badge';
    first.properties = { appearance: 'soft', tone: 'success', design: { animation: 'slide' } };
    first.motion = { duration: 100, distance: 72 };
    const label = first.bindings.text;
    if (!label) throw new Error('Missing badge label.');
    first.bindings = { label };
    const host = document.createElement('div');
    document.body.append(host);
    const canvas = new StudioLocalCanvas(host, {
      onActivated: vi.fn(),
      onGeometry: vi.fn(),
      onState: vi.fn(),
    });
    try {
      await canvas.update(draft, {}, 1200);
      const item = host.shadowRoot?.querySelector<HTMLElement>('[data-studio-animation]');
      if (!item) throw new Error('Missing badge');
      let finish = (): void => undefined;
      const finished = new Promise<void>((resolve) => {
        finish = resolve;
      });
      Object.defineProperty(item, 'getAnimations', {
        value: () => [{ animationName: `studio-${item.dataset.studioScope}`, finished }],
      });
      const inspected: boolean[] = [];
      vi.spyOn(host, 'getBoundingClientRect').mockImplementation(() => {
        inspected.push(item.hasAttribute('data-studio-measure'));
        return new DOMRect(0, 0, 1200, 600);
      });
      canvas.playMotion(first.id);
      await Promise.resolve();
      canvas.refreshGeometry();
      await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
      expect(inspected).toContain(true);
      expect(item.hasAttribute('data-studio-measure')).toBe(false);
      expect(item.hasAttribute('data-studio-play')).toBe(true);
      finish();
      await finished;
      expect(item.hasAttribute('data-studio-play')).toBe(false);
    } finally {
      canvas.dispose();
    }
  });

  it('replays only the selected block, respects reduced motion and resets on unrelated edits', async () => {
    const project = headingProject('Preview');
    const draft = project.state.blueprint;
    const heading = draft.roots[0];
    if (!heading) throw new Error('Expected a heading.');
    heading.properties.design = { animation: 'slide' };
    heading.motion = { duration: 900, distance: 48, direction: 'left' };
    const second = { ...structuredClone(heading), id: 'second' };
    draft.roots.push(second);
    const host = document.createElement('div');
    document.body.append(host);
    const canvas = new StudioLocalCanvas(host, {
      onState: vi.fn(),
      onActivated: vi.fn(),
      onGeometry: vi.fn(),
    });
    try {
      await canvas.update(draft, {}, 1200);
      const root = host.shadowRoot;
      expect(root?.querySelectorAll('[data-studio-animation]')).toHaveLength(2);
      expect(root?.querySelector('[data-studio-motion],[data-studio-play]')).toBeNull();
      const replay = async (id: string): Promise<void> => {
        canvas.playMotion(id);
        await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
      };
      await replay('page-heading');
      expect(root?.querySelector('[data-studio-play]')?.getAttribute('data-studio-node')).toBe(
        'page-heading',
      );
      await replay('second');
      expect(root?.querySelectorAll('[data-studio-play]')).toHaveLength(1);
      expect(root?.querySelector('[data-studio-play]')?.getAttribute('data-studio-node')).toBe(
        'second',
      );
      second.properties.level = 3;
      await canvas.update(draft, {}, 1200);
      expect(root?.querySelector('[data-studio-play]')).toBeNull();
      vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
      await replay('page-heading');
      expect(root?.querySelector('[data-studio-play]')).toBeNull();
    } finally {
      canvas.dispose();
    }
  });
});
