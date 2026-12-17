import { CORE_PRODUCTION_BLOCK_TYPES as block } from '@kumwe/studio-core';
import type { BlueprintNode, StudioTextStyle, StudioTypography } from '@kumwe/studio-protocol';
import { html, nothing, type TemplateResult } from 'lit';
import { keyed } from 'lit/directives/keyed.js';

type TextPart = keyof StudioTypography;
type Choice = Exclude<keyof StudioTextStyle, 'color'>;

interface TextStyleControl {
  node?: BlueprintNode;
  page: StudioTypography | undefined;
  parts: readonly TextPart[];
  part: TextPart;
  disabled: boolean;
  message: (key: string) => string;
  onPart: (part: TextPart) => void;
  onChange: (style: StudioTextStyle) => void;
}

const choices = {
  font: [
    ['system', 'studio.shell/text-style-system'],
    ['sans', 'studio.shell/text-style-sans'],
    ['serif', 'studio.shell/text-style-serif'],
    ['classic', 'studio.shell/text-style-classic'],
    ['mono', 'studio.shell/text-style-mono'],
  ],
  decoration: [
    ['none', 'studio.shell/text-style-none'],
    ['underline', 'studio.shell/text-style-underline'],
    ['line-through', 'studio.shell/text-style-strike'],
    ['overline', 'studio.shell/text-style-overline'],
  ],
  weight: [
    ['regular', 'studio.shell/text-style-regular'],
    ['medium', 'studio.shell/text-style-medium'],
    ['bold', 'studio.shell/text-style-bold'],
  ],
  style: [
    ['normal', 'studio.shell/text-style-normal'],
    ['italic', 'studio.shell/text-style-italic'],
  ],
} as const satisfies {
  [K in Choice]: readonly (readonly [NonNullable<StudioTextStyle[K]>, string])[];
};

/** Edits just one text role, leaving the block's content and dynamic bindings untouched. */
export function renderTextStyle({
  node,
  page,
  parts,
  part,
  disabled,
  message,
  onPart,
  onChange,
}: TextStyleControl): TemplateResult | typeof nothing {
  if (!parts[0]) return nothing;
  const active = parts.includes(part) ? part : parts[0];
  const current = (node ? node.typography : page)?.[active] ?? {};
  const inherited = node ? page?.[active] : undefined;
  const theme = message('studio.shell/text-style-theme');

  function update(field: keyof StudioTextStyle, value: string): void {
    if (disabled || (current[field] ?? '') === value) return;
    const style = { ...current };
    if (value === '') Reflect.deleteProperty(style, field);
    else if (field === 'color') style.color = value;
    else {
      if (!choices[field].some(([option]) => option === value)) return;
      Object.assign(style, { [field]: value });
    }
    onChange(style);
  }

  function select(field: Choice, label: string): TemplateResult {
    const source = choices[field].find(([value]) => value === inherited?.[field]);
    const fallback = source
      ? message('studio.shell/style-page') + ' · ' + message(source[1])
      : theme;
    return html`<label>
      <span>${message(label)}</span>
      <select
        data-style=${field}
        ?disabled=${disabled}
        @change=${(event: Event): void => {
          const input = event.currentTarget;
          if (input instanceof HTMLSelectElement) update(field, input.value);
        }}
      >
        <option value="" .selected=${current[field] === undefined}>${fallback}</option>
        ${choices[field].map(
          ([option, key]) =>
            html`<option value=${option} .selected=${current[field] === option}>
              ${message(key)}
            </option>`,
        )}
      </select>
    </label>`;
  }

  // Accept shorthand when typing, but only send canonical RGB values to the session.
  function commitColor(event: Event): void {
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
    if (color !== (current.color ?? '').toLowerCase()) update('color', color);
  }

  return html`<section class="text-style" aria-labelledby="text-style-heading">
    <div class="text-style-header">
      <h3 id="text-style-heading" tabindex="-1">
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
    <div class="text-color">
      <label for="color-picker">${message('studio.shell/text-style-color')}</label>
      <div class="text-color-value">
        <input
          id="color-picker"
          type="color"
          ?disabled=${disabled}
          ?data-theme=${!current.color && !inherited?.color}
          .value=${current.color ?? inherited?.color ?? '#3754ba'}
          @change=${commitColor}
        />
        ${keyed(
          JSON.stringify([node?.id, active]),
          html`<input
            class="text-hex"
            type="text"
            pattern="#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})"
            dir="ltr"
            spellcheck="false"
            autocomplete="off"
            aria-label=${message('studio.shell/text-style-hex')}
            aria-describedby="color-help"
            placeholder=${inherited?.color ?? theme}
            .value=${current.color ?? ''}
            ?disabled=${disabled}
            @change=${commitColor}
            @input=${(event: Event): void => {
              const input = event.currentTarget;
              if (input instanceof HTMLInputElement) input.removeAttribute('data-checked');
            }}
            @keydown=${(event: KeyboardEvent): void => {
              const input = event.currentTarget;
              if (!(input instanceof HTMLInputElement) || event.isComposing) return;
              if (event.key === 'Enter') {
                event.preventDefault();
                commitColor(event);
              } else if (event.key === 'Escape') {
                input.value = current.color ?? '';
                input.removeAttribute('data-checked');
              }
            }}
          />`,
        )}
        <button
          type="button"
          aria-label=${message('studio.shell/text-style-clear')}
          title=${message('studio.shell/text-style-clear')}
          ?disabled=${disabled || !current.color}
          @click=${() => update('color', '')}
        >
          ×
        </button>
      </div>
      <small id="color-help" role="alert">${message('studio.shell/text-style-invalid')}</small>
    </div>
    ${select('decoration', 'studio.shell/text-style-decoration')}
    ${select('weight', 'studio.shell/text-style-weight')}
    ${select('style', 'studio.shell/text-style-style')}
  </section>`;
}
