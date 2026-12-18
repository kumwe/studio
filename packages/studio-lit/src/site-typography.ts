import type {
  StudioFont,
  StudioSiteRole,
  StudioSiteStyle,
  StudioSiteTextPart,
  StudioSiteTextStyle,
  StudioStyleRole,
} from '@kumwe/studio-protocol';
import { html, type TemplateResult } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { fontName, optionLabels, renderColor, roleNames, roles } from './text-style.js';

const levels: readonly StudioSiteTextPart[] = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'body'];
type NumericField = Exclude<
  keyof StudioSiteTextStyle,
  StudioStyleRole | 'ruleColor' | 'weight' | 'style'
>;

interface SiteTypographyControl {
  site: StudioSiteStyle;
  level: StudioSiteTextPart;
  baseFont?: StudioFont | undefined;
  baseColor?: string | undefined;
  message: (key: string) => string;
  onLevel: (level: StudioSiteTextPart) => void;
  onChange: (next: StudioSiteStyle) => void;
}

// Remove empty branches so resetting the last override restores the original site profile.
function revise<T extends object>(current: T, key: keyof T, value: unknown): T {
  const next = { ...current };
  if (value === '' || (typeof value === 'object' && value !== null && !Object.keys(value).length)) {
    Reflect.deleteProperty(next, key);
  } else Object.assign(next, { [key]: value });
  return next;
}

