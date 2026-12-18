import { parseStudioSiteStyle } from '@kumwe/studio-core';
import type { StudioSiteStyle, StudioSiteSurface, StudioSiteModule } from '@kumwe/studio-protocol';
import { css, html, nothing, type CSSResult, type TemplateResult } from 'lit';
import { renderColor } from './text-style.js';
import type { StudioMessageKey } from './messages.js';
import { renderMotionControls } from './motion-controls.js';

interface Controls {
  region?: 'header' | 'footer' | undefined;
  section:
    | 'layout'
    | 'headerStyle'
    | 'footerStyle'
    | 'modules'
    | 'menus'
    | 'global'
    | 'button'
    | 'card'
    | 'form'
    | 'navigation'
    | 'motion';
  site: StudioSiteStyle;
  message: (key: StudioMessageKey) => string;
  onChange: (next: StudioSiteStyle) => void;
}

// Remove empty overrides, including the surface itself when its last value is cleared.
function patch<T extends object, K extends keyof T>(source: T, key: K, value: T[K] | undefined): T {
  const next = { ...source };
  if (value === undefined) Reflect.deleteProperty(next, key);
  else next[key] = value;
  return next;
}

const positions = [
  ['header', 'studio.shell/site-control-top'],
  ['footer', 'studio.shell/site-control-bottom'],
  ['both', 'studio.shell/site-control-both'],
] as const;

/** Validate edited text with the same portable policy as imports and public rendering. */
function valid(input: HTMLInputElement, candidate: StudioSiteStyle, error: string): boolean {
  const alert = input.parentElement?.querySelector('[role=alert]');
  if (alert) alert.textContent = '';
  try {
    parseStudioSiteStyle(candidate);
    return true;
  } catch {
    if (alert) alert.textContent = error;
    input.focus();
    return false;
  }
}

/** Empty values restore the cascade. Keep input bounds identical across every site panel. */
export function siteNumber(
  name: string,
  label: string,
  current: number | undefined,
  min: number,
  max: number,
  write: (value: number | undefined) => void,
  placeholder: number | string,
): TemplateResult {
  return html` <label class="site-field">
    ${label}
    <input
      type="number"
      name=${name}
      min=${min}
      max=${max}
      step=${name === 'letterSpacing' || name === 'lineHeight' ? 'any' : '1'}
      placeholder=${placeholder}
      .value=${String(current ?? '')}
      @change=${(event: Event) => {
        const field = event.currentTarget;
        if (!(field instanceof HTMLInputElement)) return;
        if (!field.reportValidity()) {
          field.value = String(current ?? '');
          return;
        }
        const value = field.value === '' ? undefined : field.valueAsNumber;
        if (value !== current) write(value);
      }}
    />
  </label>`;
}

