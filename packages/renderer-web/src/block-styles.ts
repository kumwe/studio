import { CORE_PRODUCTION_BLOCK_TYPES as blocks } from '@kumwe/studio-core';
import type { BlueprintNode, JsonValue, StudioSiteStyle } from '@kumwe/studio-protocol';
import { surfaceCss } from './site-style.js';

const widths = { compact: 0, medium: 48, expanded: 75 } as const;
const hues = {
  error: '#b42318',
  danger: '#b42318',
  success: '#11754b',
  warning: '#965400',
  information: '#1554b8',
  comment: '#6845aa',
};
const gaps = { none: '0', compact: '.5rem', comfortable: '1rem', spacious: '2rem' };
type ReadProperty = (key: string) => JsonValue | undefined;

/** All viewports share markup. Include escaped line spans only when one view needs them. */
export function hasNumberedLines(node: Readonly<BlueprintNode>): boolean {
  const key = 'show-line-numbers';
  return Object.keys(widths).some(
    (view) => (node.responsive?.[key]?.[view] ?? node.properties[key]) === true,
  );
}

// Responsive edits inherit their base value outside the edited viewport.
export function blockStyles(
  node: Readonly<BlueprintNode>,
  root: string,
  site?: StudioSiteStyle,
): string {
  return responsiveStyles(node, (read) => styles(node, root, read, site));
}

export function responsiveStyles(
  node: Readonly<BlueprintNode>,
  generate: (read: ReadProperty) => string,
): string {
  let css = '',
    previous = '';
  for (const [view, width] of Object.entries(widths)) {
    const read: ReadProperty = (key) => node.responsive?.[key]?.[view] ?? node.properties[key];
    const rule = generate(read);
    if (rule !== previous) css += width === 0 ? rule : `@media (width>=${width}rem){${rule}}`;
    previous = rule;
    if (!node.responsive) break;
  }
  return css;
}

