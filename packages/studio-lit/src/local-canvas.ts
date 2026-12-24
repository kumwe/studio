import { html, render } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { computePreviewDraftDigest } from '@kumwe/studio-preview';
import type {
  BlueprintDocument,
  BlueprintNode,
  EntryDocument,
  JsonValue,
  NodeId,
  PreviewMarkerRect,
  ThemeViewport,
} from '@kumwe/studio-protocol';
import {
  createStudioParallax,
  type StudioParallaxHandle,
  enhanceStudioWeb,
  renderStudioWeb,
  type StudioWebEnhancementHandle,
  type StudioWebRenderContext,
} from '@kumwe/studio-renderer-web';
import type { StudioPreviewGeometry } from './preview-surface.js';

/** Explicit local projection input, never a substitute for an authoritative host preview. */
export interface StudioLocalCanvasContext {
  readonly entry?: Readonly<EntryDocument>;
  readonly renderContext?: Readonly<StudioWebRenderContext>;
}

/**
 * The responsive widths the local canvas offers when no theme declares its
 * own. They mirror the semantic web renderer's fixed 48rem/75rem breakpoints,
 * so every width shows behaviour the public renderer really produces. They
 * are authoring chrome, never stored in a Blueprint.
 */
export const STUDIO_LOCAL_CANVAS_VIEWPORTS: readonly ThemeViewport[] = Object.freeze([
  {
    base: true,
    id: 'compact',
    label: { key: 'studio.local/compact', defaultMessage: 'Mobile' },
    order: 0,
    previewWidth: 360,
  },
  {
    base: false,
    id: 'medium',
    label: { key: 'studio.local/medium', defaultMessage: 'Tablet' },
    order: 1,
    previewWidth: 768,
  },
  {
    base: false,
    id: 'expanded',
    label: { key: 'studio.local/expanded', defaultMessage: 'Desktop' },
    order: 2,
    previewWidth: 1440,
  },
]);

/**
 * The first local canvas width follows the authoring device: a narrow screen
 * starts at the renderer's compact breakpoint so the rendered page is legible
 * without scaling, while wider screens start at the desktop width. Authors
 * switch widths at any time; the choice is presentation input, never data,
 * and the base viewport (where un-overridden edits are written) is unchanged.
 */
export function initialLocalCanvasViewport(): ThemeViewport['id'] {
  const narrow =
    typeof globalThis.matchMedia === 'function' &&
    globalThis.matchMedia('(max-width: 47.9375rem)').matches;
  return narrow ? 'compact' : 'expanded';
}

export interface StudioLocalCanvasCallbacks {
  fieldLabel?: (nodeId: NodeId) => string | undefined;
  onActivated(nodeId: NodeId): void;
  onRegion?: (region: 'header' | 'footer') => void;
  onGeometry(geometry: StudioPreviewGeometry | undefined): void;
  onState(state: 'current' | 'rendering' | 'unavailable'): void;
}

const EDITOR_CSS = `
:host{display:block;min-inline-size:0;color:#18202a;background:white}
.canvas-frame{position:relative;min-block-size:20rem;overflow:hidden}
.canvas-viewport{position:absolute;inset-block-start:0;inset-inline-start:0;transform-origin:top left;container-type:inline-size;container-name:studio-local-canvas;font:400 16px/1.5 system-ui,sans-serif}
.canvas-page{display:flow-root;min-block-size:320px;padding:24px;box-sizing:border-box;overflow-wrap:anywhere}
.canvas-page :is(h1,h2,h3,h4,h5,h6){line-height:1.2}
.canvas-page [data-studio-layout]:empty{min-block-size:max(4rem,var(--studio-slot-height,0px));outline:1px dashed #c5cad2;outline-offset:-1px}
.canvas-page :is(h1,h2,h3,h4,h5,h6,[data-studio-part=value]):empty{min-block-size:1.2em;outline:1px dashed #c5cad2}
.canvas-page [data-studio-field-hint]:empty{padding:.75em 1em;outline-offset:-1px;border-radius:.25em}
.canvas-page [data-studio-field-hint]:empty::before{content:attr(data-studio-field-hint);font-weight:500;opacity:.8}
.canvas-page [data-studio-block]:not([data-studio-position]){position:relative}
:host([data-edit-bars]) [data-studio-bar]:hover{cursor:pointer;outline:2px solid var(--studio-primary);outline-offset:2px}
.canvas-page img{max-inline-size:100%;block-size:auto}
.canvas-page [data-studio-animation]:not([data-studio-play]){animation:none!important}
.canvas-page [data-studio-play][data-studio-measure]{transform:none!important}
.canvas-page :is(a,span)[data-studio-part=action]{display:inline-block;padding:.7em 1.2em;border:1px solid currentColor;border-radius:.3rem;text-decoration:none}
`;

