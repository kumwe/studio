import { html, nothing, type TemplateResult } from 'lit';
import type { StudioMotion, StudioParallax, StudioScrollStop } from '@kumwe/studio-protocol';
import { resolveStudioParallax } from '@kumwe/studio-renderer-web';
import type { StudioMessageKey } from './messages.js';

const tracks = [
  ['x', 'studio.shell/parallax-x', -4096, 4096, -120, 0],
  ['y', 'studio.shell/parallax-y', -4096, 4096, 60, -60],
  ['scale', 'studio.shell/parallax-scale', 0, 1000, 50, 100],
  ['rotate', 'studio.shell/parallax-rotate', -3600, 3600, -45, 0],
  ['opacity', 'studio.shell/parallax-opacity', 0, 100, 0, 100],
  ['blur', 'studio.shell/parallax-blur', 0, 100, 12, 0],
] as const;
const origins = [
  ['top left', 'studio.shell/parallax-top-left'],
  ['top center', 'studio.shell/parallax-top-center'],
  ['top right', 'studio.shell/parallax-top-right'],
  ['center left', 'studio.shell/parallax-center-left'],
  ['center center', 'studio.shell/parallax-center-center'],
  ['center right', 'studio.shell/parallax-center-right'],
  ['bottom left', 'studio.shell/parallax-bottom-left'],
  ['bottom center', 'studio.shell/parallax-bottom-center'],
  ['bottom right', 'studio.shell/parallax-bottom-right'],
] as const;

/** Prefer the widest interior interval, then use any room at either edge. */
function insertStop(stops: StudioScrollStop[]): StudioScrollStop[] {
  const first = stops[0];
  const last = stops.at(-1);
  if (!first || !last) return stops;
  let gap = 1;
  let previous = first;
  let add: StudioScrollStop | undefined;
  for (const stop of stops) {
    const width = stop.position - previous.position;
    if (width > gap) {
      gap = width;
      add = { ...stop, position: previous.position + Math.round(gap / 2) };
    }
    previous = stop;
  }
  const edge = first.position > 0 ? { ...first, position: 0 } : { ...last, position: 100 };
  return [...stops, add ?? edge].sort((a, b) => a.position - b.position);
}

