import {
  CORE_PRODUCTION_BLOCK_TYPES,
  parseStudioChartSpec,
  parseStudioDrawingDocument,
  parseStudioMoneyValue,
  parseStudioMotion,
  parseStudioPresentationIntent,
  parseStudioTracks,
  parseStudioTableDocument,
  parseStudioSiteStyle,
} from '@kumwe/studio-core';
import type {
  BlueprintDocument,
  BlueprintNode,
  JsonValue,
  MediaReference,
  StudioChartSpec,
  StudioDrawingDocument,
  StudioPresentationIntent,
  StudioTypography,
  StudioSiteStyle,
} from '@kumwe/studio-protocol';
import {
  parseRichTextDocument,
  type StudioRichTextDocument,
  type StudioRichTextMark,
  type StudioRichTextNode,
} from '@kumwe/studio-rich-text';
import { STUDIO_CARD_ICONS, isStudioCardIconName, studioCardIcon } from './card-icons.js';
import { blockStyles, responsiveStyles } from './block-styles.js';
import { siteBar, siteCss } from './site-style.js';
import { motionCss } from './motion.js';
import { PRESENTATION_CSS } from './presentation-css.js';
import { validTypography, typographyCss } from './typography.js';
import { assertCspNonce, compileStudioScopedStyleSheet } from './scoped-css.js';
import { escapeAttribute, escapeHtml, renderSafeMarkupFragment } from './safe-markup.js';
import type {
  ResolvedWebMedia,
  ResolvedWebResource,
  SafeMarkupFragment,
  StudioWebEnhancement,
  StudioWebRegion,
  StudioWebRenderContext,
  StudioWebRenderResult,
} from './types.js';

const BASE_CSS =
  '[data-studio-block]{box-sizing:border-box;min-inline-size:0}.studio-visually-hidden{clip-path:inset(50%);white-space:nowrap;block-size:1px;inline-size:1px;position:absolute;overflow:hidden}[data-studio-align=center]{text-align:center}[data-studio-align=end]{text-align:end}[data-studio-align=stretch]{align-self:stretch}[data-studio-height=content]{block-size:fit-content}[data-studio-height=full]{block-size:100%}[data-studio-height=viewport]{min-block-size:100dvb}[data-studio-inverse=true]{background:var(--studio-inverse-background,CanvasText);color:var(--studio-inverse-foreground,Canvas)}[data-studio-margin=none]{margin:0}[data-studio-margin=compact]{margin:.5rem}[data-studio-margin=comfortable]{margin:1rem}[data-studio-margin=spacious]{margin:2rem}[data-studio-padding=none]{padding:0}[data-studio-padding=compact]{padding:.5rem}[data-studio-padding=comfortable]{padding:1rem}[data-studio-padding=spacious]{padding:2rem}[data-studio-marker=none]{list-style:none}[data-studio-marker=disc]{list-style:outside}[data-studio-marker=decimal]{list-style:decimal}[data-studio-marker=check]{list-style:"✓  "}[data-studio-position=relative]{position:relative}[data-studio-position=sticky]{z-index:10;position:sticky;inset-block-start:0}[data-studio-scroll=auto]{overflow:auto}[data-studio-scroll=clip]{overflow:clip}[data-studio-scroll=snap]{scroll-snap-type:block mandatory;overflow:auto}[data-studio-width=content]{inline-size:fit-content;max-inline-size:100%}[data-studio-width=full]{inline-size:100%}[data-studio-print=only],[data-studio-visible-compact=hidden]{display:none}[data-studio-motion]{opacity:0;transition:opacity .25s,transform .25s}[data-studio-motion=scale]{transform:scale(.98)}[data-studio-motion=slide]{transform:translateY(1rem)}[data-studio-motion-visible]{opacity:1;transform:none}[data-studio-motion=parallax]{opacity:1;transform:translateY(var(--studio-parallax-offset,0))}@media (width>=48rem){[data-studio-visible-medium=hidden]{display:none}[data-studio-visible-medium=visible]{display:block}}@media (width>=75rem){[data-studio-visible-expanded=hidden]{display:none}[data-studio-visible-expanded=visible]{display:block}}@media print{[data-studio-print=hide]{display:none!important}[data-studio-print=only]{display:block}}[data-studio-layout=section]{inline-size:100%}[data-studio-layout=stack]{gap:var(--studio-space,1rem);flex-direction:column;display:flex}[data-studio-layout=grid],[data-studio-layout=columns]{gap:var(--studio-space,1rem);grid-template-columns:repeat(var(--studio-columns-compact,1),minmax(0,1fr));display:grid}@media (width>=48rem){[data-studio-layout=grid],[data-studio-layout=columns]{grid-template-columns:repeat(var(--studio-columns-medium,var(--studio-columns-compact,1)),minmax(0,1fr))}}@media (width>=75rem){[data-studio-layout=grid],[data-studio-layout=columns]{grid-template-columns:repeat(var(--studio-columns-expanded,var(--studio-columns-medium,var(--studio-columns-compact,1))),minmax(0,1fr))}}[data-studio-gallery=grid]{grid-template-columns:repeat(var(--studio-gallery-columns,1),minmax(0,1fr));gap:1rem;display:grid}[data-studio-gallery=slideshow] [data-studio-slide]{scroll-snap-align:start}[data-studio-gallery=slideshow] [data-studio-part=content]{scroll-snap-type:x mandatory;display:flex;overflow-x:auto}[data-studio-gallery] figure{margin:0}[data-studio-block=drawing] svg,[data-studio-part=media]{block-size:auto;max-inline-size:100%}[data-studio-block=tabs] [data-studio-tab-list][hidden]{display:none}[data-studio-dialog],[data-studio-popover]{position:relative}[data-studio-dialog] summary,[data-studio-popover] summary{cursor:pointer}[data-studio-dialog-panel],[data-studio-popover-panel]{color:canvastext;background:canvas;border:1px solid;max-block-size:min(80vh,50rem);max-inline-size:min(90vw,50rem);padding:1rem;overflow:auto}[data-studio-dialog][open][data-studio-dialog-modal=true] [data-studio-dialog-panel]{z-index:1000;position:fixed;inset:50% auto auto 50%;transform:translate(-50%,-50%)}[data-studio-dialog-presentation=offcanvas][open] [data-studio-dialog-panel]{z-index:1000;block-size:100dvb;max-block-size:none;max-inline-size:min(90vw,30rem);position:fixed;inset:0 0 0 auto;transform:none}[data-studio-dialog-presentation=overlay][open] [data-studio-dialog-panel]{z-index:1000;max-inline-size:none;position:fixed;inset:auto 1rem 1rem}[data-studio-popover-panel]{z-index:100;position:absolute;inset-block-start:100%;inset-inline-start:0}[data-studio-popover-placement=top] [data-studio-popover-panel]{inset-block:auto 100%}[data-studio-notice]{border-inline-start:.25rem solid;padding:.75rem 1rem}[data-studio-cover]{isolation:isolate;place-items:center;min-block-size:20rem;display:grid;position:relative;overflow:hidden}[data-studio-cover]>img{object-fit:cover;z-index:-2;block-size:100%;inline-size:100%;position:absolute;inset:0}[data-studio-cover]:after{background:rgb(0 0 0/var(--studio-cover-overlay,.35));content:"";z-index:-1;position:absolute;inset:0}[data-studio-navigation] ul{flex-wrap:wrap;gap:.75rem;margin:0;padding:0;list-style:none;display:flex}[data-studio-navigation=breadcrumbs] li+li:before{content:"/";margin-inline-end:.75rem}[data-studio-navigation=navbar]{justify-content:space-between;align-items:center;display:flex}[data-studio-badge],[data-studio-label]{border-radius:.25rem;padding:.15em .5em;display:inline-block}[data-studio-badge=soft]{opacity:.85}[data-studio-badge=outline]{border:1px solid}[data-studio-spinner]{border:.2em solid;border-inline-end-color:#0000;border-radius:50%;block-size:1.5em;inline-size:1.5em;animation:1s linear infinite studio-spin;display:inline-block}@keyframes studio-spin{to{transform:rotate(1turn)}}[data-studio-lightbox-dialog]{color:canvastext;background:canvas;max-block-size:90dvb;inline-size:min(90vw,70rem);padding:1rem}[data-studio-lightbox-dialog] img{block-size:auto;max-block-size:75dvb;max-inline-size:100%}[data-studio-chart-table]{border-collapse:collapse;inline-size:100%}[data-studio-chart-table] th,[data-studio-chart-table] td{text-align:end;border:1px solid;padding:.35rem}[data-studio-chart-table] th:first-child{text-align:start}@media (prefers-reduced-motion:reduce){[data-studio-gallery=slideshow] [data-studio-part=content]{scroll-behavior:auto}[data-studio-motion]{opacity:1!important;transition:none!important;transform:none!important}}';

