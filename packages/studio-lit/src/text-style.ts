import { CORE_PRODUCTION_BLOCK_TYPES as block, STUDIO_FONTS } from '@kumwe/studio-core';
import type {
  BlueprintNode,
  StudioFont,
  StudioSiteStyle,
  StudioSiteTextPart,
  StudioStyleRole,
  StudioTextStyle,
  StudioTypography,
} from '@kumwe/studio-protocol';
import { STUDIO_FONT_STACKS, studioTextLevel } from '@kumwe/studio-renderer-web';
import { html, nothing, type TemplateResult } from 'lit';
import { keyed } from 'lit/directives/keyed.js';

type TextPart = keyof StudioTypography;
type Choice = Exclude<keyof StudioTextStyle, 'color'>;
type Message = (key: string) => string;

interface TextStyleControl {
  node?: BlueprintNode;
  page: StudioTypography | undefined;
  site?: StudioSiteStyle | undefined;
  baseFont?: StudioFont | undefined;
  baseColor?: string | undefined;
  parts: readonly TextPart[];
  part: TextPart;
  disabled: boolean;
  message: Message;
  onPart: (part: TextPart) => void;
  onChange: (style: StudioTextStyle) => void;
  onSite?: (level: StudioSiteTextPart) => void;
}

export const roles: Record<StudioStyleRole, string> = {
  default: 'studio.shell/type-default',
  secondary: 'studio.shell/type-secondary',
  tertiary: 'studio.shell/type-tertiary',
};
export const roleNames: readonly StudioStyleRole[] = ['default', 'secondary', 'tertiary'];