export function renderParallaxControls(options: {
  motion: StudioMotion | undefined;
  defaults?: StudioMotion | undefined;
  disabled: boolean;
  message: (key: StudioMessageKey) => string;
  change: (value: StudioMotion) => void;
}): TemplateResult {
  const { motion = {}, message: t, disabled, change } = options;
  const settings = resolveStudioParallax({ ...options.defaults, ...motion });
  const update = (patch: Partial<StudioParallax>): void => {
    if (!disabled) change({ ...motion, parallax: { ...settings, ...patch } });
  };
  const numberField = (
    label: string,
    name: string,
    current: number,
    min: number,
    max: number,
    commit: (value: number) => void,
    slider = true,
  ): TemplateResult => {
    const read = (event: Event): void => {
      const input = event.currentTarget;
      if (disabled || !(input instanceof HTMLInputElement)) return;
      if (!input.validity.valid) {
        if (event.type === 'change') input.value = String(current);
        return;
      }
      if (input.valueAsNumber !== current) commit(input.valueAsNumber);
    };
    return html`<div class="scroll-number">
      <label for=${name}>${label}</label>
      ${slider ? html`<input type="range" aria-label=${label} min=${min} max=${max} .value=${String(current)} ?disabled=${disabled || min === max} @input=${read} />` : nothing}
      <input
        id=${name}
        name=${name}
        type="number"
        min=${min}
        max=${max}
        required
        .value=${String(current)}
        ?disabled=${disabled || min === max}
        @input=${read}
        @change=${read}
      />
    </div>`;
  };
  const offsets = (key: 'start' | 'end'): TemplateResult =>
    html` <fieldset class="scroll-offsets">
      <legend>
        ${t(key === 'start' ? 'studio.shell/parallax-start' : 'studio.shell/parallax-end')}
      </legend>
      ${(['px', 'vh', 'percent'] as const).map((unit) => {
        const max = unit === 'px' ? 4096 : 200;
        return numberField(
          unit === 'percent' ? '%' : unit,
          `parallax-${key}-${unit}`,
          settings[key]?.[unit] ?? 0,
          -max,
          max,
          (value) => update({ [key]: { ...settings[key], [unit]: value } }),
          false,
        );
      })}
    </fieldset>`;
  const active = tracks.filter(([key]) => settings[key] !== undefined).length;
  return html`<details class="parallax-editor">
    <summary>${t('studio.shell/parallax-edit')}</summary>
    ${tracks.map(([key, title, min, max, first, last]) => {
      const stops = settings[key];
      const toggle = (): void => {
        if (disabled) return;
        const parallax = { ...settings };
        if (stops) {
          if (active === 1) return;
          Reflect.deleteProperty(parallax, key);
        } else {
          parallax[key] = [
            { position: 0, value: first },
            { position: 100, value: last },
          ];
        }
        change({ ...motion, parallax });
      };
      return html`<fieldset class="scroll-track" data-track=${key}>
        <legend>
          <label>
            <input
              type="checkbox"
              .checked=${!!stops}
              ?disabled=${disabled || (!!stops && active === 1)}
              @change=${toggle}
            />
            ${t(title)}
          </label>
        </legend>
        ${
          stops
            ? html`${stops.map((stop, index) => {
                  const prefix = `parallax-${key}-${index}`;
                  const replace = (patch: Partial<StudioScrollStop>): void =>
                    update({
                      [key]: stops.map((item, i) => (i === index ? { ...item, ...patch } : item)),
                    });
                  return html`<div
                    class="scroll-stop"
                    role="group"
                    aria-label=${t(title) + ' ' + String(index + 1)}
                  >
                    ${numberField(t('studio.shell/parallax-value'), prefix + '-value', stop.value, min, max, (value) => replace({ value }))}
                    ${numberField(t('studio.shell/parallax-position'), prefix + '-position', stop.position, (stops[index - 1]?.position ?? -1) + 1, (stops[index + 1]?.position ?? 101) - 1, (position) => replace({ position }))}
                    <div class="scroll-actions">
                      ${
                        key === 'x' || key === 'y'
                          ? html`<label>
                              ${t('studio.shell/parallax-unit')}
                              <select
                                name=${prefix + '-unit'}
                                ?disabled=${disabled}
                                @change=${(e: Event) => {
                                  const unit = (e.currentTarget as HTMLSelectElement).value;
                                  if (
                                    unit === '%' ||
                                    unit === 'px' ||
                                    unit === 'vw' ||
                                    unit === 'vh'
                                  )
                                    replace({ unit });
                                }}
                              >
                                ${['px', '%', 'vw', 'vh'].map((unit) => html`<option .selected=${unit === (stop.unit ?? 'px')}>${unit}</option>`)}
                              </select>
                            </label>`
                          : nothing
                      }
                      ${stops.length > 2 ? html`<button type="button" ?disabled=${disabled} @click=${() => update({ [key]: stops.filter((_, i) => i !== index) })}>${t('studio.shell/parallax-remove')}</button>` : nothing}
                    </div>
                  </div>`;
                })}
                <button
                  type="button"
                  class="add-stop"
                  ?disabled=${disabled || stops.length >= 12}
                  @click=${() => update({ [key]: insertStop(stops) })}
                >
                  + ${t('studio.shell/parallax-add')}
                </button> `
            : nothing
        }
      </fieldset>`;
    })}
    <div class="scroll-options">
      ${
        settings.scale || settings.rotate
          ? html`<label
              >${t('studio.shell/parallax-origin')}
              <select
                name="parallax-origin"
                ?disabled=${disabled}
                @change=${(e: Event) => {
                  const value = (e.currentTarget as HTMLSelectElement).value;
                  const origin = origins.find(([name]) => name === value)?.[0];
                  if (origin) update({ origin });
                }}
              >
                ${origins.map(([name, label]) => html`<option value=${name} .selected=${name === (settings.origin ?? 'center center')}>${t(label)}</option>`)}
              </select>
            </label>`
          : nothing
      }
      ${numberField(t('studio.shell/parallax-easing'), 'parallax-easing', settings.easing ?? 0, -100, 100, (value) => update({ easing: value }))}
      <p class="hint">${t('studio.shell/parallax-ease-hint')}</p>
      <label
        >${t('studio.shell/parallax-target')}
        <select
          name="parallax-target"
          ?disabled=${disabled}
          @change=${(e: Event) => update({ target: (e.currentTarget as HTMLSelectElement).value === 'parent' ? 'parent' : 'element' })}
        >
          <option value="element" .selected=${settings.target !== 'parent'}>
            ${t('studio.shell/parallax-element')}
          </option>
          <option value="parent" .selected=${settings.target === 'parent'}>
            ${t('studio.shell/parallax-parent')}
          </option>
        </select>
      </label>
      ${offsets('start')}${offsets('end')}
      <p class="hint">${t('studio.shell/parallax-offset-hint')}</p>
      <label
        ><input
          type="checkbox"
          name="parallax-z"
          ?disabled=${disabled}
          .checked=${settings.zIndex ?? false}
          @change=${(e: Event) => update({ zIndex: (e.currentTarget as HTMLInputElement).checked })}
        />
        ${t('studio.shell/parallax-z')}</label
      >
      ${numberField(t('studio.shell/parallax-breakpoint'), 'parallax-breakpoint', settings.breakpoint ?? 0, 0, 4096, (breakpoint) => update({ breakpoint }), false)}
      ${
        motion.parallax
          ? html`<button
              type="button"
              class="reset-parallax"
              ?disabled=${disabled}
              @click=${() => {
                if (disabled) return;
                const simple = { ...motion };
                delete simple.parallax;
                change(simple);
              }}
            >
              ${t('studio.shell/parallax-reset')}
            </button>`
          : nothing
      }
    </div>
  </details>`;
}