interface RenderState {
  region: StudioWebRegion | undefined;
  defaults: StudioTypography | undefined;
  site: StudioSiteStyle | undefined;
  accordion?: string;
  context: Readonly<StudioWebRenderContext>;
  css: string[];
  enhancements: StudioWebEnhancement[];
}

/** Render a Blueprint through the portable semantic web profile. */
export async function renderStudioWeb(
  document: Pick<BlueprintDocument, 'roots' | 'typography'>,
  context: Readonly<StudioWebRenderContext> = {},
): Promise<StudioWebRenderResult> {
  const profile =
    context.siteStyle === undefined ? undefined : parseStudioSiteStyle(context.siteStyle);
  const editing = context.editingRegion;
  if (editing !== undefined && editing !== 'header' && editing !== 'footer')
    throw new TypeError('Unknown Studio site region.');
  const site = profile && Object.keys(profile).length ? profile : undefined;
  const state: RenderState = {
    context,
    site,
    region: undefined,
    defaults: validTypography(document.typography),
    css: [],
    enhancements: [],
  };
  // Use separate node namespaces but append CSS and enhancements in document order.
  async function bar(region: StudioWebRegion, roots: BlueprintNode[] = []): Promise<string> {
    const content = await renderNodes(roots, { ...state, region, defaults: undefined });
    return siteBar(site ?? {}, region, content.join(''), editing === region);
  }
  let html: string;
  if (editing) {
    html = await bar(editing, document.roots);
  } else {
    html = site ? await bar('header', site.headerBlocks) : '';
    html += (await renderNodes(document.roots, state, undefined, true)).join('');
    if (site) html += await bar('footer', site.footerBlocks);
  }
  const css = [
    BASE_CSS,
    PRESENTATION_CSS,
    site || editing ? siteCss(site ?? {}, !!editing) : '',
    ...state.css,
  ]
    .filter((value) => value.length > 0)
    .join('');
  let nonce = '';
  if (context.cspNonce !== undefined) {
    assertCspNonce(context.cspNonce);
    nonce = ` nonce="${escapeAttribute(context.cspNonce)}"`;
  }
  return {
    css,
    enhancements: state.enhancements,
    html,
    styleElement: `<style${nonce} data-studio-renderer="semantic-web">${css}</style>`,
  };
}

async function renderNode(
  node: Readonly<BlueprintNode>,
  state: RenderState,
  root: boolean,
): Promise<string> {
  const scope = (state.region ? state.region + '-' : '') + scopeFor(node.id);
  const marker =
    state.region && !state.context.editingRegion ? 'data-studio-region-node' : 'data-studio-node';
  const target = `[data-studio-scope=${scope}][data-studio-block][${marker}]`;
  const scopedStyles = state.region ? undefined : state.context.scopedStyles;
  const scopedSheet =
    scopedStyles !== undefined && Object.hasOwn(scopedStyles, node.id)
      ? scopedStyles[node.id]
      : undefined;
  if (scopedSheet !== undefined) state.css.push(compileStudioScopedStyleSheet(scope, scopedSheet));
  state.css.push(blockStyles(node, target, state.site));
  if (state.defaults || node.typography !== undefined)
    state.css.push(typographyCss(node, target, state.defaults, state.site));
  let presentation = presentationAttributes(node, scope, state);
  if (root && state.site) presentation += ' data-studio-site';
  const appearance = node.properties.appearance;
  if (
    node.type === CORE_PRODUCTION_BLOCK_TYPES.card &&
    (appearance === 'bordered' || appearance === 'elevated')
  )
    presentation += ` data-studio-card="${appearance}"`;
  const content = await renderType(node, scope, state);
  const attributes = `data-studio-block="${escapeAttribute(blockName(node.type))}" ${marker}="${escapeAttribute(node.id)}" data-studio-scope="${scope}"${presentation}`;
  if (node.type === CORE_PRODUCTION_BLOCK_TYPES.descriptionItem) {
    return `<div data-studio-description-item ${attributes}>${content}</div>`;
  }
  if (node.type === CORE_PRODUCTION_BLOCK_TYPES.navigationItem) {
    return `<li data-studio-navigation-item ${attributes}>${content}</li>`;
  }
  return `<div ${attributes}>${content}</div>`;
}

async function renderNodes(
  nodes: readonly Readonly<BlueprintNode>[],
  state: RenderState,
  accordion?: string,
  root = false,
): Promise<string[]> {
  const rendered = await Promise.all(
    nodes.map(async (node) => {
      const local: RenderState = {
        region: state.region,
        defaults: state.defaults,
        site: state.site,
        context: state.context,
        css: [],
        enhancements: [],
      };
      if (accordion !== undefined) local.accordion = accordion;
      const html = await renderNode(node, local, root);
      return { css: local.css, enhancements: local.enhancements, html };
    }),
  );
  for (const result of rendered) {
    state.css.push(...result.css);
    state.enhancements.push(...result.enhancements);
  }
  return rendered.map((result) => result.html);
}

async function renderType(
  node: Readonly<BlueprintNode>,
  scope: string,
  state: RenderState,
): Promise<string> {
  switch (node.type) {
    case CORE_PRODUCTION_BLOCK_TYPES.section:
      return layout(node, 'section', state);
    case CORE_PRODUCTION_BLOCK_TYPES.stack:
      return layout(node, 'stack', state);
    case CORE_PRODUCTION_BLOCK_TYPES.grid:
      return responsiveLayout(node, 'grid', scope, state);
    case CORE_PRODUCTION_BLOCK_TYPES.columns:
      return responsiveLayout(node, 'columns', scope, state);
    case CORE_PRODUCTION_BLOCK_TYPES.heading:
      return heading(node, state);
    case CORE_PRODUCTION_BLOCK_TYPES.richText:
      return richText(node, state);
    case CORE_PRODUCTION_BLOCK_TYPES.image:
      return image(node, scope, state);
    case CORE_PRODUCTION_BLOCK_TYPES.gallery:
      return gallery(node, scope, state);
    case CORE_PRODUCTION_BLOCK_TYPES.video:
      return video(node, state);
    case CORE_PRODUCTION_BLOCK_TYPES.audio:
      return audio(node, state);
    case CORE_PRODUCTION_BLOCK_TYPES.attachment:
      return attachment(node, state);
    case CORE_PRODUCTION_BLOCK_TYPES.code:
      return source(node, 'code', state);
    case CORE_PRODUCTION_BLOCK_TYPES.math:
      return math(node, scope, state);
    case CORE_PRODUCTION_BLOCK_TYPES.diagram:
      return diagram(node, scope, state);
    case CORE_PRODUCTION_BLOCK_TYPES.dialog:
      return dialog(node, scope, state);
    case CORE_PRODUCTION_BLOCK_TYPES.chart:
      return chart(node, scope, state);
    case CORE_PRODUCTION_BLOCK_TYPES.drawing:
      return drawing(node, state);
    case CORE_PRODUCTION_BLOCK_TYPES.embed:
      return embed(node, state);
    case CORE_PRODUCTION_BLOCK_TYPES.callToAction:
      return callToAction(node, state);
    case CORE_PRODUCTION_BLOCK_TYPES.card:
      return card(node, scope, state);
    case CORE_PRODUCTION_BLOCK_TYPES.accordion: {
      const items = node.slots.items ?? [];
      // Native named details enforce exclusive expansion even without a script.
      const group =
        items.length > 1 && node.properties['allow-multiple'] !== true ? scope : undefined;
      return (await renderNodes(items, state, group)).join('');
    }
    case CORE_PRODUCTION_BLOCK_TYPES.accordionItem:
      return accordionItem(node, state);
    case CORE_PRODUCTION_BLOCK_TYPES.tabs:
      return tabs(node, scope, state);
    case CORE_PRODUCTION_BLOCK_TYPES.tab:
      return tab(node, state);
    case CORE_PRODUCTION_BLOCK_TYPES.callout:
      return callout(node, state);
    case CORE_PRODUCTION_BLOCK_TYPES.contentReference:
      return contentReference(node, state);
    case CORE_PRODUCTION_BLOCK_TYPES.contentCollection:
      return contentCollection(node, scope, state);
    case CORE_PRODUCTION_BLOCK_TYPES.money:
      return money(node, state);
    case CORE_PRODUCTION_BLOCK_TYPES.notice:
      return notice(node, scope, state);
    case CORE_PRODUCTION_BLOCK_TYPES.popover:
      return popover(node, scope, state);
    case CORE_PRODUCTION_BLOCK_TYPES.article:
      return article(node, state);
    case CORE_PRODUCTION_BLOCK_TYPES.badge:
      return badge(node, state);
    case CORE_PRODUCTION_BLOCK_TYPES.countdown:
      return countdown(node, scope, state);
    case CORE_PRODUCTION_BLOCK_TYPES.cover:
      return cover(node, scope, state);
    case CORE_PRODUCTION_BLOCK_TYPES.descriptionItem:
      return descriptionItem(node, state);
    case CORE_PRODUCTION_BLOCK_TYPES.descriptionList:
      return descriptionList(node, state);
    case CORE_PRODUCTION_BLOCK_TYPES.divider:
      return divider(node, state);
    case CORE_PRODUCTION_BLOCK_TYPES.icon:
      return icon(node, state);
    case CORE_PRODUCTION_BLOCK_TYPES.label:
      return label(node, state);
    case CORE_PRODUCTION_BLOCK_TYPES.navigation:
      return navigation(node, scope, state);
    case CORE_PRODUCTION_BLOCK_TYPES.navigationItem:
      return navigationItem(node, state);
    case CORE_PRODUCTION_BLOCK_TYPES.progress:
      return progress(node, state);
    case CORE_PRODUCTION_BLOCK_TYPES.search:
      return search(node, state);
    case CORE_PRODUCTION_BLOCK_TYPES.spinner:
      return spinner(node, state);
    case CORE_PRODUCTION_BLOCK_TYPES.table:
      return table(node, state);
    default:
      return (
        localField(node, state) ??
        `<p role="status">Unsupported Studio block ${escapeHtml(node.type)}</p>`
      );
  }
}

