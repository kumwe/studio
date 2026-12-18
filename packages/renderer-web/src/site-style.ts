import type { StudioSiteModule, StudioSiteStyle, StudioSiteSurface } from '@kumwe/studio-protocol';
import { escapeAttribute, escapeHtml } from './safe-markup.js';
import { siteTypographyCss } from './typography.js';
import type { StudioWebRegion } from './types.js';

const shadows = { none: 'none', soft: '0 4px 16px #0002', strong: '0 10px 32px #0005' };

/** Accept only detached values returned by parseStudioSiteStyle. */
export function surfaceCss(target: string, surface?: StudioSiteSurface): string {
  if (!surface) return '';
  const {
    color,
    background,
    padding,
    radius,
    borderColor,
    borderWidth,
    borderStyle,
    shadow,
    align,
    transform,
    letterSpacing,
  } = surface;
  const props = [];
  if (color !== undefined) props.push(`color:${color}`);
  if (background !== undefined) props.push(`background:${background}`);
  if (padding !== undefined) props.push(`padding:${padding}px`);
  if (radius !== undefined) props.push(`border-radius:${radius}px`);
  if (borderWidth !== undefined || borderColor !== undefined || borderStyle !== undefined)
    props.push(
      `border:${borderWidth ?? 1}px ${borderStyle ?? 'solid'} ${borderColor ?? 'currentColor'}`,
    );
  if (shadow !== undefined) props.push(`box-shadow:${shadows[shadow]}`);
  if (align) props.push(`text-align:${align}`);
  if (transform) props.push(`text-transform:${transform}`);
  if (letterSpacing !== undefined) props.push(`letter-spacing:${letterSpacing}px`);
  return props.length ? `${target}{${props.join(';')}}` : '';
}

function barCss(area: StudioWebRegion, style?: StudioSiteSurface): string {
  const target = `${area}[data-studio-bar]`;
  const align = style?.align;
  return surfaceCss(target, style) + (align ? `${target}{justify-content:${align}}` : '');
}

export function siteCss(site: StudioSiteStyle, editing = false): string {
  const root = '[data-studio-site]';
  let css = siteTypographyCss(site);
  if (site.contentWidth !== undefined)
    css += `${root}{max-inline-size:${site.contentWidth}px;box-sizing:border-box}${root}:not([data-studio-margin]){margin-inline:auto}`;
  if (site.background)
    css += `${root}[data-studio-block]:where(:not([data-studio-inverse=true]):not([data-studio-card])),[data-studio-bar]{background:${site.background}}`;
  if (site.link) css += `${root} a[href]{color:${site.link}}`;
  if (
    editing ||
    site.header ||
    site.footer ||
    site.menu?.length ||
    site.modules?.length ||
    site.headerBlocks?.length ||
    site.footerBlocks?.length
  ) {
    const area = '[data-studio-bar]';
    // Compact menu rules must leave navigation blocks, lists and nested disclosures alone.
    const menu = area + '>nav';
    css += `${area}{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;padding:1rem;gap:1rem;overflow-wrap:anywhere}${area}>[data-studio-block]{flex:0 1 100%}${menu} ul{display:flex;flex-wrap:wrap;gap:1rem;list-style:none;padding:0;margin:0}${menu} summary{cursor:pointer}${area}>hr{flex:0 0 100%;border:0;border-block-start:1px solid;margin:0}${area}>h2{margin:0;min-inline-size:0;flex:1 1 auto}`;
    css += barCss('header', site.headerStyle) + barCss('footer', site.footerStyle);
    if (site.modules?.some((module) => module.kind === 'button')) {
      const button = `${area}>a[data-studio-site-button]`;
      css += `${button}{display:inline-block;text-decoration:none;border-radius:.45em;padding:.65em 1.15em;background:var(--studio-action-background,#2453bd);color:var(--studio-action-color,#fff)}`;
      css += surfaceCss(button, site.button);
    }
    if (site.mobileMenu !== 'wrap' && site.menu?.length)
      css += `${menu}>ul{display:none}${menu} details ul{display:grid;margin-block-start:1rem}@media (width>=48rem){${menu} details{display:none}${menu}>ul{display:flex}}`;
  }
  const nav = `${root} nav[aria-label]`;
  css += surfaceCss(nav, site.navigation);
  if (site.navigation?.color) css += `${nav} :is(li,a,button){color:${site.navigation.color}}`;
  if (site.navigation?.align)
    css += `${nav}{flex:1 1 auto}${nav} ul{justify-content:${site.navigation.align}}`;
  css += surfaceCss(`${root} form input`, site.form);
  css += surfaceCss(`${root} button`, site.button);
  return css;
}

function renderModule({ kind, label, url }: StudioSiteModule): string {
  const text = escapeHtml(label ?? '');
  switch (kind) {
    case 'text':
      return `<span data-studio-site-text>${text}</span>`;
    case 'heading':
      return `<h2>${text}</h2>`;
    case 'divider':
      return '<hr>';
    case 'link':
    case 'button':
      return `<a${kind === 'button' ? ' data-studio-site-button' : ''} href="${escapeAttribute(url ?? '')}">${text}</a>`;
  }
}

/** Only the trusted renderer supplies block output. Plain labels and links remain escaped. */
export function siteBar(
  site: StudioSiteStyle,
  area: StudioWebRegion,
  blocks: string,
  editing: boolean,
): string {
  const position = site.menuPosition ?? 'header';
  const label = site[area];
  const modules =
    site.modules
      ?.filter((item) => item.position === area || item.position === 'both')
      .map(renderModule)
      .join('') ?? '';
  let menu = '';
  if (site.menu?.length && (position === area || position === 'both')) {
    const list = `<ul>${site.menu.map(({ url, label }) => `<li><a href="${escapeAttribute(url)}">${escapeHtml(label)}</a></li>`).join('')}</ul>`;
    const compact =
      site.mobileMenu === 'wrap' ? '' : `<details><summary>Menu</summary>${list}</details>`;
    menu = `<nav aria-label="${area === 'header' ? 'Header' : 'Footer'}">${list}${compact}</nav>`;
  }
  if (!editing && !label && !menu && !modules && !blocks) return '';
  const title = label ? `<span>${escapeHtml(label)}</span>` : '';
  return `<${area} data-studio-site data-studio-bar>${title}${modules}${menu}${blocks}</${area}>`;
}