export function renderSiteControls(options: Controls): TemplateResult {
  const { section, site, message: t, onChange } = options;
  const auto = t('studio.shell/site-control-auto');
  const reset = t('studio.shell/text-style-reset');

  function select<V extends string>(
    name: string,
    title: StudioMessageKey,
    current: V | undefined,
    choices: readonly (readonly [V, StudioMessageKey])[],
    write: (value: V | undefined) => void,
  ): TemplateResult {
    return html`<label class="site-field">
      ${t(title)}
      <select
        name=${name}
        @change=${(event: Event) => {
          const field = event.currentTarget;
          if (!(field instanceof HTMLSelectElement)) return;
          const value = choices.find(([key]) => key === field.value)?.[0];
          if (value !== current) write(value);
        }}
      >
        ${name !== 'menuPosition' && name !== 'mobileMenu' ? html`<option value="" .selected=${!current}>${auto}</option>` : nothing}
        ${choices.map(([key, label]) => html`<option value=${key} .selected=${current === key}>${t(label)}</option>`)}
      </select>
    </label>`;
  }

  function color(
    name: string,
    key: StudioMessageKey,
    current: string | undefined,
    write: (value: string | undefined) => void,
  ): TemplateResult {
    const label = t(key);
    return renderColor({
      id: 'site-' + name,
      label,
      message: (key) => t(key as StudioMessageKey),
      value: current,
      fallback: auto,
      clear: reset + ' · ' + label,
      change: (value) => write(value === '' ? undefined : value),
    });
  }

  function controls(): TemplateResult {
    const label = (field: 'header' | 'footer', title: StudioMessageKey) =>
      html`<details ?open=${!!site[field] || !site[`${field}Blocks`]?.length}>
        <summary>${t(title)}</summary>
        <input
          aria-label=${t(title)}
          maxlength="500"
          name=${field}
          .value=${site[field] ?? ''}
          @change=${(event: Event) => {
            const input = event.currentTarget;
            if (!(input instanceof HTMLInputElement)) return;
            const value = input.value.trim() || undefined;
            const next = patch(site, field, value);
            if (!valid(input, next, t('studio.shell/site-control-invalid'))) {
              input.value = site[field] ?? '';
              return;
            }
            input.value = value ?? '';
            if (value !== site[field]) onChange(next);
          }}
        />
        <small role="alert"></small>
      </details>`;
    if (section === 'modules') return listControls(options);
    if (section === 'layout')
      return siteNumber(
        'contentWidth',
        t('studio.shell/site-control-width'),
        site.contentWidth,
        320,
        2560,
        (value) => onChange(patch(site, 'contentWidth', value)),
        auto,
      );
    if (section === 'menus') {
      return html`${
        site.menu?.length
          ? html`
              ${select(
                'menuPosition',
                'studio.shell/site-control-menu',
                site.menuPosition ?? 'header',
                positions,
                (value) => onChange(patch(site, 'menuPosition', value)),
              )}
              ${select(
                'mobileMenu',
                'studio.shell/site-control-mobile',
                site.mobileMenu ?? 'collapse',
                [
                  ['collapse', 'studio.shell/site-control-collapse'],
                  ['wrap', 'studio.shell/site-control-wrap'],
                ],
                (value) => onChange(patch(site, 'mobileMenu', value)),
              )}
            `
          : html`<p class="hint">${t('studio.shell/site-control-no-menu')}</p>`
      }${listControls(options)}`;
    }
    if (section === 'motion')
      return html` <p class="hint">${t('studio.shell/site-control-motion')}</p>
        ${renderMotionControls({
          kind: 'slide',
          motion: site.motion,
          message: t,
          disabled: false,
          replay: undefined,
          change: (motion) => onChange({ ...site, motion }),
        })}
        <button
          class="site-motion-reset"
          type="button"
          ?disabled=${!site.motion}
          @click=${() => onChange(patch(site, 'motion', undefined))}
        >
          ${reset}
        </button>`;

    if (section === 'global')
      return html`<h3>${t('studio.shell/site-control-colors')}</h3>
        ${color('background', 'studio.shell/site-control-background', site.background, (value) =>
          onChange(patch(site, 'background', value)),
        )}
        ${color('link', 'studio.shell/site-control-links', site.link, (value) =>
          onChange(patch(site, 'link', value)),
        )}
        <h3>${t('studio.shell/site-control-spacing-title')}</h3>
        ${siteNumber(
          'spacing',
          t('studio.shell/site-control-spacing'),
          site.spacing,
          0,
          128,
          (value) => onChange(patch(site, 'spacing', value)),
          auto,
        )}
        <p class="hint">${t('studio.shell/site-control-gap-help')}</p>`;

    const surface = site[section] ?? {};
    const edit =
      <K extends keyof StudioSiteSurface>(key: K) =>
      (value: StudioSiteSurface[K]) => {
        const next = patch(surface, key, value);
        onChange(patch(site, section, Object.keys(next).length ? next : undefined));
      };
    return html`<div class="text-style-header">
        <h3>${t('studio.shell/site-control-chrome')}</h3>
        <button
          type="button"
          ?disabled=${!site[section]}
          @click=${() => onChange(patch(site, section, undefined))}
        >
          ${reset}
        </button>
      </div>
      ${color('color', 'studio.shell/text-style-color', surface.color, edit('color'))}
      ${color('background', 'studio.shell/site-control-background', surface.background, edit('background'))}
      ${siteNumber('padding', t('studio.shell/site-control-padding'), surface.padding, 0, 128, edit('padding'), auto)}
      ${siteNumber('radius', t('studio.shell/site-control-corners'), surface.radius, 0, 100, edit('radius'), auto)}
      <details>
        <summary>${t('studio.shell/site-control-edges')}</summary>
        ${siteNumber('borderWidth', t('studio.shell/site-control-thickness'), surface.borderWidth, 0, 12, edit('borderWidth'), auto)}
        ${surface.borderWidth === 0 ? nothing : color('borderColor', 'studio.shell/site-control-border', surface.borderColor, edit('borderColor'))}
        ${
          surface.borderWidth === 0
            ? nothing
            : select(
                'borderStyle',
                'studio.shell/site-control-border-style',
                surface.borderStyle,
                [
                  ['solid', 'studio.shell/site-control-solid'],
                  ['dashed', 'studio.shell/site-control-dashed'],
                  ['dotted', 'studio.shell/site-control-dotted'],
                ],
                edit('borderStyle'),
              )
        }
        ${select(
          'shadow',
          'studio.shell/site-control-shadow',
          surface.shadow,
          [
            ['none', 'studio.shell/text-style-none'],
            ['soft', 'studio.shell/site-control-soft'],
            ['strong', 'studio.shell/site-control-strong'],
          ],
          edit('shadow'),
        )}
      </details>
      <details>
        <summary>${t('studio.shell/site-control-advanced')}</summary>
        ${select(
          'align',
          'studio.shell/site-control-align',
          surface.align,
          [
            ['start', 'studio.shell/site-control-start'],
            ['center', 'studio.shell/site-control-center'],
            ['end', 'studio.shell/site-control-end'],
          ],
          edit('align'),
        )}
        ${select(
          'transform',
          'studio.shell/site-control-case',
          surface.transform,
          [
            ['none', 'studio.shell/text-style-none'],
            ['uppercase', 'studio.shell/site-control-upper'],
            ['lowercase', 'studio.shell/site-control-lower'],
            ['capitalize', 'studio.shell/site-control-capitalize'],
          ],
          edit('transform'),
        )}
        ${siteNumber('letterSpacing', t('studio.shell/site-control-tracking'), surface.letterSpacing, -5, 30, edit('letterSpacing'), auto)}
      </details>
      ${
        section === 'headerStyle'
          ? label('header', 'studio.shell/site-control-header')
          : section === 'footerStyle'
            ? label('footer', 'studio.shell/site-control-footer')
            : nothing
      }`;
  }
  return html`<div class="site-fields">${controls()}</div>`;
}