const FIELD_CHARACTER_LIMIT = 100_000;
// One Unicode code point occupies at most two UTF-16 code units.
const FIELD_CODE_UNIT_LIMIT = FIELD_CHARACTER_LIMIT * 2;

/** An inert authoring projection. Only trusted context can opt in a field type. */
function localField(node: Readonly<BlueprintNode>, state: RenderState): string | undefined {
  const field = state.context.localFields?.find(
    ({ type, version }) => type === node.type && version === node.version,
  );
  if (field === undefined) return undefined;
  const value = (): unknown => bindingValue(node, 'value', state);
  let text = '';
  switch (field.valueType) {
    case 'text':
    case 'date':
    case 'date-time':
      text = stringValue(value());
      break;
    case 'boolean': {
      const item = value();
      if (typeof item === 'boolean') text = String(item);
      break;
    }
    case 'integer': {
      const item = value();
      if (Number.isSafeInteger(item)) text = String(item);
      break;
    }
    case 'decimal': {
      const item = value();
      text = Number.isFinite(item) ? String(item) : stringValue(item);
      break;
    }
    case 'media':
    case 'resource': {
      const item = value();
      text = stringValue(item);
      if (isRecord(item)) {
        for (const key of ['label', 'alt', 'title', 'id']) {
          if (Object.hasOwn(item, key) && typeof item[key] === 'string') {
            text = item[key];
            break;
          }
        }
      }
      break;
    }
    case 'rich-text':
      text = localRichText(value());
      break;
    default:
      return undefined;
  }
  const element = field.valueType === 'rich-text' ? 'article' : 'p';
  const bounded =
    text.length > FIELD_CHARACTER_LIMIT
      ? Array.from(text.slice(0, FIELD_CODE_UNIT_LIMIT)).slice(0, FIELD_CHARACTER_LIMIT).join('')
      : text;
  return `<${element} data-studio-part="value">${escapeHtml(bounded)}</${element}>`;
}

/** Follow only text and content. Bound traversal even for malformed resolver output. */
function localRichText(value: unknown): string {
  let text = '';
  let remaining = 100_000;
  function visit(item: unknown, depth: number): void {
    remaining -= 1;
    if (typeof item === 'string') {
      text += item.slice(0, FIELD_CODE_UNIT_LIMIT - text.length);
      return;
    }
    if (isRecord(item)) {
      if (Object.hasOwn(item, 'text')) {
        text += stringValue(item.text).slice(0, FIELD_CODE_UNIT_LIMIT - text.length);
      }
      if (!Object.hasOwn(item, 'content')) return;
      item = item.content;
    }
    if (depth === 128 || !Array.isArray(item)) return;
    for (const child of item) {
      if (remaining === 0 || text.length >= FIELD_CODE_UNIT_LIMIT) break;
      visit(child, depth + 1);
    }
  }
  visit(value, 0);
  return text;
}

async function layout(
  node: Readonly<BlueprintNode>,
  kind: string,
  state: RenderState,
): Promise<string> {
  return `<div data-studio-layout="${kind}" data-studio-part="content">${await children(node, kind === 'section' ? 'content' : 'items', state)}</div>`;
}

async function responsiveLayout(
  node: Readonly<BlueprintNode>,
  kind: 'columns' | 'grid',
  scope: string,
  state: RenderState,
): Promise<string> {
  const compact = integerProperty(
    node.responsive?.columns?.compact ?? node.properties.columns,
    1,
    12,
    1,
  );
  const medium = integerProperty(node.responsive?.columns?.medium, 1, 12, compact);
  const expanded = integerProperty(node.responsive?.columns?.expanded, 1, 12, medium);
  state.css.push(
    `[data-studio-scope=${scope}]{--studio-columns-compact:${compact};--studio-columns-medium:${medium};--studio-columns-expanded:${expanded}}`,
  );
  if (kind === 'columns' && node.tracks !== undefined) {
    const tracks = parseStudioTracks(node.tracks);
    const selector = `[data-studio-scope=${scope}]>[data-studio-layout=columns]`;
    const order = [tracks.compact, tracks.medium, tracks.expanded].some((plan) => plan?.reverse);
    const counts = { compact, medium, expanded };
    let css = '',
      previous = '';
    for (const view of ['compact', 'medium', 'expanded'] as const) {
      const count = counts[view];
      const plan = tracks[view];
      const widths =
        plan?.widths.length === count ? plan.widths : Array.from({ length: count }, () => 1);
      const fixedCount = widths.filter((width) => width < 0).length;
      const template = widths
        .map((width) =>
          width > 0 ? `minmax(0,${width}fr)` : `min(${-width}px,${Math.floor(80 / fixedCount)}%)`,
        )
        .join(' ');
      let rule = `${selector}{grid-template-columns:${template}}`;
      if (order) {
        for (let i = 1; i <= (node.slots.items?.length ?? 0); i++)
          rule += `${selector}>:nth-child(${i}){order:${plan?.reverse ? -i : 0}}`;
      }
      if (rule !== previous)
        css +=
          view === 'compact' ? rule : `@media (width>=${view === 'medium' ? 48 : 75}rem){${rule}}`;
      previous = rule;
    }
    state.css.push(css);
  }
  return `<div data-studio-layout="${kind}" data-studio-part="content">${await children(node, 'items', state)}</div>`;
}

async function heading(node: Readonly<BlueprintNode>, state: RenderState): Promise<string> {
  const level = integerProperty(node.properties.level, 1, 6, 2);
  const text = stringValue(await bindingValue(node, 'text', state));
  return `<h${level} data-studio-part="heading">${escapeHtml(text)}</h${level}>`;
}

async function richText(node: Readonly<BlueprintNode>, state: RenderState): Promise<string> {
  const value = await bindingValue(node, 'content', state);
  if (isSafeMarkupFragment(value)) {
    return `<div data-studio-part="content">${renderSafeMarkupFragment(value)}</div>`;
  }
  try {
    return `<div data-studio-part="content">${renderRichText(parseRichTextDocument(value))}</div>`;
  } catch {
    return '<div data-studio-part="content"></div>';
  }
}

function frameImage(
  scope: string,
  selector: string,
  value: unknown,
  state: RenderState,
  imageNode?: Readonly<BlueprintNode>,
): void {
  if (!isMediaReference(value)) return;
  const candidate = value.renditionIntent?.fit;
  const point = value.focalPoint;
  if (
    candidate === undefined &&
    point === undefined &&
    imageNode?.properties.fit === undefined &&
    imageNode?.responsive?.fit === undefined
  )
    return;
  const percent = (n: unknown): number =>
    typeof n === 'number' && n >= 0 && n <= 1 ? Math.round(n * 10000) / 100 : 50;
  const size =
    selector === '[data-studio-cover]'
      ? ''
      : 'display:block;width:100%;height:auto;aspect-ratio:16/9;';
  const style = (choice: unknown): string => {
    const fit =
      choice === 'contain' || choice === 'scale-down' || choice === 'fill' ? choice : 'cover';
    return `[data-studio-scope=${scope}][data-studio-block]>${selector}>img{${size}object-fit:${fit};object-position:${percent(point?.x)}% ${percent(point?.y)}%}`;
  };
  state.css.push(
    !imageNode || candidate !== undefined
      ? style(candidate)
      : responsiveStyles(imageNode, (read) => style(read('fit'))),
  );
}

