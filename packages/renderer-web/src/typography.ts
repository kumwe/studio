import { CORE_PRODUCTION_BLOCK_TYPES as blocks, parseStudioTypography } from '@kumwe/studio-core';
import type {
  BlueprintNode,
  StudioDecoration,
  StudioFont,
  StudioSiteStyle,
  StudioSiteTextPart,
  StudioSiteTextStyle,
  StudioTextStyle,
  StudioStyleRole,
  StudioTypography,
} from '@kumwe/studio-protocol';

const heading = '[data-studio-part=heading]';
const content = '[data-studio-part=content]';
const action = ':is(a,span)[data-studio-part=action]:only-child';
const targets = new Map<string, Partial<Record<keyof StudioTypography, string>>>([
  [blocks.heading, { heading }],
  [blocks.richText, { body: content }],
  [blocks.card, { heading: `article>${heading}`, body: `article>${content}` }],
  [blocks.callout, { heading: `aside>${heading}`, body: `aside>${content}` }],
  [blocks.notice, { heading: `aside>${heading}`, body: `aside>${content}` }],
  [blocks.article, { heading: `article>${heading}` }],
  [blocks.accordionItem, { heading: 'details>summary' }],
  [blocks.tab, { heading: `section>${heading}` }],
  [blocks.callToAction, { body: action }],
  [blocks.attachment, { body: action }],
  [blocks.badge, { body: '[data-studio-badge]' }],
  [blocks.label, { body: '[data-studio-label]' }],
]);

/** Only renderer-owned stacks are eligible for CSS and authoring previews. */
export const STUDIO_FONT_STACKS: Readonly<Record<StudioFont, string>> = Object.freeze({
  system: 'system-ui,sans-serif',
  sans: 'Arial,Helvetica,sans-serif',
  serif: 'Georgia,serif',
  classic: '"Times New Roman",Times,serif',
  mono: 'ui-monospace,monospace',
  inter: 'Inter,sans-serif',
  urbanist: 'Urbanist,sans-serif',
  roboto: 'Roboto,sans-serif',
  lato: 'Lato,sans-serif',
  montserrat: 'Montserrat,sans-serif',
  opensans: '"Open Sans",sans-serif',
  poppins: 'Poppins,sans-serif',
  raleway: 'Raleway,sans-serif',
  merriweather: 'Merriweather,serif',
  nunito: 'Nunito,sans-serif',
  verdana: 'Verdana,sans-serif',
  trebuchet: '"Trebuchet MS",sans-serif',
  tahoma: 'Tahoma,sans-serif',
  garamond: 'Garamond,serif',
});
const weights = { regular: 400, medium: 500, bold: 700 };
const textParts = ['heading', 'body'] as const;

/** Return editable text parts in display order, excluding child blocks and unsupported types. */
export function studioTextParts(type: string): readonly ('heading' | 'body')[] {
  const parts = targets.get(type);
  return parts === undefined ? [] : textParts.filter((part) => parts[part] !== undefined);
}

// Treat the two layers separately so an invalid override cannot hide valid defaults.
export function validTypography(value: unknown): StudioTypography | undefined {
  if (value === undefined) return undefined;
  try {
    return parseStudioTypography(value);
  } catch {
    return undefined;
  }
}

/** The semantic level of a title determines which site role its inspector edits. */
export function studioTextLevel(
  node: Readonly<BlueprintNode> | undefined,
  part: keyof StudioTypography,
): StudioSiteTextPart {
  if (part === 'body') return 'body';
  if (!node || node.type === blocks.article) return 'h2';
  if (node.type !== blocks.heading) return 'h3';
  const level = node.properties.level;
  if (typeof level === 'number' && Number.isInteger(level) && level >= 1 && level <= 6)
    return `h${level}` as StudioSiteTextPart;
  return 'h2';
}

function isRole(value: string | undefined): value is StudioStyleRole {
  return value === 'default' || value === 'secondary' || value === 'tertiary';
}

function choice<T extends string>(
  value: T | StudioStyleRole | undefined,
  get: (role: StudioStyleRole) => T | undefined,
): T | undefined {
  return isRole(value) ? (get(value) ?? get('default')) : value;
}

// Zero total inline advance lets normal text alignment position the rules, even
// with mixed inline marks, wrapping, inherited alignment and right-to-left text.
function ornaments(
  target: string,
  decoration: StudioDecoration,
  style?: StudioSiteTextStyle,
  reset = false,
): string {
  const { ruleColor = 'currentColor', ruleGap = 12, ruleLength = 100, ruleWidth = 2 } = style ?? {};
  const base = `content:"";display:inline-block;vertical-align:middle;background:${ruleColor}`;
  if (decoration === 'line') {
    const rule = `${base};position:relative;inline-size:${ruleLength}%;block-size:${ruleWidth}px`;
    return `${target}{overflow:clip}${target}::before{${rule};margin-inline:-${ruleLength}% 0;inset-inline-end:${ruleGap}px}${target}::after{${rule};margin-inline-end:-${ruleLength}%;inset-inline-start:${ruleGap}px}`;
  }
  if (decoration === 'bullet') {
    return (
      `${target}::before{${base};position:static;inline-size:${ruleWidth}px;block-size:${ruleLength / 100}em;margin-inline:0 ${ruleGap}px}` +
      (reset ? `${target}::after{content:none}` : '')
    );
  }
  return reset ? `${target}::before,${target}::after{content:none}` : '';
}