/**
 * The portable renderer mounted into an isolated local authoring surface.
 *
 * Only renderStudioWeb's freshly generated output reaches Lit's markup directive;
 * there is deliberately no public HTML or CSS setter. The enclosing document's
 * existing lit-html Trusted Types policy is sufficient. Constructed stylesheets
 * keep local authoring compatible with style-src 'none', without a nonce, iframe,
 * network request or an executable string. All objects are ephemeral UI state.
 */
export class StudioLocalCanvas {
  readonly #host: HTMLElement;
  readonly #root: ShadowRoot;
  readonly #callbacks: StudioLocalCanvasCallbacks;
  readonly #sheet: CSSStyleSheet;
  readonly #layoutSheet: CSSStyleSheet;
  readonly #resize: ResizeObserver | undefined;
  #abort: AbortController | undefined;
  #enhancements: StudioWebEnhancementHandle | undefined;
  #parallax: StudioParallaxHandle | undefined;
  readonly #pane: HTMLElement | null;
  readonly #reduced: MediaQueryList | undefined;
  #disposed = false;
  #generation = 0;
  #digest: string | undefined;
  #nodes: ReadonlySet<string> = new Set();
  #width = 1440;
  #layout = '';
  #frame: number | undefined;
  #ready: Promise<void> = Promise.resolve();
  #playback: { nodeId: NodeId; controller: AbortController } | undefined;