async function image(
  node: Readonly<BlueprintNode>,
  scope: string,
  state: RenderState,
): Promise<string> {
  const reference = await bindingValue(node, 'asset', state);
  const media = await resolvedMedia(reference, state);
  if (media === undefined) return '<p role="status">Image unavailable</p>';
  frameImage(scope, 'figure', reference, state, node);
  const dimensions = mediaDimensions(media);
  const caption =
    media.caption === undefined ? '' : `<figcaption>${escapeHtml(media.caption)}</figcaption>`;
  return `<figure><img data-studio-part="media" src="${escapeAttribute(media.src)}" alt="${escapeAttribute(media.altText)}" loading="${node.properties.loading === 'eager' ? 'eager' : 'lazy'}"${dimensions}>${caption}</figure>`;
}

async function gallery(
  node: Readonly<BlueprintNode>,
  scope: string,
  state: RenderState,
): Promise<string> {
  const value = await bindingValue(node, 'items', state);
  const references = Array.isArray(value) ? value : [];
  const resolved = await Promise.all(
    references.map((reference) => resolvedMedia(reference, state)),
  );
  const media: ResolvedWebMedia[] = [];
  resolved.forEach((item, index) => {
    if (item === undefined) return;
    frameImage(
      scope,
      `[data-studio-gallery] [data-studio-slide="${media.length}"]${node.properties.lightbox === true ? '>a' : ''}`,
      references[index],
      state,
    );
    media.push(item);
  });
  const presentation = node.properties.presentation === 'slideshow' ? 'slideshow' : 'grid';
  const lightbox = node.properties.lightbox === true;
  const autoplay = node.properties.autoplay === true;
  state.css.push(
    responsiveStyles(
      node,
      (read) =>
        `[data-studio-scope=${scope}]{--studio-gallery-columns:${integerProperty(read('columns'), 1, 12, 4)}}`,
    ),
  );
  if (presentation === 'slideshow' && media.length > 0) {
    state.enhancements.push({
      autoplay,
      kind: 'slideshow',
      nodeId: node.id,
      scope,
    });
  }
  if (lightbox && media.length > 0) {
    state.enhancements.push({ kind: 'lightbox', nodeId: node.id, scope });
  }
  const items = media
    .map(
      (item, index) =>
        `<figure data-studio-slide="${index}">${lightbox ? `<a data-studio-lightbox-open="${index}" href="${escapeAttribute(item.src)}">` : ''}<img data-studio-part="media" src="${escapeAttribute(item.src)}" alt="${escapeAttribute(item.altText)}"${mediaDimensions(item)}>${lightbox ? '</a>' : ''}${item.caption === undefined ? '' : `<figcaption>${escapeHtml(item.caption)}</figcaption>`}</figure>`,
    )
    .join('');
  return `<section data-studio-gallery="${presentation}"${presentation === 'slideshow' ? ` data-studio-slideshow-autoplay="${String(autoplay)}"` : ''} aria-label="Media gallery"><div data-studio-part="content">${items}</div>${presentation === 'slideshow' && media.length > 0 ? '<p><button type="button" data-studio-slide-previous>Previous</button><button type="button" data-studio-slide-next>Next</button></p>' : ''}</section>`;
}

async function video(node: Readonly<BlueprintNode>, state: RenderState): Promise<string> {
  const media = await resolvedMedia(await bindingValue(node, 'asset', state), state);
  if (media === undefined) return '<p role="status">Video unavailable</p>';
  const poster = await resolvedMedia(await bindingValue(node, 'poster', state), state);
  const flags = `${node.properties.controls === false ? '' : ' controls'}${node.properties.autoplay === true ? ' autoplay' : ''}${node.properties.muted === true ? ' muted' : ''}`;
  return `<video data-studio-part="media" src="${escapeAttribute(media.src)}"${poster === undefined ? '' : ` poster="${escapeAttribute(poster.src)}"`}${flags}>${escapeHtml(stringValue(await bindingValue(node, 'captions', state)))}</video>`;
}

async function audio(node: Readonly<BlueprintNode>, state: RenderState): Promise<string> {
  const media = await resolvedMedia(await bindingValue(node, 'asset', state), state);
  if (media === undefined) return '<p role="status">Audio unavailable</p>';
  const flags = `${node.properties.controls === false ? '' : ' controls'}${node.properties.autoplay === true ? ' autoplay' : ''}`;
  const transcript = stringValue(await bindingValue(node, 'transcript', state));
  return `<audio data-studio-part="media" src="${escapeAttribute(media.src)}"${flags}></audio>${transcript.length === 0 ? '' : `<details><summary>Transcript</summary><p>${escapeHtml(transcript)}</p></details>`}`;
}

async function attachment(node: Readonly<BlueprintNode>, state: RenderState): Promise<string> {
  const media = await resolvedMedia(await bindingValue(node, 'asset', state), state);
  if (media === undefined) return '<p role="status">Attachment unavailable</p>';
  const label = stringValue(await bindingValue(node, 'label', state)) || 'Download attachment';
  return `<a data-studio-part="action" href="${escapeAttribute(media.src)}"${node.properties.download === false ? '' : ' download'}>${escapeHtml(label)}</a>`;
}

async function source(
  node: Readonly<BlueprintNode>,
  language: string,
  state: RenderState,
): Promise<string> {
  const value = stringValue(await bindingValue(node, 'source', state));
  const selected = stringProperty(node.properties.language, language);
  const code =
    node.properties['show-line-numbers'] === true
      ? value
          .split(/\r\n?|\n/u)
          .map((line, index) => `<span data-studio-line="${index + 1}">${escapeHtml(line)}</span>`)
          .join('\n')
      : escapeHtml(value);
  return `<pre data-studio-part="content"><code data-language="${escapeAttribute(selected)}">${code}</code></pre>`;
}

async function math(
  node: Readonly<BlueprintNode>,
  scope: string,
  state: RenderState,
): Promise<string> {
  const sourceValue = stringValue(await bindingValue(node, 'source', state));
  const displayMode = node.properties['display-mode'] !== false;
  state.enhancements.push({
    displayMode,
    kind: 'math',
    nodeId: node.id,
    scope,
    source: sourceValue,
  });
  return `<code data-studio-math-source>${escapeHtml(sourceValue)}</code>`;
}

async function diagram(
  node: Readonly<BlueprintNode>,
  scope: string,
  state: RenderState,
): Promise<string> {
  const sourceValue = stringValue(await bindingValue(node, 'source', state));
  const theme = node.properties.theme;
  state.enhancements.push({
    kind: 'diagram',
    nodeId: node.id,
    scope,
    source: sourceValue,
    theme: theme === 'dark' || theme === 'forest' ? theme : 'neutral',
  });
  return `<pre data-studio-diagram-source><code>${escapeHtml(sourceValue)}</code></pre>`;
}

async function dialog(
  node: Readonly<BlueprintNode>,
  scope: string,
  state: RenderState,
): Promise<string> {
  const trigger = stringValue(await bindingValue(node, 'trigger-label', state)) || 'Open dialog';
  const title = stringValue(await bindingValue(node, 'title', state)) || 'Dialog';
  const modal = node.properties.modal !== false;
  const candidatePresentation = stringProperty(node.properties.presentation, '');
  const presentation = ['modal', 'offcanvas', 'overlay'].includes(candidatePresentation)
    ? candidatePresentation
    : 'modal';
  state.enhancements.push({ kind: 'dialog', modal, nodeId: node.id, scope });
  return `<details data-studio-dialog data-studio-dialog-modal="${String(modal)}" data-studio-dialog-presentation="${presentation}"><summary data-studio-dialog-trigger>${escapeHtml(trigger)}</summary><section data-studio-dialog-panel role="dialog" aria-modal="${String(modal)}" aria-labelledby="${scope}-dialog-title" tabindex="-1"><h2 data-studio-part="heading" id="${scope}-dialog-title">${escapeHtml(title)}</h2><div data-studio-part="content">${await children(node, 'content', state)}</div><button type="button" data-studio-dialog-close>Close</button></section></details>`;
}

async function chart(
  node: Readonly<BlueprintNode>,
  scope: string,
  state: RenderState,
): Promise<string> {
  let spec: StudioChartSpec;
  try {
    spec = parseStudioChartSpec(await bindingValue(node, 'chart', state));
  } catch {
    return '<p role="status">Chart data unavailable</p>';
  }
  state.enhancements.push({ kind: 'chart', nodeId: node.id, scope, spec });
  const head = spec.labels.map((label) => `<th scope="col">${escapeHtml(label)}</th>`).join('');
  const rows = spec.datasets
    .map(
      (dataset) =>
        `<tr><th scope="row">${escapeHtml(dataset.label)}</th>${dataset.values.map((value) => `<td>${escapeHtml(String(value))}</td>`).join('')}</tr>`,
    )
    .join('');
  return `${spec.title === undefined ? '' : `<h3 data-studio-part="heading">${escapeHtml(spec.title)}</h3>`}<div data-studio-chart-visual aria-hidden="true"></div><table data-studio-chart-table><thead><tr><th scope="col">Series</th>${head}</tr></thead><tbody>${rows}</tbody></table>`;
}