/** Edits one semantic level across the site, independently of page and Entry state. */
export function renderSiteTypography({
  site,
  level,
  baseFont,
  baseColor,
  message,
  onLevel,
  onChange,
}: SiteTypographyControl): TemplateResult {
  const type = site.typography?.[level] ?? {};
  const base = message('studio.shell/type-base');
  const body = level !== 'body' ? site.typography?.body?.default : undefined;
  const inheritedFont = body?.font ?? baseFont;
  const inheritedColor = body?.color ?? baseColor;
  const set = (next: StudioSiteTextStyle): void => {
    const typography = revise(site.typography ?? {}, level, next);
    onChange(revise(site, 'typography', typography));
  };

  function number(
    key: NumericField,
    label: string,
    min: number,
    max: number,
    fallback?: number,
  ): TemplateResult {
    const current = String(type[key] ?? '');
    return html`<label>
      <span>${message(label)}</span>
      <input
        type="number"
        name=${key}
        min=${min}
        max=${max}
        step=${key === 'lineHeight' || key === 'letterSpacing' ? 'any' : '1'}
        placeholder=${String(fallback ?? base)}
        .value=${current}
        @change=${(event: Event): void => {
          const input = event.currentTarget;
          if (!(input instanceof HTMLInputElement)) return;
          if (!input.reportValidity()) {
            input.value = current;
            return;
          }
          if (current !== input.value)
            set(revise(type, key, input.value === '' ? '' : input.valueAsNumber));
        }}
      />
    </label>`;
  }

  function select(
    key: 'font' | 'decoration' | 'weight' | 'style',
    label: string,
    role?: StudioStyleRole,
  ): TemplateResult {
    const choices = optionLabels(key, message);
    const current = key === 'font' || key === 'decoration' ? role && type[role]?.[key] : type[key];
    const inherited =
      role && role !== 'default' && (key === 'font' || key === 'decoration')
        ? choices.find(([id]) => id === type.default?.[key])?.[1]
        : undefined;
    const fallback =
      key === 'font' && inheritedFont
        ? fontName(inheritedFont, message)
        : key === 'decoration' && baseFont
          ? message('studio.shell/text-style-none')
          : undefined;
    return html`<label>
      <span>${message(label)}</span>
      <select
        name=${key}
        data-face=${key === 'font' ? (current ?? '') : ''}
        @change=${(event: Event): void => {
          const input = event.currentTarget;
          if (!(input instanceof HTMLSelectElement)) return;
          if (input.value !== '' && !choices.some(([value]) => value === input.value)) return;
          if (role && (key === 'font' || key === 'decoration'))
            set(revise(type, role, revise(type[role] ?? {}, key, input.value)));
          else if (key === 'weight' || key === 'style') set(revise(type, key, input.value));
        }}
      >
        <option value="" .selected=${current === undefined}>
          ${inherited ? message(roles.default) + ' · ' + inherited : fallback ? base + ' · ' + fallback : base}
        </option>
        ${choices.map(([id, name]) => html`<option value=${id} .selected=${id === current}>${name}</option>`)}
      </select>
    </label>`;
  }

  function roleSettings(role: StudioStyleRole): TemplateResult {
    const current = type[role] ?? {};
    const from = role === 'default' ? undefined : type.default;
    const face = current.font ?? from?.font ?? inheritedFont;
    const name = message(roles[role]);
    const update = (key: keyof StudioSiteRole, value: string): void =>
      set(revise(type, role, revise(current, key, value)));
    return html`<details name="type-role" data-role=${role} ?open=${role === 'default'}>
      <summary>
        ${name}
        <span data-face=${face ?? ''}>${face ? fontName(face, message) : base}</span>
      </summary>
      <div class="type-fields">
        ${select('font', 'studio.shell/text-style-font', role)}
        <details class="type-library">
          <summary>${message('studio.shell/type-browse')}</summary>
          <input
            type="search"
            placeholder=${message('studio.shell/type-search')}
            aria-label=${message('studio.shell/type-search')}
            @input=${(event: Event): void => {
              const input = event.currentTarget;
              if (!(input instanceof HTMLInputElement)) return;
              const query = input.value.trim().toLowerCase();
              input.parentElement?.querySelectorAll('button').forEach((button) => {
                button.hidden = !button.textContent.toLowerCase().includes(query);
              });
            }}
          />
          <div>
            ${optionLabels('font', message).map(
              ([id, name]) =>
                html`<button
                  type="button"
                  data-face=${id}
                  aria-pressed=${String(id === current.font)}
                  @click=${(event: Event): void => {
                    if (!(event.currentTarget instanceof HTMLButtonElement)) return;
                    const picker = event.currentTarget.closest('details');
                    if (picker) {
                      picker.open = false;
                      picker.querySelector('summary')?.focus();
                    }
                    if (current.font !== id) update('font', id);
                  }}
                >
                  ${name}
                </button>`,
            )}
            <p role="status">${message('studio.shell/type-empty')}</p>
          </div>
          <p class="hint">${message('studio.shell/type-faces')}</p>
        </details>
        ${renderColor({
          id: 'type-' + role,
          label: message('studio.shell/text-style-color'),
          message,
          value: current.color,
          inherited: from?.color ?? inheritedColor,
          fallback: base,
          change: (value) => update('color', value),
        })}
        ${select('decoration', 'studio.shell/text-style-decoration', role)}
        ${
          Object.keys(current).length
            ? html`<button
                type="button"
                class="reset-role"
                @click=${(event: Event) => {
                  if (event.currentTarget instanceof HTMLElement)
                    event.currentTarget.closest('details')?.querySelector('summary')?.focus();
                  set(revise(type, role, ''));
                }}
              >
                ${message('studio.shell/text-style-reset')} · ${name}
              </button>`
            : ''
        }
      </div>
    </details>`;
  }

  return html`<div class="text-style site-typography">
    <div class="text-style-header">
      <label>
        ${message('studio.shell/type-level')}
        <select
          name="level"
          @change=${(event: Event): void => {
            const input = event.currentTarget;
            if (!(input instanceof HTMLSelectElement)) return;
            const next = levels.find((id) => id === input.value);
            if (next && next !== level) onLevel(next);
          }}
        >
          ${levels.map((id) => html`<option value=${id} .selected=${level === id}>${id === 'body' ? message('studio.shell/text-style-body') : id.toUpperCase()}</option>`)}
        </select>
      </label>
      <button type="button" ?disabled=${!Object.keys(type).length} @click=${() => set({})}>
        ${message('studio.shell/text-style-reset')}
      </button>
    </div>
    <p class="hint">${message('studio.shell/type-roles')}</p>
    ${keyed(
      level,
      html`
        <div class="type-roles">${roleNames.map(roleSettings)}</div>
        <div class="type-fields">
          <h3>${message('studio.shell/type-appearance')}</h3>
          ${number('size', 'studio.shell/type-size', 8, 256)}
          ${select('weight', 'studio.shell/text-style-weight')}
          ${select('style', 'studio.shell/text-style-style')}
        </div>
        <details>
          <summary>${message('studio.shell/type-spacing')}</summary>
          <div class="type-fields">
            ${number('tabletSize', 'studio.shell/type-tablet', 8, 256, type.size)}
            ${number('mobileSize', 'studio.shell/type-mobile', 8, 256, type.size)}
            ${number('lineHeight', 'studio.shell/type-height', 0.8, 4)}
            ${number('letterSpacing', 'studio.shell/type-letter', -5, 30)}
          </div>
        </details>
        <details>
          <summary>${message('studio.shell/type-rule')}</summary>
          <div class="type-fields">
            <p class="hint">${message('studio.shell/type-rule-help')}</p>
            ${renderColor({
              id: 'type-rule',
              label: message('studio.shell/type-rule-color'),
              message,
              value: type.ruleColor,
              fallback: message('studio.shell/text-style-color'),
              change: (value) => set(revise(type, 'ruleColor', value)),
            })}
            ${number('ruleWidth', 'studio.shell/type-width', 1, 16, 2)}
            ${number('ruleGap', 'studio.shell/type-gap', 0, 100, 12)}
            ${number('ruleLength', 'studio.shell/type-length', 1, 100, 100)}
          </div>
        </details>
      `,
    )}
  </div>`;
}