const faces: Partial<Record<StudioFont, string>> = {
  system: 'studio.shell/text-style-system',
  sans: 'studio.shell/text-style-sans',
  serif: 'studio.shell/text-style-serif',
  classic: 'studio.shell/text-style-classic',
  mono: 'studio.shell/text-style-mono',
};
export function fontName(id: StudioFont, message: Message): string {
  if (!STUDIO_FONTS.includes(id)) return message('studio.shell/type-base');
  const label = faces[id];
  return label
    ? message(label)
    : (STUDIO_FONT_STACKS[id].split(',')[0]?.replaceAll(/["']/gu, '') ?? id);
}

const choices = {
  decoration: {
    none: 'studio.shell/text-style-none',
    underline: 'studio.shell/text-style-underline',
    'line-through': 'studio.shell/text-style-strike',
    overline: 'studio.shell/text-style-overline',
    line: 'studio.shell/type-line',
    bullet: 'studio.shell/type-bullet',
  },
  weight: {
    regular: 'studio.shell/text-style-regular',
    medium: 'studio.shell/text-style-medium',
    bold: 'studio.shell/text-style-bold',
  },
  style: {
    normal: 'studio.shell/text-style-normal',
    italic: 'studio.shell/text-style-italic',
  },
} as const;

export function optionLabels(field: Choice, message: Message, expanded = true): [string, string][] {
  if (field === 'font')
    return STUDIO_FONTS.filter((id) => expanded || faces[id]).map((id) => [
      id,
      fontName(id, message),
    ]);
  return Object.entries(choices[field])
    .filter(([id]) => expanded || (id !== 'line' && id !== 'bullet'))
    .map(([id, key]) => [id, message(key)]);
}

export function renderColor({
  id,
  label,
  message,
  value,
  fallback,
  inherited,
  disabled = false,
  change,
  clear,
}: {
  id: string;
  label: string;
  message: Message;
  value: string | undefined;
  fallback: string;
  inherited?: string | undefined;
  disabled?: boolean;
  change: (hex: string) => void;
  clear?: string;
}): TemplateResult {
  // Accept shorthand when typing, but only send canonical RGB values to the session.
  function commit(event: Event): void {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement) || disabled) return;
    const raw = input.value.trim();
    const hex = raw.replace(/^#/u, '').toLowerCase();
    if (raw !== '' && !/^(?:[a-f0-9]{3}|[a-f0-9]{6})$/u.test(hex)) {
      input.value = raw;
      input.setAttribute('data-checked', '');
      return;
    }
    input.removeAttribute('data-checked');
    const rgb = hex.length === 3 ? hex.replace(/./gu, '$&$&') : hex;
    const color = rgb === '' ? '' : '#' + rgb;
    input.value = color;
    if (color !== (value ?? '').toLowerCase()) change(color);
  }

  return html`<div class="text-color">
    <label for=${id}>${label}</label>
    <div class="text-color-value">
      <input
        id=${id}
        type="color"
        ?disabled=${disabled}
        ?data-theme=${!value && !inherited}
        .value=${value ?? inherited ?? '#3754ba'}
        @change=${commit}
      />
      <input
        class="text-hex"
        type="text"
        pattern="#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})"
        dir="ltr"
        spellcheck="false"
        autocomplete="off"
        aria-label=${message('studio.shell/text-style-hex') + ' · ' + label}
        aria-describedby=${id + '-help'}
        placeholder=${inherited ?? fallback}
        .value=${value ?? ''}
        ?disabled=${disabled}
        @change=${commit}
        @input=${(event: Event): void => {
          const input = event.currentTarget;
          if (input instanceof HTMLInputElement) input.removeAttribute('data-checked');
        }}
        @keydown=${(event: KeyboardEvent): void => {
          const input = event.currentTarget;
          if (!(input instanceof HTMLInputElement) || event.isComposing) return;
          if (event.key === 'Enter') {
            event.preventDefault();
            commit(event);
          } else if (event.key === 'Escape') {
            input.value = value ?? '';
            input.removeAttribute('data-checked');
          }
        }}
      />
      <button
        type="button"
        aria-label=${clear ?? message('studio.shell/type-reset-color')}
        title=${clear ?? message('studio.shell/type-reset-color')}
        ?disabled=${disabled || !value}
        @click=${() => {
          if (!disabled && value) change('');
        }}
      >
        ×
      </button>
    </div>
    <small id=${id + '-help'} role="alert">${message('studio.shell/text-style-invalid')}</small>
  </div>`;
}

function isRole(value: string | undefined): value is StudioStyleRole {
  return !!value && Object.hasOwn(roles, value);
}

/** Edits just one text role, leaving the block's content and dynamic bindings untouched. */
export function renderTextStyle({
  node,
  page,
  site,
  baseFont,
  baseColor,
  parts,
  part,
  disabled,
  message,
  onPart,
  onChange,
  onSite,
}: TextStyleControl): TemplateResult | typeof nothing {
  if (!parts[0]) return nothing;
  const active = parts.includes(part) ? part : parts[0];
  const current = (node ? node.typography : page)?.[active] ?? {};
  const inherited = node ? page?.[active] : undefined;
  const level = studioTextLevel(node, active);
  const allHeadings = !node && active === 'heading';
  const global = allHeadings ? undefined : site?.typography?.[level];
  const body = site?.typography?.body;
  const defaults = {
    font: global?.default?.font ?? body?.default?.font ?? baseFont,
    color: global?.default?.color ?? body?.default?.color ?? baseColor,
    decoration: global?.default?.decoration ?? (baseFont ? 'none' : undefined),
  };
  const theme = message(site ? 'studio.shell/type-base' : 'studio.shell/text-style-theme');

  function update(field: keyof StudioTextStyle, value: string): void {
    if (disabled || (current[field] ?? '') === value) return;
    const style = { ...current };
    if (value === '') Reflect.deleteProperty(style, field);
    else Object.assign(style, { [field]: value });
    onChange(style);
  }

  function select(field: keyof StudioTextStyle, label: string): TemplateResult {
    const options = field === 'color' ? [] : optionLabels(field, message, !!site);
    const linked = !!site && (field === 'font' || field === 'decoration' || field === 'color');
    const roleLabel = (role: StudioStyleRole): string => {
      const value =
        allHeadings || field === 'weight' || field === 'style'
          ? undefined
          : (global?.[role]?.[field] ?? defaults[field]);
      const name = options.find(([id]) => id === value)?.[1] ?? value;
      return (
        message(roles[role]) +
        ' · ' +
        (name ?? (allHeadings ? message('studio.shell/type-levels') : theme))
      );
    };
    const source = inherited?.[field];
    const base =
      field === 'weight'
        ? global?.weight
        : field === 'style'
          ? (global?.style ?? body?.style)
          : undefined;
    const detail = options.find(([id]) => id === base)?.[1];
    const fallback = source
      ? message('studio.shell/style-page') +
        ' · ' +
        (isRole(source)
          ? roleLabel(source)
          : (options.find(([id]) => id === source)?.[1] ?? source))
      : linked
        ? roleLabel('default')
        : detail
          ? message('studio.shell/type-site') + ' · ' + detail
          : allHeadings && site
            ? message('studio.shell/type-levels')
            : theme;
    const value = current[field] ?? '';
    const concrete = options.map(
      ([option, name]) =>
        html`<option value=${option} .selected=${value === option}>${name}</option>`,
    );
    return html`<label>
      <span>${message(label)}</span>
      <select
        data-style=${field}
        ?disabled=${disabled}
        @change=${(event: Event): void => {
          const input = event.currentTarget;
          if (!(input instanceof HTMLSelectElement)) return;
          const next = input.value;
          if (next === '' || (linked && isRole(next)) || options.some(([id]) => id === next))
            update(field, next);
        }}
      >
        <option value="" .selected=${!value}>${fallback}</option>
        ${linked ? roleNames.filter((role) => role !== 'default' || source !== undefined || value === 'default').map((role) => html`<option value=${role} .selected=${value === role}>${roleLabel(role)}</option>`) : nothing}
        ${field === 'color' && value && !isRole(value) ? html`<option value=${value} selected>${message('studio.shell/type-custom')} · ${value}</option>` : nothing}
        ${linked && options.length ? html`<optgroup label=${message('studio.shell/type-custom')}>${concrete}</optgroup>` : concrete}
      </select>
    </label>`;
  }
  const color = current.color ?? inherited?.color;
  const colorRole = isRole(color) ? color : 'default';
  const resolved =
    color && !isRole(color)
      ? color
      : allHeadings
        ? undefined
        : (global?.[colorRole]?.color ?? defaults.color);

  return html`<section
    class="text-style"
    aria-labelledby=${node ? 'text-style-heading' : 'page-type-heading'}
  >
    <div class="text-style-header">
      <h3 id=${node ? 'text-style-heading' : 'page-type-heading'} tabindex="-1">
        ${message(node ? 'studio.shell/text-style-heading' : 'studio.shell/page-styles')}
      </h3>
      <button
        type="button"
        ?disabled=${disabled || Object.keys(current).length === 0}
        @click=${() => {
          if (!disabled) onChange({});
        }}
      >
        ${message('studio.shell/text-style-reset')}
      </button>
    </div>
    ${
      parts.length > 1
        ? html`<div class="text-style-parts">
            ${parts.map(
              (target) =>
                html`<button
                  type="button"
                  aria-pressed=${String(target === active)}
                  @click=${() => onPart(target)}
                >
                  ${message(
                    target === 'heading'
                      ? node
                        ? 'studio.shell/text-style-title'
                        : 'studio.shell/style-headings'
                      : !node
                        ? 'studio.shell/style-other-text'
                        : node.type === block.card
                          ? 'studio.shell/text-style-summary'
                          : 'studio.shell/text-style-body',
                  )}
                </button>`,
            )}
          </div>`
        : nothing
    }
    ${!node ? html`<p class="hint">${message('studio.shell/page-style-help')}</p>` : nothing}
    ${select('font', 'studio.shell/text-style-font')}
    ${site ? select('color', 'studio.shell/text-style-color') : nothing}
    ${keyed(
      JSON.stringify([node?.id, active]),
      renderColor({
        id: node ? 'color-picker' : 'page-color-picker',
        label: message(site ? 'studio.shell/type-custom-color' : 'studio.shell/text-style-color'),
        message,
        value: isRole(current.color) ? undefined : current.color,
        inherited: resolved,
        fallback: theme,
        disabled,
        change: (hex) => update('color', hex),
        ...(site ? {} : { clear: message('studio.shell/text-style-clear') }),
      }),
    )}
    ${select('decoration', 'studio.shell/text-style-decoration')}
    ${select('weight', 'studio.shell/text-style-weight')}
    ${select('style', 'studio.shell/text-style-style')}
    ${
      site && onSite
        ? html`<button
            type="button"
            class="edit-global-type"
            @click=${() => onSite(allHeadings ? 'h1' : level)}
          >
            ${message('studio.shell/type-edit')}${!allHeadings && active === 'heading' ? ' · ' + level.toUpperCase() : ''}
          </button>`
        : nothing
    }
  </section>`;
}