async function drawing(node: Readonly<BlueprintNode>, state: RenderState): Promise<string> {
  let value: StudioDrawingDocument;
  try {
    value = parseStudioDrawingDocument(await bindingValue(node, 'drawing', state));
  } catch {
    return '<p role="status">Drawing unavailable</p>';
  }
  const strokes = value.strokes
    .map(
      (stroke) =>
        `<polyline fill="none" stroke="${stroke.color.startsWith('#') ? stroke.color : 'currentColor'}" stroke-width="${stroke.width}" points="${stroke.points.map((point) => `${point.x},${point.y}`).join(' ')}"></polyline>`,
    )
    .join('');
  return `<svg data-studio-part="media" viewBox="0 0 ${value.width} ${value.height}" role="img" aria-label="${escapeAttribute(value.alt)}" xmlns="http://www.w3.org/2000/svg">${strokes}</svg>`;
}

async function embed(node: Readonly<BlueprintNode>, state: RenderState): Promise<string> {
  const resource = parseResource(await bindingValue(node, 'resource', state));
  return resource === undefined
    ? '<p role="status">Embedded resource unavailable</p>'
    : renderResource(resource, true);
}

async function callToAction(node: Readonly<BlueprintNode>, state: RenderState): Promise<string> {
  const label = stringValue(await bindingValue(node, 'label', state));
  const href = safeUrl(stringProperty(node.properties.href, ''));
  return href === undefined
    ? `<span data-studio-part="action">${escapeHtml(label)}</span>`
    : `<a data-studio-part="action" href="${escapeAttribute(href)}">${escapeHtml(label)}</a>`;
}

async function card(
  node: Readonly<BlueprintNode>,
  scope: string,
  state: RenderState,
): Promise<string> {
  const reference = await bindingValue(node, 'media', state);
  const media = await resolvedMedia(reference, state);
  if (media !== undefined)
    frameImage(scope, media.caption ? 'article>figure' : 'article', reference, state);
  const title = stringValue(await bindingValue(node, 'title', state));
  const summary = await bindingValue(node, 'summary', state);
  let body: string;
  try {
    body = renderRichText(parseRichTextDocument(summary));
  } catch {
    body = escapeHtml(stringValue(summary));
  }
  const leading = studioCardIcon(node);
  const glyph = leading === undefined ? '' : await renderNode(leading, state, false);
  const actions = await renderNodes(
    (node.slots.actions ?? []).slice(leading === undefined ? 0 : 1),
    state,
  );
  const picture =
    media === undefined
      ? ''
      : `<img data-studio-part="media" src="${escapeAttribute(media.src)}" alt="${escapeAttribute(media.altText)}"${mediaDimensions(media)}>`;
  const figure = media?.caption
    ? `<figure>${picture}<figcaption>${escapeHtml(media.caption)}</figcaption></figure>`
    : picture;
  return `<article>${glyph}${figure}<h3 data-studio-part="heading">${escapeHtml(title)}</h3><div data-studio-part="content">${body}</div><div data-studio-part="action">${actions.join('')}</div></article>`;
}

async function accordionItem(node: Readonly<BlueprintNode>, state: RenderState): Promise<string> {
  const title = stringValue(await bindingValue(node, 'title', state));
  const group = state.accordion === undefined ? '' : ` name="studio-${state.accordion}"`;
  return `<details${group}${node.properties.expanded === true ? ' open' : ''}><summary>${escapeHtml(title)}</summary><div data-studio-part="content">${await children(node, 'content', state)}</div></details>`;
}

async function tabs(
  node: Readonly<BlueprintNode>,
  scope: string,
  state: RenderState,
): Promise<string> {
  const activation = node.properties.activation === 'manual' ? 'manual' : 'automatic';
  const tabNodes = node.slots.items ?? [];
  if (tabNodes.length > 0) {
    state.enhancements.push({ activation, kind: 'tabs', nodeId: node.id, scope });
  }
  const buttons = await Promise.all(
    tabNodes.map(
      async (tabNode, index) =>
        `<button type="button" data-studio-tab="${index}">${escapeHtml(stringValue(await bindingValue(tabNode, 'title', state)))}</button>`,
    ),
  );
  return `<div data-studio-tabs data-studio-tabs-activation="${activation}"><div data-studio-tab-list hidden>${buttons.join('')}</div><div data-studio-part="content">${(await renderNodes(tabNodes, state)).join('')}</div></div>`;
}

async function tab(node: Readonly<BlueprintNode>, state: RenderState): Promise<string> {
  const title = stringValue(await bindingValue(node, 'title', state));
  return `<section data-studio-tab-panel><h3 data-studio-part="heading">${escapeHtml(title)}</h3><div data-studio-part="content">${await children(node, 'content', state)}</div></section>`;
}

async function callout(node: Readonly<BlueprintNode>, state: RenderState): Promise<string> {
  const title = stringValue(await bindingValue(node, 'title', state));
  const content = await bindingValue(node, 'content', state);
  let body: string;
  try {
    body = renderRichText(parseRichTextDocument(content));
  } catch {
    body = escapeHtml(stringValue(content));
  }
  const candidateTone = typeof node.properties.tone === 'string' ? node.properties.tone : '';
  const tone = ['danger', 'information', 'success', 'warning'].includes(candidateTone)
    ? candidateTone
    : 'information';
  return `<aside role="note" data-studio-tone="${tone}"><h3 data-studio-part="heading">${escapeHtml(title)}</h3><div data-studio-part="content">${body}</div></aside>`;
}

async function contentReference(
  node: Readonly<BlueprintNode>,
  state: RenderState,
): Promise<string> {
  const resource = parseResource(await bindingValue(node, 'item', state));
  return resource === undefined
    ? '<p role="status">Content unavailable</p>'
    : renderResource(resource, node.properties.presentation !== 'title');
}

async function contentCollection(
  node: Readonly<BlueprintNode>,
  scope: string,
  state: RenderState,
): Promise<string> {
  const value = await bindingValue(node, 'items', state);
  const resources = (Array.isArray(value) ? value : [])
    .map(parseResource)
    .filter((item): item is ResolvedWebResource => item !== undefined)
    .slice(0, integerProperty(node.properties.limit, 1, 100, 12));
  const candidatePresentation =
    typeof node.properties.presentation === 'string' ? node.properties.presentation : '';
  const presentation = ['cards', 'grid', 'list', 'slideshow'].includes(candidatePresentation)
    ? candidatePresentation
    : 'cards';
  if (presentation === 'slideshow' && resources.length > 0)
    state.enhancements.push({ autoplay: false, kind: 'slideshow', nodeId: node.id, scope });
  return `<div data-studio-collection="${presentation}"${presentation === 'slideshow' ? ' data-studio-slideshow-autoplay="false"' : ''} data-studio-part="content">${resources.map((resource, index) => `<article${presentation === 'slideshow' ? ` data-studio-slide="${index}"` : ''}>${renderResource(resource, true)}</article>`).join('')}</div>`;
}

async function money(node: Readonly<BlueprintNode>, state: RenderState): Promise<string> {
  try {
    const value = parseStudioMoneyValue(await bindingValue(node, 'amount', state));
    return `<data value="${escapeAttribute(`${value.currency} ${value.amount}`)}">${escapeHtml(`${value.amount} ${value.currency}`)}</data>`;
  } catch {
    return '<span role="status">Amount unavailable</span>';
  }
}

async function notice(
  node: Readonly<BlueprintNode>,
  scope: string,
  state: RenderState,
): Promise<string> {
  const title = stringValue(await bindingValue(node, 'title', state));
  const content = await bindingValue(node, 'content', state);
  const candidate = typeof node.properties.tone === 'string' ? node.properties.tone : '';
  const tone = ['comment', 'error', 'information', 'success', 'warning'].includes(candidate)
    ? candidate
    : 'information';
  const assertive = tone === 'error' || tone === 'warning';
  const dismissible = node.properties.dismissible === true;
  if (dismissible) state.enhancements.push({ kind: 'notice', nodeId: node.id, scope });
  let body: string;
  try {
    body = renderRichText(parseRichTextDocument(content));
  } catch {
    body = escapeHtml(stringValue(content));
  }
  return `<aside data-studio-notice data-studio-tone="${tone}" role="${assertive ? 'alert' : 'status'}" aria-live="${assertive ? 'assertive' : 'polite'}">${title.length === 0 ? '' : `<h3 data-studio-part="heading">${escapeHtml(title)}</h3>`}<div data-studio-part="content">${body}</div>${dismissible ? '<button type="button" data-studio-notice-dismiss>Dismiss</button>' : ''}</aside>`;
}