function declarations(style: StudioTextStyle, site?: StudioSiteTextStyle): string[] {
  const declarations = [];
  const color = choice(style.color, (key) => site?.[key]?.color);
  const font = choice<StudioFont>(style.font, (key) => site?.[key]?.font);
  if (color !== undefined) declarations.push(`color:${color}`);
  if (font !== undefined) declarations.push(`font-family:${STUDIO_FONT_STACKS[font]}`);
  if (style.style !== undefined) declarations.push(`font-style:${style.style}`);
  if (style.weight !== undefined) declarations.push(`font-weight:${weights[style.weight]}`);
  return declarations;
}

function decorationValue(value: StudioDecoration): string {
  return 'text-decoration:' + (value === 'line' || value === 'bullet' ? 'none' : value);
}

export function typographyCss(
  node: Readonly<BlueprintNode>,
  scope: string,
  defaults: StudioTypography | undefined,
  site?: StudioSiteStyle,
): string {
  const parts = targets.get(node.type);
  if (parts === undefined) return '';
  const local = validTypography(node.typography);
  let css = '';
  for (const part of textParts) {
    const selector = parts[part];
    if (selector === undefined) continue;
    const style = { ...defaults?.[part], ...local?.[part] };
    const level = site?.typography?.[studioTextLevel(node, part)];
    const props = declarations(style, level);
    const decoration = choice<StudioDecoration>(
      style.decoration,
      (key) => level?.[key]?.decoration,
    );
    if (decoration !== undefined) props.push(decorationValue(decoration));
    if (!props.length) continue;
    const target = `[data-studio-scope=${scope}][data-studio-block][data-studio-node]>${selector}`;
    css += target;
    const rich = selector.endsWith(content);
    if (rich) css += `,${target} *:is(p,li,h1,h2,h3,h4,h5,h6,blockquote,td,th)`;
    css += `{${props.join(';')}}`;
    if (decoration !== undefined) {
      // A rich-text override can also replace an ornament inherited by one
      // of its embedded headings. Never remove unrelated host pseudo-elements.
      const levels = rich ? Object.values(site?.typography ?? {}) : [level];
      const reset = levels.some(
        (group) => group?.default?.decoration === 'line' || group?.default?.decoration === 'bullet',
      );
      const text = rich
        ? `:is(${target}:not(:has(*)):not(:empty),${target} :is(p,h1,h2,h3,h4,h5,h6,li:not(:has(p))))`
        : target;
      css += ornaments(text, decoration, level, reset);
    }
  }
  return css;
}

export function siteTypographyCss(site: StudioSiteStyle): string {
  let css = '';
  const root = '[data-studio-site]';
  const scope = `${root}:is([data-studio-block],[data-studio-bar])`;
  for (const part of ['body', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const) {
    const style = site.typography?.[part];
    if (!style) continue;
    const { size, mobileSize, tabletSize, letterSpacing, lineHeight } = style;
    const props = declarations({ ...style.default, ...style });
    if (size !== undefined) props.push(`font-size:${size}px`);
    if (letterSpacing !== undefined) props.push(`letter-spacing:${letterSpacing}px`);
    if (lineHeight !== undefined) props.push(`line-height:${lineHeight}`);
    const title =
      part === 'h3' ? ':is(h3,[data-studio-block=accordion-item]>details>summary)' : part;
    const target =
      part === 'body' ? `${root},${scope} :is(p,li,td,th,blockquote)` : `${scope} ${title}`;
    if (props.length) css += `${target}{${props.join(';')}}`;
    const decoration = style.default?.decoration;
    if (decoration !== undefined) {
      const text =
        part === 'body'
          ? `${scope} :is(p,li:not(:has(p)):not(nav *),[data-studio-site-text],:where(:is(article,aside)>[data-studio-part=content]:not(:has(*)):not(:empty)),[data-studio-label],[data-studio-badge],a[data-studio-part=action],span[data-studio-part=action])`
          : target;
      css += `${text}{${decorationValue(decoration)}}` + ornaments(text, decoration, style);
    }
    if (tabletSize !== undefined)
      css += `@media (width>=48rem){@media (width<75rem){${target}{font-size:${tabletSize}px}}}`;
    if (mobileSize !== undefined)
      css += `@media (width<48rem){${target}{font-size:${mobileSize}px}}`;
  }
  return css;
}