  public constructor(host: HTMLElement, callbacks: StudioLocalCanvasCallbacks) {
    this.#host = host;
    this.#callbacks = callbacks;
    this.#pane = host.closest<HTMLElement>('main.canvas');
    this.#pane?.addEventListener('scroll', this.#requestMeasurement, true);
    this.#reduced = host.ownerDocument.defaultView?.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    );
    this.#reduced?.addEventListener?.('change', this.#requestMeasurement);
    this.#root = host.shadowRoot ?? host.attachShadow({ mode: 'open' });
    this.#sheet = new CSSStyleSheet();
    this.#layoutSheet = new CSSStyleSheet();
    this.#root.adoptedStyleSheets = [this.#sheet, this.#layoutSheet];
    this.#root.addEventListener('click', this.#onClick);
    this.#root.addEventListener('submit', this.#preventNavigation);
    this.#root.addEventListener('load', this.#requestMeasurement, true);
    host.ownerDocument.defaultView?.addEventListener('resize', this.#requestMeasurement);
    host.ownerDocument.defaultView?.addEventListener('scroll', this.#requestMeasurement, true);
    this.#resize =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver(this.#requestMeasurement);
    this.#resize?.observe(host);
    void host.ownerDocument.fonts?.ready.then(this.#requestMeasurement);
  }

  public get ready(): Promise<void> {
    return this.#ready;
  }

  public update(
    draft: BlueprintDocument,
    context: StudioLocalCanvasContext,
    width: number,
  ): Promise<void> {
    if (this.#disposed) return Promise.resolve();
    this.#generation += 1;
    const generation = this.#generation;
    this.#playback?.controller.abort();
    this.#abort?.abort();
    const controller = new AbortController();
    this.#abort = controller;
    this.#digest = undefined;
    this.#callbacks.onGeometry(undefined);
    this.#callbacks.onState('rendering');
    this.#ready = this.#render(draft, context, width, generation, controller);
    return this.#ready;
  }

  public refreshGeometry(): void {
    this.#requestMeasurement();
  }

  /** Wait for this exact edit. A newer draft or replay cancels both queued and running previews. */
  public playMotion(nodeId: NodeId, automatic = false): void {
    this.#playback?.controller.abort();
    const view = this.#host.ownerDocument.defaultView;
    if (this.#disposed || !view) return;
    const playback = new AbortController();
    this.#playback = { nodeId, controller: playback };
    const { signal } = playback;
    const start = (): void => {
      if (signal.aborted || view.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
      const element = [...this.#root.querySelectorAll<HTMLElement>('[data-studio-animation]')].find(
        (item) => item.dataset.studioNode === nodeId,
      );
      if (
        !element ||
        element.dataset.studioAnimation === 'none' ||
        element.dataset.studioAnimation === 'parallax'
      )
        return;
      this.reveal(nodeId);
      // Flush the reset before replaying an unchanged animation.
      element.getBoundingClientRect();
      element.dataset.studioPlay = '';
      signal.addEventListener(
        'abort',
        () => {
          delete element.dataset.studioPlay;
          this.#requestMeasurement();
        },
        { once: true },
      );
      const active = element
        .getAnimations?.()
        .find(
          (effect) =>
            'animationName' in effect &&
            effect.animationName === `studio-${element.dataset.studioScope}`,
        );
      const finish = (): void => playback.abort();
      void active?.finished.then(finish, finish);
    };
    void this.#ready.then(() => {
      if (signal.aborted) return;
      if (!automatic) return start();
      // Coalesce rapid edits. Manual replay starts immediately.
      const pending = view.setTimeout(start, 120);
      signal.addEventListener('abort', () => view.clearTimeout(pending), { once: true });
    });
  }

  public revealRegion(area: 'header' | 'footer'): void {
    // On phones, the canvas was hidden while the settings sheet was open.
    // Restore its scaled height before scrolling to the bottom of a long page.
    if (!this.#host.clientWidth) return;
    this.#measure();
    this.#root
      .querySelector(`${area}[data-studio-bar]`)
      ?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }

  public reveal(nodeId: NodeId, smooth = false): void {
    // A queued preview must not pull the viewport back to a previous selection.
    if (this.#playback && this.#playback.nodeId !== nodeId) this.#playback.controller.abort();
    for (const element of this.#root.querySelectorAll<HTMLElement>('[data-studio-node]')) {
      if (element.dataset.studioNode === nodeId) {
        element.scrollIntoView?.({
          block: 'nearest',
          inline: 'nearest',
          behavior: smooth ? 'smooth' : 'instant',
        });
        break;
      }
    }
    this.#requestMeasurement();
  }

  public dispose(): void {
    if (this.#disposed) return;
    this.#disposed = true;
    this.#generation += 1;
    this.#playback?.controller.abort();
    this.#abort?.abort();
    this.#enhancements?.dispose();
    this.#parallax?.dispose();
    this.#pane?.removeEventListener('scroll', this.#requestMeasurement, true);
    this.#reduced?.removeEventListener?.('change', this.#requestMeasurement);
    this.#resize?.disconnect();
    if (this.#frame !== undefined)
      this.#host.ownerDocument.defaultView?.cancelAnimationFrame(this.#frame);
    this.#root.removeEventListener('click', this.#onClick);
    this.#root.removeEventListener('submit', this.#preventNavigation);
    this.#root.removeEventListener('load', this.#requestMeasurement, true);
    this.#host.ownerDocument.defaultView?.removeEventListener('resize', this.#requestMeasurement);
    this.#host.ownerDocument.defaultView?.removeEventListener(
      'scroll',
      this.#requestMeasurement,
      true,
    );
    render(null, this.#root);
    this.#root.adoptedStyleSheets = [];
    this.#callbacks.onGeometry(undefined);
  }

  async #render(
    draft: BlueprintDocument,
    context: StudioLocalCanvasContext,
    width: number,
    generation: number,
    controller: AbortController,
  ): Promise<void> {
    try {
      if (!Number.isFinite(width) || width < 1 || width > 10_000)
        throw new RangeError('The canvas width is outside the supported viewport bounds.');
      const snapshot = structuredClone(draft);
      const entry = context.entry === undefined ? undefined : structuredClone(context.entry);
      const renderContext: StudioWebRenderContext = {
        ...context.renderContext,
        resolveRegionBinding:
          context.renderContext?.resolveRegionBinding ??
          ((_region, node, port) => resolveLocalBinding(node, port, entry)),
        resolveBinding:
          context.renderContext?.resolveBinding ??
          ((node, port) => resolveLocalBinding(node, port, entry)),
      };
      const [output, digest] = await Promise.all([
        renderStudioWeb(snapshot, renderContext),
        computePreviewDraftDigest(snapshot),
      ]);
      if (!this.#current(generation, controller)) return;
      this.#parallax?.dispose();
      this.#parallax = undefined;
      this.#enhancements?.dispose();
      this.#enhancements = undefined;
      this.#width = width;
      // Only the semantic renderer's fixed width queries become container
      // queries. Print and reduced-motion queries retain browser semantics.
      const canvasCss = output.css.replaceAll(
        /@media\s*\(width\s*(>=|<)\s*(48|75)rem\)/gu,
        '@container studio-local-canvas (width $1 $2rem)',
      );
      const background = renderContext.siteStyle?.background;
      const backdrop =
        background && /^#[a-f0-9]{6}$/iu.test(background)
          ? `:host .canvas-page{background:${background}}`
          : '';
      this.#sheet.replaceSync(EDITOR_CSS + backdrop + canvasCss);
      render(
        html`<div class="canvas-frame">
          <div class="canvas-viewport">
            <div class="canvas-page">${unsafeHTML(output.html)}</div>
          </div>
        </div>`,
        this.#root,
      );
      const page = this.#root.querySelector<HTMLElement>('.canvas-page');
      if (page === null) throw new Error('The local canvas has no rendered page.');
      // Project the editor's empty-page controls between shared regions.
      if (!snapshot.roots.length && !renderContext.editingRegion && !page.querySelector('slot')) {
        page.insertBefore(
          page.ownerDocument.createElement('slot'),
          page.querySelector('footer[data-studio-bar]'),
        );
      }
      this.#nodes = nodeIds(snapshot.roots);
      const markers = [...page.querySelectorAll<HTMLElement>('[data-studio-node]')];
      const renderedIds = markers.map((element) => element.dataset.studioNode ?? '');
      if (
        renderedIds.length !== this.#nodes.size ||
        new Set(renderedIds).size !== renderedIds.length ||
        renderedIds.some((id) => !this.#nodes.has(id))
      ) {
        throw new Error('The local canvas renderer did not preserve the exact node inventory.');
      }
      // Keep empty slots legible without inserting text into a field or its persisted value.
      if (this.#callbacks.fieldLabel) {
        for (const marker of markers) {
          const value = marker.querySelector<HTMLElement>(':scope > [data-studio-part="value"]');
          if (!value) continue;
          const label = value.hasChildNodes()
            ? undefined
            : this.#callbacks.fieldLabel(marker.dataset.studioNode ?? '');
          if (label) value.dataset.studioFieldHint = label;
          else delete value.dataset.studioFieldHint;
        }
      }
      const enhancements = await enhanceStudioWeb(
        page,
        {
          ...output,
          enhancements: output.enhancements.filter(
            (item) => item.kind !== 'motion' && item.kind !== 'parallax',
          ),
        },
        { signal: controller.signal },
      );
      if (!this.#current(generation, controller)) {
        enhancements.dispose();
        return;
      }
      this.#enhancements = enhancements;
      this.#parallax = createStudioParallax(page);
      this.#digest = digest;
      this.#resize?.disconnect();
      this.#resize?.observe(this.#host);
      this.#resize?.observe(page);
      if (this.#pane) this.#resize?.observe(this.#pane);
      this.#measure();
      this.#callbacks.onState('current');
      this.#requestMeasurement();
    } catch {
      if (!this.#current(generation, controller)) return;
      this.#digest = undefined;
      this.#parallax?.dispose();
      this.#parallax = undefined;
      this.#enhancements?.dispose();
      this.#enhancements = undefined;
      render(null, this.#root);
      this.#callbacks.onGeometry(undefined);
      this.#callbacks.onState('unavailable');
    }
  }

  #current(generation: number, controller: AbortController): boolean {
    return !this.#disposed && !controller.signal.aborted && generation === this.#generation;
  }

  readonly #preventNavigation = (event: Event): void => {
    event.preventDefault();
  };

  readonly #onClick = (event: Event): void => {
    // Local authoring never submits a form or follows a link into another page.
    const path = event.composedPath();
    if (path.some((target) => target instanceof Element && target.matches('a,form')))
      event.preventDefault();
    const marked = path.find(
      (target) => target instanceof HTMLElement && target.dataset.studioNode !== undefined,
    );
    if (
      marked instanceof HTMLElement &&
      marked.dataset.studioNode !== undefined &&
      this.#nodes.has(marked.dataset.studioNode)
    )
      this.#callbacks.onActivated(marked.dataset.studioNode);
    else if (
      !path.some(
        (target) =>
          target instanceof Element && target.matches('summary, input, select, textarea, button'),
      )
    ) {
      const region = path.find(
        (target) => target instanceof HTMLElement && target.hasAttribute('data-studio-bar'),
      );
      if (
        region instanceof HTMLElement &&
        (region.localName === 'header' || region.localName === 'footer')
      )
        this.#callbacks.onRegion?.(region.localName);
    }
  };

  readonly #requestMeasurement = (): void => {
    if (this.#disposed || this.#frame !== undefined) return;
    const window = this.#host.ownerDocument.defaultView;
    if (window === null) return;
    this.#frame = window.requestAnimationFrame(() => {
      this.#frame = undefined;
      this.#measure();
    });
  };

  #measure(): void {
    if (this.#disposed || this.#digest === undefined || !this.#host.isConnected) return;
    const page = this.#root.querySelector<HTMLElement>('.canvas-page');
    if (page === null) return;
    // Overlay hit boxes describe the block's final layout, even if a scroll,
    // image load or resize arrives during a slide. Suppress just the transform
    // for this synchronous measurement, without interrupting animation time.
    const moving = page.querySelector<HTMLElement>('[data-studio-play]');
    moving?.setAttribute('data-studio-measure', '');
    try {
      this.#measureLayout(page, this.#digest);
    } finally {
      moving?.removeAttribute('data-studio-measure');
    }
  }

  #measureLayout(page: HTMLElement, digest: string): void {
    const available = this.#host.clientWidth;
    const scale = available > 0 ? Math.min(1, available / this.#width) : 1;
    const height = Math.max(320, page.scrollHeight, page.offsetHeight);
    // The empty-slot band has a four pixel inset on each edge. Preserve a
    // 44px target when the sidebar leaves less room for the scaled preview.
    const layout = `.canvas-viewport{inline-size:${this.#width}px;--studio-slot-height:${Math.ceil(52 / scale)}px;transform:scale(${scale})}.canvas-frame{block-size:${Math.ceil(height * scale)}px}`;
    if (layout !== this.#layout) {
      this.#layout = layout;
      this.#layoutSheet.replaceSync(layout);
    }
    const origin = this.#host.getBoundingClientRect();
    if (origin.width <= 0 || origin.height <= 0) return;
    const top = this.#pane?.getBoundingClientRect().top ?? 0;
    const visible =
      this.#pane?.clientHeight ??
      this.#host.ownerDocument.defaultView?.innerHeight ??
      origin.height;
    this.#parallax?.update({ top, width: this.#width, height: visible / scale, scale });
    const measurements: Record<NodeId, PreviewMarkerRect[]> = {};
    const unknownNodeIds: NodeId[] = [];
    for (const element of page.querySelectorAll<HTMLElement>('[data-studio-node]')) {
      const id = element.dataset.studioNode;
      if (id === undefined || !this.#nodes.has(id)) continue;
      const rects = [...element.getClientRects()]
        .filter((rect) => rect.width > 0 && rect.height > 0)
        .map((rect) => ({
          height: rect.height,
          width: rect.width,
          x: rect.x - origin.x,
          y: rect.y - origin.y,
        }));
      if (rects.length === 0) unknownNodeIds.push(id);
      else measurements[id] = rects;
    }
    this.#callbacks.onGeometry({
      draftDigest: digest,
      measurements,
      unknownNodeIds,
      viewport: {
        devicePixelRatio: this.#host.ownerDocument.defaultView?.devicePixelRatio ?? 1,
        height: origin.height,
        scrollX: 0,
        scrollY: 0,
        width: origin.width,
      },
    });
  }
}

function nodeIds(roots: readonly BlueprintNode[]): ReadonlySet<NodeId> {
  const result = new Set<NodeId>();
  const pending = [...roots];
  while (pending.length > 0) {
    const node = pending.pop();
    if (node === undefined) continue;
    if (result.has(node.id))
      throw new TypeError('The canvas draft contains duplicate node identities.');
    result.add(node.id);
    for (const children of Object.values(node.slots)) pending.push(...children);
  }
  return result;
}

/** Local evaluation is deliberately limited; it cannot run a query or host transform. */
function resolveLocalBinding(
  node: Readonly<BlueprintNode>,
  port: string,
  entry: Readonly<EntryDocument> | undefined,
): unknown {
  const binding = node.bindings[port];
  if (binding === undefined) return undefined;
  if (binding.transforms.length !== 0)
    return binding.onError === 'fallback' ? binding.fallback : undefined;
  if (binding.source.kind === 'static-value') return binding.source.value;
  if (binding.source.kind !== 'entry-field')
    return binding.onError === 'fallback' ? binding.fallback : undefined;
  let value: JsonValue | undefined = entry?.values;
  for (const part of binding.source.fieldPath) {
    if (
      value === undefined ||
      value === null ||
      typeof value !== 'object' ||
      Array.isArray(value) ||
      !Object.hasOwn(value, part)
    )
      return binding.onNull === 'fallback' ? binding.fallback : undefined;
    value = value[part];
  }
  return value ?? (binding.onNull === 'fallback' ? binding.fallback : undefined);
}