async function popover(
  node: Readonly<BlueprintNode>,
  scope: string,
  state: RenderState,
): Promise<string> {
  const trigger = stringValue(await bindingValue(node, 'trigger-label', state)) || 'Show details';
  const title = stringValue(await bindingValue(node, 'title', state));
  const candidate = typeof node.properties.placement === 'string' ? node.properties.placement : '';
  const placement = ['auto', 'bottom', 'left', 'right', 'top'].includes(candidate)
    ? candidate
    : 'auto';
  const candidatePresentation = stringProperty(node.properties.presentation, '');
  const presentation =
    candidatePresentation === 'dropbar' ||
    candidatePresentation === 'dropdown' ||
    candidatePresentation === 'tooltip'
      ? candidatePresentation
      : 'popover';
  state.enhancements.push({
    dismissOnBlur: node.properties['dismiss-on-blur'] !== false,
    kind: 'popover',
    nodeId: node.id,
    presentation,
    scope,
  });
  return `<details data-studio-popover data-studio-popover-placement="${placement}" data-studio-popover-presentation="${presentation}" data-studio-popover-dismiss-on-blur="${String(node.properties['dismiss-on-blur'] !== false)}"><summary data-studio-popover-trigger>${escapeHtml(trigger)}</summary><aside data-studio-popover-panel role="${presentation === 'tooltip' ? 'tooltip' : 'region'}" aria-labelledby="${scope}-popover-title" tabindex="-1">${title.length === 0 ? `<span class="studio-visually-hidden" id="${scope}-popover-title">${escapeHtml(trigger)}</span>` : `<h3 data-studio-part="heading" id="${scope}-popover-title">${escapeHtml(title)}</h3>`}<div data-studio-part="content">${await children(node, 'content', state)}</div></aside></details>`;
}

async function article(node: Readonly<BlueprintNode>, state: RenderState): Promise<string> {
  const title = stringValue(await bindingValue(node, 'title', state));
  return `<article>${title.length === 0 ? '' : `<h2 data-studio-part="heading">${escapeHtml(title)}</h2>`}<div data-studio-part="content">${await children(node, 'content', state)}</div></article>`;
}

async function badge(node: Readonly<BlueprintNode>, state: RenderState): Promise<string> {
  const appearance = ['outline', 'soft', 'solid'].includes(
    stringProperty(node.properties.appearance, ''),
  )
    ? stringProperty(node.properties.appearance, '')
    : 'solid';
  return `<span data-studio-badge="${appearance}" data-studio-tone="${toneProperty(node.properties.tone)}">${escapeHtml(stringValue(await bindingValue(node, 'label', state)))}</span>`;
}

async function countdown(
  node: Readonly<BlueprintNode>,
  scope: string,
  state: RenderState,
): Promise<string> {
  const target = stringValue(await bindingValue(node, 'target', state));
  const timestamp = Date.parse(target);
  if (!Number.isFinite(timestamp)) return '<span role="status">Countdown unavailable</span>';
  const targetIso = new Date(timestamp).toISOString();
  const completionMessage = stringValue(await bindingValue(node, 'completion-message', state));
  const display = node.properties.display === 'compact' ? 'compact' : 'detailed';
  const expiredBehavior = ['hide', 'message', 'zero'].includes(
    stringProperty(node.properties['expired-behavior'], ''),
  )
    ? (stringProperty(node.properties['expired-behavior'], '') as 'hide' | 'message' | 'zero')
    : 'zero';
  state.enhancements.push({
    completionMessage,
    display,
    expiredBehavior,
    kind: 'countdown',
    nodeId: node.id,
    scope,
    target: targetIso,
  });
  return `<time data-studio-countdown data-studio-countdown-display="${display}" data-studio-countdown-expired-behavior="${expiredBehavior}" datetime="${targetIso}" aria-live="polite"><span data-studio-countdown-value>${escapeHtml(targetIso)}</span><span data-studio-countdown-complete hidden>${escapeHtml(completionMessage)}</span></time>`;
}

async function cover(
  node: Readonly<BlueprintNode>,
  scope: string,
  state: RenderState,
): Promise<string> {
  const reference = await bindingValue(node, 'background', state);
  const background = await resolvedMedia(reference, state);
  if (background !== undefined) frameImage(scope, '[data-studio-cover]', reference, state);
  const overlay = stringProperty(node.properties.overlay, 'medium');
  const opacity =
    overlay === 'none' ? 0 : overlay === 'light' ? 0.2 : overlay === 'strong' ? 0.65 : 0.4;
  state.css.push(`[data-studio-scope=${scope}]{--studio-cover-overlay:${opacity}}`);
  const alignment = ['center', 'end', 'start'].includes(
    stringProperty(node.properties.alignment, ''),
  )
    ? stringProperty(node.properties.alignment, '')
    : 'center';
  return `<section data-studio-cover data-studio-cover-align="${alignment}">${background === undefined ? '' : `<img src="${escapeAttribute(background.src)}" alt="" aria-hidden="true"${mediaDimensions(background)}>`}<div data-studio-part="content">${await children(node, 'content', state)}</div></section>`;
}

async function descriptionItem(node: Readonly<BlueprintNode>, state: RenderState): Promise<string> {
  const term = stringValue(await bindingValue(node, 'term', state));
  const description = await bindingValue(node, 'description', state);
  let body: string;
  try {
    body = renderRichText(parseRichTextDocument(description));
  } catch {
    body = escapeHtml(stringValue(description));
  }
  return `<dt>${escapeHtml(term)}</dt><dd>${body}</dd>`;
}

async function descriptionList(node: Readonly<BlueprintNode>, state: RenderState): Promise<string> {
  const title = stringValue(await bindingValue(node, 'title', state));
  const items = await renderNodes(node.slots.items ?? [], state);
  return `${title.length === 0 ? '' : `<h3 data-studio-part="heading">${escapeHtml(title)}</h3>`}<dl>${items.join('')}</dl>`;
}

async function divider(node: Readonly<BlueprintNode>, state: RenderState): Promise<string> {
  const style = ['dashed', 'dotted', 'solid'].includes(stringProperty(node.properties.style, ''))
    ? stringProperty(node.properties.style, '')
    : 'solid';
  const label = stringValue(await bindingValue(node, 'label', state));
  return `<hr data-studio-divider="${style}"${label.length === 0 ? '' : ` aria-label="${escapeAttribute(label)}"`}>`;
}

async function icon(node: Readonly<BlueprintNode>, state: RenderState): Promise<string> {
  const candidate = stringProperty(node.properties.name, 'symbol');
  const name = /^[a-z][a-z0-9-]{0,62}(?:\/[a-z][a-z0-9-]{0,62})?$/u.test(candidate)
    ? candidate
    : 'symbol';
  const decorative = node.properties.decorative !== false;
  const alternative = stringValue(await bindingValue(node, 'alternative-text', state)) || 'Icon';
  const glyph = isStudioCardIconName(name)
    ? `<svg width="2em" height="2em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"><path d="${STUDIO_CARD_ICONS[name]}"></path></svg>`
    : '';
  return `<span data-studio-icon="${escapeAttribute(name)}" aria-hidden="true">${glyph}</span>${decorative ? '' : `<span class="studio-visually-hidden">${escapeHtml(alternative)}</span>`}`;
}

async function label(node: Readonly<BlueprintNode>, state: RenderState): Promise<string> {
  return `<span data-studio-label data-studio-tone="${toneProperty(node.properties.tone)}">${escapeHtml(stringValue(await bindingValue(node, 'text', state)))}</span>`;
}

async function navigation(
  node: Readonly<BlueprintNode>,
  scope: string,
  state: RenderState,
): Promise<string> {
  const candidate = stringProperty(node.properties.presentation, '');
  const presentation = [
    'breadcrumbs',
    'dotnav',
    'dropnav',
    'navbar',
    'nav',
    'pagination',
    'subnav',
    'thumbnav',
  ].includes(candidate)
    ? candidate
    : 'nav';
  const accessibleLabel = stringValue(await bindingValue(node, 'label', state)) || 'Navigation';
  if ((node.slots.items ?? []).some((item) => (item.slots.children ?? []).length > 0)) {
    state.enhancements.push({ kind: 'navigation', nodeId: node.id, scope });
  }
  const items = await renderNodes(node.slots.items ?? [], state);
  return `<nav data-studio-navigation="${presentation}" aria-label="${escapeAttribute(accessibleLabel)}"><ul>${items.join('')}</ul></nav>`;
}

