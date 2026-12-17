import { CORE_PRODUCTION_BLOCK_TYPES as blocks, parseStudioTypography } from '@kumwe/studio-core';
import type { BlueprintNode, StudioTypography } from '@kumwe/studio-protocol';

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

const fonts = {
  system: 'system-ui,sans-serif',
  sans: 'Arial,Helvetica,sans-serif',
  serif: 'Georgia,serif',
  classic: '"Times New Roman",Times,serif',
  mono: 'ui-monospace,monospace',
};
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

export function typographyCss(
  node: Readonly<BlueprintNode>,
  scope: string,
  defaults: StudioTypography | undefined,
): string {
  const parts = targets.get(node.type);
  if (parts === undefined) return '';
  const local = validTypography(node.typography);
  let css = '';
  for (const part of textParts) {
    const selector = parts[part];
    if (selector === undefined) continue;
    const style = { ...defaults?.[part], ...local?.[part] };
    const declarations = [];
    if (style.color !== undefined) declarations.push(`color:${style.color}`);
    if (style.font !== undefined) declarations.push(`font-family:${fonts[style.font]}`);
    if (style.style !== undefined) declarations.push(`font-style:${style.style}`);
    if (style.weight !== undefined) declarations.push(`font-weight:${weights[style.weight]}`);
    if (style.decoration !== undefined) declarations.push(`text-decoration:${style.decoration}`);
    if (declarations.length === 0) continue;
    const target = `[data-studio-scope=${scope}][data-studio-block][data-studio-node]>${selector}`;
    css += target;
    if (selector.endsWith(content)) {
      css += `,${target} *:is(p,li,h1,h2,h3,h4,h5,h6,blockquote,td,th)`;
    }
    css += `{${declarations.join(';')}}`;
  }
  return css;
}