function styles(
  node: Readonly<BlueprintNode>,
  root: string,
  read: ReadProperty,
  site?: StudioSiteStyle,
): string {
  const appearance = read('appearance');
  const tone = read('tone');
  const hue =
    typeof tone === 'string' && Object.hasOwn(hues, tone)
      ? hues[tone as keyof typeof hues]
      : '#475569';
  switch (node.type) {
    case blocks.section:
    case blocks.stack:
    case blocks.columns:
    case blocks.grid: {
      const alignment = read('alignment');
      const spacing = read('spacing');
      const parts: string[] = [];
      const has = (key: string): boolean =>
        node.properties[key] !== undefined || node.responsive?.[key] !== undefined;
      if (
        node.type === blocks.section &&
        (has('alignment') || has('spacing') || site?.spacing !== undefined)
      )
        parts.push('display:grid');
      if (spacing === undefined && site?.spacing !== undefined) parts.push(`gap:${site.spacing}px`);
      else if (has('spacing'))
        parts.push(
          `gap:${typeof spacing === 'string' && Object.hasOwn(gaps, spacing) ? gaps[spacing as keyof typeof gaps] : '1rem'}`,
        );
      if (has('alignment')) {
        const align =
          alignment === 'start' || alignment === 'end' || alignment === 'center'
            ? alignment
            : 'stretch';
        parts.push(`align-items:${align}`);
        // A section uses one grid track per row. Also position each child along the inline axis.
        if (node.type === blocks.section) parts.push(`justify-items:${align}`);
      }
      if (node.type === blocks.stack && has('direction'))
        parts.push(`flex-direction:${read('direction') === 'inline' ? 'row' : 'column'}`);
      if (has('visibility'))
        parts.push(`visibility:${read('visibility') === 'hidden' ? 'hidden' : 'visible'}`);
      return parts.length === 0 ? '' : `${root}>[data-studio-layout]{${parts.join(';')}}`;
    }
    case blocks.card: {
      const surface =
        appearance === 'bordered'
          ? 'border:var(--studio-card-border,1px solid #8995a6);background:var(--studio-card-bordered,transparent);box-shadow:none'
          : appearance === 'elevated'
            ? 'border:0;background:var(--studio-card-elevated,color-mix(in srgb,currentColor 6%,transparent));box-shadow:var(--studio-card-shadow,0 .5rem 1.5rem #0004,0 0 0 1px #8883)'
            : 'border:0;background:transparent;box-shadow:none';
      const { padding: inset, align, ...theme } = site?.card ?? {};
      const alignment = align ? `${root}:not([data-studio-align]){text-align:${align}}` : '';
      const padding =
        inset !== undefined
          ? `${inset}px`
          : appearance === 'bordered' || appearance === 'elevated'
            ? 'var(--studio-card-padding,1rem)'
            : '0';
      const color = theme.color;
      const text = color
        ? `${root}>article>[data-studio-part=content] :where(p,li,th,td,blockquote){color:${color}}`
        : '';
      return `${root}{border-radius:.75rem;${surface}}${root}:not([data-studio-padding]){padding:${padding}}${surfaceCss(root, theme)}${alignment}${text}${root}[data-studio-inverse=true]{background:var(--studio-inverse-background,CanvasText)}`;
    }
    case blocks.callToAction: {
      const action =
        appearance === 'link'
          ? 'background:none;border:0;padding:0;color:inherit;text-decoration:underline'
          : 'border-radius:.45em;border:1px solid;padding:.65em 1.15em;' +
            (appearance === 'secondary'
              ? 'background:transparent;color:inherit'
              : 'background:var(--studio-action-background,#2453bd);color:var(--studio-action-color,#fff);border-color:transparent');
      const target = `${root}>:is(a,span)[data-studio-part=action]:only-child`;
      const theme =
        appearance === 'link'
          ? site?.link
            ? `${target}{color:${site.link}}`
            : ''
          : surfaceCss(target, site?.button);
      const align = appearance !== 'link' && site?.button?.align;
      const placement = align ? `${root}:not([data-studio-align]){text-align:${align}}` : '';
      return `${target}{display:inline-block;${action}}${theme}${placement}`;
    }
    case blocks.badge:
    case blocks.label: {
      const label = node.type === blocks.label;
      const name = typeof tone === 'string' && Object.hasOwn(hues, tone) ? tone : 'neutral';
      const ink = label ? hue : `var(--studio-badge-${name},${hue})`;
      const fill =
        appearance === 'soft' || label
          ? `background:color-mix(in srgb,${ink} 15%,transparent);color:${label ? 'inherit' : ink};border:0;border-inline-start:.2em solid ${ink}`
          : appearance === 'outline'
            ? `background:transparent;color:${ink};border:1px solid ${ink}`
            : `background:${hue};color:white;border:0`;
      return `${root}>span{padding:.2em .6em;opacity:1;${fill}}`;
    }
    case blocks.callout:
    case blocks.notice:
      return `${root}>aside{border-inline-start:.25rem solid ${hue};padding:.75rem 1rem;background:color-mix(in srgb,${hue} 10%,transparent)}`;
    case blocks.divider: {
      const style = read('style');
      return `${root}>hr{border:0;border-block-start:2px ${style === 'dotted' || style === 'dashed' ? style : 'solid'}}`;
    }
    case blocks.spinner: {
      const size = read('size');
      return `${root} [data-studio-spinner]{font-size:${size === 'small' ? '.75em' : size === 'large' ? '1.5em' : '1em'}}`;
    }
    case blocks.cover: {
      const align = read('alignment');
      return `${root}>[data-studio-cover]>[data-studio-part=content]{justify-self:${align === 'start' || align === 'end' ? align : 'center'}}`;
    }
    case blocks.gallery:
      return `${root}>[data-studio-gallery=grid]{display:block}${root}>[data-studio-gallery=grid]>div{display:grid;grid-template-columns:repeat(var(--studio-gallery-columns),minmax(0,1fr));gap:1rem}${root}>[data-studio-gallery=slideshow] figure{flex:0 0 100%}`;
    case blocks.diagram: {
      const theme = read('theme');
      const colors =
        theme === 'dark'
          ? 'background:#192337;color:#f6f7fa'
          : theme === 'forest'
            ? 'background:#daf2df;color:#113e29'
            : 'background:#f2f4f7;color:#162130';
      return `${root}>:is(pre,svg){box-sizing:border-box;max-width:100%;overflow:auto;padding:1rem;${colors}}`;
    }
    case blocks.embed: {
      const ratio = read('aspect-ratio');
      const cssRatio =
        ratio === '1:1' ? '1' : ratio === '4:3' ? '4/3' : ratio === '21:9' ? '21/9' : '16/9';
      return `${root}{aspect-ratio:${cssRatio};overflow:auto;display:grid;place-items:center;border:1px solid}`;
    }
    case blocks.math:
      return `${root}>[data-studio-math-source]{${read('display-mode') === false ? 'display:inline;text-align:start' : 'display:block;text-align:center'}}`;
    case blocks.code:
      if (!hasNumberedLines(node)) return '';
      return read('show-line-numbers') === true
        ? `${root}>pre>code>span:before{content:attr(data-studio-line);display:inline-block;min-width:3ch;margin-inline-end:1em;text-align:end;opacity:.65;user-select:none}`
        : `${root}>pre>code>span:before{content:none}`;
    default:
      return '';
  }
}