async function navigationItem(node: Readonly<BlueprintNode>, state: RenderState): Promise<string> {
  const labelValue = stringValue(await bindingValue(node, 'label', state));
  const href = safeUrl(stringProperty(node.properties.href, ''));
  const labelMarkup =
    href === undefined
      ? `<span>${escapeHtml(labelValue)}</span>`
      : `<a href="${escapeAttribute(href)}"${node.properties.current === true ? ' aria-current="page"' : ''}>${escapeHtml(labelValue)}</a>`;
  const childItems = await renderNodes(node.slots.children ?? [], state);
  return `${labelMarkup}${childItems.length === 0 ? '' : `<button type="button" data-studio-navigation-toggle aria-label="Toggle ${escapeAttribute(labelValue)} navigation">Expand</button><ul data-studio-navigation-children>${childItems.join('')}</ul>`}`;
}

async function progress(node: Readonly<BlueprintNode>, state: RenderState): Promise<string> {
  const maximum = integerProperty(node.properties.maximum, 1, 1_000_000, 100);
  const candidate = await bindingValue(node, 'value', state);
  const value =
    typeof candidate === 'number' && Number.isFinite(candidate)
      ? Math.max(0, Math.min(maximum, candidate))
      : 0;
  const labelValue = stringValue(await bindingValue(node, 'label', state)) || 'Progress';
  return `<label>${escapeHtml(labelValue)} <progress max="${maximum}" value="${value}">${value} / ${maximum}</progress></label>`;
}

async function search(node: Readonly<BlueprintNode>, state: RenderState): Promise<string> {
  const action = safeUrl(stringProperty(node.properties.action, ''));
  const candidate = stringProperty(node.properties['query-parameter'], 'q');
  const parameter = /^[A-Za-z][A-Za-z0-9_-]{0,99}$/u.test(candidate) ? candidate : 'q';
  const labelValue = stringValue(await bindingValue(node, 'label', state)) || 'Search';
  const placeholder = stringValue(await bindingValue(node, 'placeholder', state));
  return `<form role="search" method="get"${action === undefined ? '' : ` action="${escapeAttribute(action)}"`}><label>${escapeHtml(labelValue)} <input type="search" name="${parameter}"${placeholder.length === 0 ? '' : ` placeholder="${escapeAttribute(placeholder)}"`}></label><button type="submit">Search</button></form>`;
}

async function spinner(node: Readonly<BlueprintNode>, state: RenderState): Promise<string> {
  const labelValue = stringValue(await bindingValue(node, 'label', state)) || 'Loading';
  if (node.properties.active === false)
    return `<span role="status">${escapeHtml(labelValue)}</span>`;
  const size = ['large', 'medium', 'small'].includes(stringProperty(node.properties.size, ''))
    ? stringProperty(node.properties.size, '')
    : 'medium';
  return `<span role="status"><span data-studio-spinner data-studio-spinner-size="${size}" aria-hidden="true"></span><span class="studio-visually-hidden">${escapeHtml(labelValue)}</span></span>`;
}