const kinds = {
  text: 'studio.shell/site-control-text',
  heading: 'studio.shell/site-control-heading',
  link: 'studio.shell/site-control-link',
  button: 'studio.shell/site-control-button',
  divider: 'studio.shell/site-control-divider',
} as const satisfies Record<StudioSiteModule['kind'], StudioMessageKey>;

/** Menu links and shared modules have identical structural editing and focus behavior. */
function listControls({ section, site, region, message: t, onChange }: Controls): TemplateResult {
  type Item = StudioSiteModule | NonNullable<StudioSiteStyle['menu']>[number];
  const modules = section === 'modules';
  const collection = modules ? 'modules' : 'menu';
  const items: Item[] = site[collection] ?? [];
  const plain = t('studio.shell/site-control-invalid');
  const addresses = t('studio.shell/site-control-addresses');
  const apply = (next: Item[]) => {
    const profile =
      !modules && !items.length && !site.menuPosition && region === 'footer'
        ? { ...site, menuPosition: region }
        : site;
    onChange(next.length ? { ...profile, [collection]: next } : patch(site, collection, undefined));
  };
  const fields = (index: number) => {
    const current = items[index];
    const mod = current && 'kind' in current ? current : undefined;
    function field(key: 'label' | 'url', title: StudioMessageKey): TemplateResult {
      return html`<label
        >${t(title)}
        <input
          ?required=${!modules || !!current}
          name=${key}
          dir=${key === 'url' ? 'ltr' : 'auto'}
          .value=${current?.[key] ?? ''}
          @change=${(event: Event) => {
            const input = event.currentTarget;
            if (!current || !(input instanceof HTMLInputElement)) return;
            const value = input.value.trim();
            const next = items.with(index, { ...current, [key]: value });
            if (!valid(input, { [collection]: next }, key === 'label' ? plain : addresses)) {
              input.value = current[key] ?? '';
              return;
            }
            input.value = value;
            if (value !== current[key]) apply(next);
          }}
        />
        <small role="alert"></small>
      </label>`;
    }
    return html`
      ${
        modules && !mod
          ? html`<label class="site-field"
              >${t('studio.shell/site-control-kind')}
              <select name="kind">
                ${Object.entries(kinds).map(([kind, title]) => html`<option value=${kind}>${t(title)}</option>`)}
              </select>
            </label>`
          : nothing
      }
      ${
        modules
          ? html`<label class="site-field"
              >${t('studio.shell/site-control-position')}
              <select
                name="position"
                @change=${(event: Event) => {
                  if (!mod || !(event.currentTarget instanceof HTMLSelectElement)) return;
                  const name = event.currentTarget.value;
                  const position = positions.find(([id]) => id === name)?.[0];
                  if (position && position !== mod.position)
                    apply(items.with(index, { ...mod, position }));
                }}
              >
                ${positions.map(([id, title]) => html`<option value=${id} .selected=${(mod?.position ?? region ?? 'header') === id}>${t(title)}</option>`)}
              </select>
            </label>`
          : nothing
      }
      ${mod?.kind === 'divider' ? nothing : field('label', modules ? 'studio.shell/site-control-text' : 'studio.shell/site-control-label')}
      ${mod && !mod.url ? nothing : field('url', 'studio.shell/site-control-url')}
    `;
  };
  function move(event: Event, index: number, to?: number): void {
    const item = items[index];
    if (!item || !(event.currentTarget instanceof Element)) return;
    const group = event.currentTarget.closest('.site-fields');
    const next = items.toSpliced(index, 1);
    if (to !== undefined) next.splice(to, 0, item);
    apply(next);
    // Keep keyboard focus with the moved item or the nearest surviving neighbour.
    queueMicrotask(() => {
      if (!group) return;
      const rows = group.querySelectorAll('details');
      const target = rows[to ?? Math.min(index, next.length - 1)];
      for (const row of rows) row.open = row === target;
      (
        target?.querySelector('summary') ?? group.querySelector<HTMLElement>('select,input')
      )?.focus();
    });
  }
  function add(event: Event): void {
    event.preventDefault();
    const form = event.currentTarget;
    if (!(form instanceof HTMLFormElement) || items.length >= 32) return;
    const text = form.querySelector<HTMLInputElement>('[name=label]');
    const address = form.querySelector<HTMLInputElement>('[name=url]');
    if (!text || !address) return;
    const label = text.value.trim();
    const url = address.value.trim();
    const chosen = form.querySelector<HTMLSelectElement>('[name=kind]');
    const kind = chosen?.value ?? 'link';
    if (!Object.hasOwn(kinds, kind)) return;
    const position = form.querySelector<HTMLSelectElement>('[name=position]')?.value;
    if (modules && !positions.some(([id]) => id === position)) return;
    const linked = kind === 'link' || kind === 'button';
    if (kind !== 'divider' && !valid(text, { menu: [{ label, url: '/' }] }, plain)) return;
    if (linked && !valid(address, { menu: [{ label, url }] }, addresses)) return;
    const module = {
      kind,
      position,
      ...(kind === 'divider' ? {} : { label }),
      ...(linked ? { url } : {}),
    };
    const next = modules ? parseStudioSiteStyle({ modules: [module] }).modules : [{ label, url }];
    if (next) apply([...items, ...next]);
    if (kind !== 'divider') text.value = '';
    if (linked) address.value = '';
    (chosen ?? text).focus();
  }
  return html`${modules ? html`<p class="hint">${t('studio.shell/site-control-module-help')}</p>` : nothing}
  ${items.map(
    (item, index) =>
      html`<details name="site-item">
        <summary>
          ${
            'kind' in item
              ? html`${item.label ?? t(kinds[item.kind])}
                  <span
                    >${item.label ? t(kinds[item.kind]) + ' · ' : ''}
                    ${t(positions.find(([id]) => id === item.position)?.[1] ?? positions[0][1])}</span
                  >`
              : item.label
          }
        </summary>
        ${fields(index)}
        <div class="site-menu-actions">
          <button
            type="button"
            ?disabled=${!index}
            @click=${(e: Event) => move(e, index, index - 1)}
          >
            ${t('studio.shell/move-up')}
          </button>
          <button
            type="button"
            ?disabled=${index === items.length - 1}
            @click=${(e: Event) => move(e, index, index + 1)}
          >
            ${t('studio.shell/move-down')}
          </button>
          <button type="button" @click=${(e: Event) => move(e, index)}>
            ${t('studio.shell/delete')}
          </button>
        </div>
      </details>`,
  )}
  ${
    items.length === 32
      ? html`<p class="hint">${t('studio.shell/site-control-limit')}</p>`
      : html` <form @submit=${add}>
          ${fields(items.length)}
          <p class="hint">${addresses}</p>
          <button type="submit">
            +
            ${t(modules ? 'studio.shell/site-control-add-module' : 'studio.shell/site-control-add')}
          </button>
        </form>`
  }`;
}