async function table(node: Readonly<BlueprintNode>, state: RenderState): Promise<string> {
  try {
    const value = parseStudioTableDocument(await bindingValue(node, 'table', state));
    const headings = value.columns
      .map((column) => `<th scope="col">${escapeHtml(column)}</th>`)
      .join('');
    const rows = value.rows
      .map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`)
      .join('');
    return `<table data-studio-table>${value.caption === undefined ? '' : `<caption>${escapeHtml(value.caption)}</caption>`}<thead><tr>${headings}</tr></thead><tbody>${rows}</tbody></table>`;
  } catch {
    return '<p role="status">Table data unavailable</p>';
  }
}

async function children(
  node: Readonly<BlueprintNode>,
  slot: string,
  state: RenderState,
): Promise<string> {
  return (await renderNodes(node.slots[slot] ?? [], state)).join('');
}

function bindingValue(node: Readonly<BlueprintNode>, port: string, state: RenderState): unknown {
  if (state.region) {
    if (state.context.resolveRegionBinding)
      return state.context.resolveRegionBinding(state.region, node, port);
  } else if (state.context.resolveBinding) return state.context.resolveBinding(node, port);
  const binding = node.bindings[port];
  return binding?.source.kind === 'static-value' ? binding.source.value : undefined;
}

async function resolvedMedia(
  value: unknown,
  state: RenderState,
): Promise<ResolvedWebMedia | undefined> {
  if (!isMediaReference(value) || state.context.resolveMedia === undefined) return undefined;
  const media = state.region
    ? await state.context.resolveMedia(value, state.region)
    : await state.context.resolveMedia(value);
  const src = safeMediaUrl(media, state.context.allowBlobMedia === true);
  return src === undefined ? undefined : { ...media, src };
}

function safeMediaUrl(media: Readonly<ResolvedWebMedia>, allowBlob: boolean): string | undefined {
  const ordinary = safeUrl(media.src);
  if (ordinary !== undefined) return ordinary;
  if (
    !allowBlob ||
    !/^blob:https?:\/\/[A-Za-z0-9.-]+(?::[0-9]+)?\/[A-Za-z0-9._~-]+$/u.test(media.src)
  ) {
    return undefined;
  }
  const mediaType = media.mediaType?.toLowerCase();
  if (
    mediaType === 'image/svg+xml' ||
    mediaType === 'text/html' ||
    mediaType === 'application/xhtml+xml'
  ) {
    return undefined;
  }
  return media.src;
}

function isMediaReference(value: unknown): value is MediaReference {
  return isRecord(value) && value.kind === 'media-reference' && typeof value.assetId === 'string';
}

function parseResource(value: unknown): ResolvedWebResource | undefined {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.label !== 'string')
    return undefined;
  const result: ResolvedWebResource = { id: value.id, label: value.label };
  if (typeof value.summary === 'string') result.summary = value.summary;
  if (typeof value.url === 'string') {
    const url = safeUrl(value.url);
    if (url !== undefined) result.url = url;
  }
  return result;
}

function renderResource(resource: Readonly<ResolvedWebResource>, summary: boolean): string {
  const content = `<span>${escapeHtml(resource.label)}</span>${summary && resource.summary !== undefined ? `<p>${escapeHtml(resource.summary)}</p>` : ''}`;
  return resource.url === undefined
    ? content
    : `<a href="${escapeAttribute(resource.url)}">${content}</a>`;
}

function renderRichText(document: Readonly<StudioRichTextDocument>): string {
  return document.content.map(renderRichTextNode).join('');
}

function renderRichTextNode(node: Readonly<StudioRichTextNode>): string {
  const childrenValue = (node.content ?? []).map(renderRichTextNode).join('');
  switch (node.type) {
    case 'doc':
      return childrenValue;
    case 'paragraph':
      return `<p>${childrenValue}</p>`;
    case 'heading':
      return `<h${headingLevel(node.attrs?.level)}>${childrenValue}</h${headingLevel(node.attrs?.level)}>`;
    case 'blockquote':
      return `<blockquote>${childrenValue}</blockquote>`;
    case 'callout':
      return `<aside data-studio-rich-text-callout data-studio-tone="${richTextCalloutTone(node.attrs?.tone)}">${childrenValue}</aside>`;
    case 'bulletList':
      return `<ul>${childrenValue}</ul>`;
    case 'orderedList':
      return `<ol${typeof node.attrs?.start === 'number' ? ` start="${node.attrs.start}"` : ''}>${childrenValue}</ol>`;
    case 'listItem':
      return `<li>${childrenValue}</li>`;
    case 'checklist':
      return renderRichTextChecklist(node);
    case 'checklistItem':
      return renderRichTextChecklistItem(node, richTextChecklistLevel(node.attrs?.level), []);
    case 'table':
      return renderRichTextTable(node);
    case 'tableRow':
      return `<tr>${childrenValue}</tr>`;
    case 'tableCell':
      return `<td>${childrenValue}</td>`;
    case 'codeBlock':
      return `<pre><code data-language="${escapeAttribute(stringRichTextAttribute(node.attrs?.language, 'text'))}">${escapeHtml(node.text ?? '')}</code></pre>`;
    case 'horizontalRule':
      return '<hr>';
    case 'hardBreak':
      return '<br>';
    case 'text':
      return applyMarks(escapeHtml(node.text ?? ''), node.marks ?? []);
    default:
      return '';
  }
}

function applyMarks(value: string, marks: readonly StudioRichTextMark[]): string {
  let current = value;
  for (const type of ['bold', 'italic', 'strike', 'code', 'highlight'] as const) {
    const mark = marks.find((candidate) => candidate.type === type);
    if (mark === undefined) continue;
    if (type === 'highlight') {
      current = `<mark data-studio-tone="${richTextHighlightTone(mark.attrs?.tone)}">${current}</mark>`;
      continue;
    }
    const element =
      type === 'bold' ? 'strong' : type === 'italic' ? 'em' : type === 'strike' ? 'del' : 'code';
    current = `<${element}>${current}</${element}>`;
  }
  return current;
}

function renderRichTextTable(node: Readonly<StudioRichTextNode>): string {
  const rows = node.content ?? [];
  const renderRow = (row: Readonly<StudioRichTextNode>, header: boolean): string =>
    `<tr>${(row.content ?? [])
      .map((cell) => {
        const content = (cell.content ?? []).map(renderRichTextNode).join('');
        return header ? `<th scope="col">${content}</th>` : `<td>${content}</td>`;
      })
      .join('')}</tr>`;
  if (node.attrs?.header === true) {
    const [heading, ...body] = rows;
    return `<table data-studio-rich-text-table>${heading === undefined ? '' : `<thead>${renderRow(heading, true)}</thead>`}${body.length === 0 ? '' : `<tbody>${body.map((row) => renderRow(row, false)).join('')}</tbody>`}</table>`;
  }
  return `<table data-studio-rich-text-table><tbody>${rows.map((row) => renderRow(row, false)).join('')}</tbody></table>`;
}

interface RichTextChecklistTreeItem {
  children: RichTextChecklistTreeItem[];
  level: 0 | 1 | 2 | 3 | 4;
  node?: Readonly<StudioRichTextNode>;
}

function renderRichTextChecklist(node: Readonly<StudioRichTextNode>): string {
  const root: RichTextChecklistTreeItem[] = [];
  const levels: RichTextChecklistTreeItem[][] = [root];
  for (const item of node.content ?? []) {
    const level = richTextChecklistLevel(item.attrs?.level);
    levels.length = Math.min(level + 1, levels.length);
    while (levels.length <= level) {
      const parentItems = levels.at(-1);
      if (parentItems === undefined) break;
      let parent = parentItems.at(-1);
      if (parent === undefined) {
        parent = {
          children: [],
          level: Math.min(4, levels.length - 1) as 0 | 1 | 2 | 3 | 4,
        };
        parentItems.push(parent);
      }
      levels.push(parent.children);
    }
    levels[level]?.push({ children: [], level, node: item });
  }
  return `<ul data-studio-rich-text-checklist>${renderRichTextChecklistItems(root)}</ul>`;
}

function renderRichTextChecklistItems(items: readonly RichTextChecklistTreeItem[]): string {
  return items
    .map((item) => {
      const children =
        item.children.length === 0
          ? ''
          : `<ul data-studio-rich-text-checklist-level="${item.level + 1}">${renderRichTextChecklistItems(item.children)}</ul>`;
      return item.node === undefined
        ? `<li role="none" data-studio-rich-text-checklist-bridge>${children}</li>`
        : renderRichTextChecklistItem(item.node, item.level, item.children);
    })
    .join('');
}

function renderRichTextChecklistItem(
  node: Readonly<StudioRichTextNode>,
  level: 0 | 1 | 2 | 3 | 4,
  children: readonly RichTextChecklistTreeItem[],
): string {
  const checked = node.attrs?.checked === true;
  const content = (node.content ?? []).map(renderRichTextNode).join('');
  const fallbackLabel = richTextNodeHasText(node) ? '' : ' aria-label="Checklist item"';
  const nested =
    children.length === 0
      ? ''
      : `<ul data-studio-rich-text-checklist-level="${level + 1}">${renderRichTextChecklistItems(children)}</ul>`;
  return `<li data-studio-rich-text-checklist-item data-studio-checked="${String(checked)}" data-studio-level="${level}" aria-level="${level + 1}"><label><input type="checkbox" disabled${fallbackLabel}${checked ? ' checked' : ''}><span data-studio-rich-text-checklist-content>${content}</span></label>${nested}</li>`;
}

function richTextNodeHasText(node: Readonly<StudioRichTextNode>): boolean {
  return (node.content ?? []).some(
    (child) =>
      (child.type === 'text' && (child.text?.length ?? 0) > 0) || richTextNodeHasText(child),
  );
}

function richTextCalloutTone(
  value: JsonValue | undefined,
): 'danger' | 'info' | 'success' | 'warning' {
  return value === 'danger' || value === 'success' || value === 'warning' ? value : 'info';
}

function richTextHighlightTone(
  value: JsonValue | undefined,
): 'accent' | 'danger' | 'info' | 'success' | 'warning' {
  return value === 'danger' || value === 'info' || value === 'success' || value === 'warning'
    ? value
    : 'accent';
}

function richTextChecklistLevel(value: JsonValue | undefined): 0 | 1 | 2 | 3 | 4 {
  return value === 1 || value === 2 || value === 3 || value === 4 ? value : 0;
}

function stringRichTextAttribute(value: JsonValue | undefined, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

function headingLevel(value: JsonValue | undefined): 2 | 3 | 4 {
  return value === 3 || value === 4 ? value : 2;
}

function isSafeMarkupFragment(value: unknown): value is SafeMarkupFragment {
  return (
    isRecord(value) &&
    value.kind === 'safe-markup-fragment' &&
    Array.isArray(value.nodes) &&
    typeof value.policy === 'string'
  );
}

function mediaDimensions(media: Readonly<ResolvedWebMedia>): string {
  return `${media.width === undefined ? '' : ` width="${positiveInteger(media.width)}"`}${media.height === undefined ? '' : ` height="${positiveInteger(media.height)}"`}`;
}

function positiveInteger(value: number): number {
  return Number.isInteger(value) && value > 0 && value <= 100_000 ? value : 1;
}

function integerProperty(
  value: JsonValue | undefined,
  minimum: number,
  maximum: number,
  fallback: number,
): number {
  return typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= minimum &&
    value <= maximum
    ? value
    : fallback;
}

function stringProperty(value: JsonValue | undefined, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

function toneProperty(value: JsonValue | undefined): string {
  const candidate = stringProperty(value, 'neutral');
  return ['error', 'information', 'neutral', 'success', 'warning'].includes(candidate)
    ? candidate
    : 'neutral';
}

function stringValue(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function safeUrl(value: string): string | undefined {
  if (value.startsWith('/') || value.startsWith('#')) return value;
  return /^https:\/\/[A-Za-z0-9.-]+(?::[0-9]+)?(?:[/#?]|$)/u.test(value) ? value : undefined;
}

function blockName(type: string): string {
  return type.slice(type.indexOf('/') + 1);
}

function scopeFor(nodeId: string): string {
  if (!/^[A-Za-z0-9][A-Za-z0-9._:/-]{0,239}$/u.test(nodeId)) {
    throw new TypeError('Studio node id must be a schema-valid stable identifier.');
  }
  let encoded = 's';
  for (let index = 0; index < nodeId.length; index += 1) {
    encoded += nodeId.charCodeAt(index).toString(16).padStart(2, '0');
  }
  return encoded;
}

function presentationAttributes(
  node: Readonly<BlueprintNode>,
  scope: string,
  state: RenderState,
): string {
  if (node.properties.design === undefined) return '';
  let intent: StudioPresentationIntent;
  try {
    intent = parseStudioPresentationIntent(node.properties.design);
  } catch {
    return '';
  }
  let parallax: string | undefined;
  if (intent.animation === 'parallax') {
    try {
      const motion = { ...state.site?.motion, ...parseStudioMotion(node.motion ?? {}) };
      parallax = JSON.stringify(motion);
      if (!motion.parallax) state.css.push(motionCss(scope, intent.animation, motion));
      state.enhancements.push({ kind: 'parallax', nodeId: node.id, scope });
    } catch {
      // Invalid parameters must leave content visible and cannot activate the runtime.
    }
  } else if (intent.animation !== undefined && intent.animation !== 'none') {
    state.css.push(motionCss(scope, intent.animation, node.motion, state.site?.motion));
    state.enhancements.push({
      animation: intent.animation,
      kind: 'motion',
      nodeId: node.id,
      scope,
    });
  }
  const attributes: [string, boolean | string | undefined][] = [
    ['align', intent.align],
    ['animation', intent.animation],
    ['height', intent.height],
    ['inverse', intent.inverse],
    ['margin', intent.margin],
    ['parallax', parallax],
    ['marker', intent.marker],
    ['padding', intent.padding],
    ['position', intent.position],
    ['print', intent.print],
    ['scroll', intent.scrolling],
    ['visible-compact', intent.visibility?.compact],
    ['visible-medium', intent.visibility?.medium],
    ['visible-expanded', intent.visibility?.expanded],
    ['width', intent.width],
  ];
  return attributes
    .filter(([, value]) => value !== undefined)
    .map(([name, value]) => ` data-studio-${name}="${escapeAttribute(String(value))}"`)
    .join('');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