export const siteControlStyles: CSSResult = css`
  .site-fields,
  .type-fields,
  .site-fields :is(label, form) {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.375rem;
    font-size: 0.8125rem;
  }
  .site-fields :is(.site-field, .scalar-control),
  .type-fields > label {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.48fr);
    align-items: center;
    gap: 0.5rem;
  }
  .site-fields h3,
  .type-fields h3,
  .motion-controls h3 {
    text-transform: uppercase;
    font-size: 0.75rem;
    font-weight: 550;
    margin: 0.375rem 0;
  }
  .site-fields > h3:not(:first-child),
  .motion-controls h3:not(:first-child) {
    margin-block-start: 1.5rem;
  }
  .site-motion-reset,
  .type-fields .reset-role {
    justify-self: end;
  }
  .site-panel :is(.site-motion-reset, .text-style-header button, .reset-role) {
    padding: 0.25rem;
    border-color: transparent;
    background: transparent;
    color: var(--studio-primary);
  }
  .site-fields :is(input, select) {
    width: 100%;
    box-sizing: border-box;
    min-block-size: 2.25rem;
  }
  /* Let the value and the swatch stand out. Reveal the editable area on hover or focus. */
  .site-panel :is(input, select) {
    border-radius: 0;
    min-inline-size: 0;
  }
  .site-panel :is(input[type='number'], select, .text-hex) {
    padding: 0.25rem;
    text-align: end;
    min-block-size: 1.875rem;
  }
  .site-panel :is(input[type='number'], select, .text-hex):not(:hover, :focus, :invalid) {
    background: transparent;
    border-color: transparent;
    color: var(--studio-muted);
  }
  .site-panel input::placeholder {
    color: var(--studio-muted);
  }
  .site-panel .text-color-value {
    justify-self: end;
    width: min(100%, 9rem);
  }
  .site-panel input[type='color'] {
    border-radius: 50%;
    inline-size: 1.625rem;
    block-size: 1.625rem;
    min-block-size: 0;
    place-self: center end;
    padding: 0;
    overflow: hidden;
  }
  .site-panel input[type='color']::-webkit-color-swatch-wrapper {
    padding: 0;
  }
  .site-panel input[type='color']::-webkit-color-swatch {
    border: 0;
  }
  .site-panel input[data-theme] {
    background: linear-gradient(-45deg, white 47%, var(--studio-border) 47% 53%, white 53%);
  }
  .site-fields small[role='alert'] {
    color: #922535;
  }
  .site-fields :is(.hint, .motion-controls, .scalar-control) {
    margin: 0;
  }
  .site-panel details {
    border-block-start: 1px solid var(--studio-border);
    min-inline-size: 0;
  }
  .site-panel summary {
    padding-block: 0.5rem;
    font-weight: 500;
    display: flow-root list-item;
  }
  .site-panel details[open] > summary,
  .site-panel summary:hover {
    color: var(--studio-primary);
  }
  .site-fields summary span {
    display: block;
    color: var(--studio-muted);
    font-size: 0.75rem;
    font-weight: 400;
  }
  .site-fields form:has([value='divider']:checked) label:has([name='label']),
  .site-fields
    form:has([name='kind']):not(:has(:is([value='link'], [value='button']):checked))
    :is(label:has([name='url']), .hint),
  .site-fields small:empty {
    display: none;
  }
  .site-fields details > :is(label, .text-color),
  .site-menu-actions {
    margin-block-end: 0.375rem;
  }
  .site-menu-actions {
    display: flex;
    gap: 0.375rem;
    flex-wrap: wrap;
  }
  .site-fields form {
    gap: 0.625rem;
    border-block-start: 1px solid var(--studio-border);
    padding-block-start: 0.875rem;
  }
  .site-fields form button {
    background: var(--studio-primary);
    color: white;
    text-align: center;
  }
`;
