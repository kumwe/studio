import { html, nothing, type TemplateResult } from 'lit';
import type { StudioMotion } from '@kumwe/studio-protocol';
import { renderParallaxControls } from './parallax-controls.js';
import type { StudioMessageKey } from './messages.js';

const directions = [
  ['up', 'studio.shell/move-upward'],
  ['down', 'studio.shell/move-downward'],
  ['left', 'studio.shell/move-leftward'],
  ['right', 'studio.shell/move-rightward'],
] as const;
const easing = [
  ['linear', 'studio.shell/motion-linear'],
  ['ease', 'studio.shell/motion-ease'],
  ['ease-in', 'studio.shell/motion-in'],
  ['ease-out', 'studio.shell/motion-out'],
  ['ease-in-out', 'studio.shell/motion-in-out'],
] as const;

/** Only expose parameters used by the current effect. Switching effects preserves prior choices. */
export function renderMotionControls(options: {
  kind: string;
  supportsParallax?: boolean;
  motion: StudioMotion | undefined;
  defaults?: StudioMotion | undefined;
  disabled: boolean;
  message: (key: StudioMessageKey) => string;
  change: (value: StudioMotion) => void;
  replay: (() => void) | undefined;
}): TemplateResult {
  const { kind, motion = {}, disabled, message, change, replay } = options;
  const numberField = (
    key: 'duration' | 'delay' | 'distance',
    label: StudioMessageKey,
    fallback: number,
    min: number,
    max: number,
  ): TemplateResult => {
    const current = motion[key] ?? options.defaults?.[key] ?? fallback;
    return html`<label class="scalar-control">
      <span>${message(label)}</span>
      <input
        type="number"
        name=${key}
        min=${min}
        max=${max}
        required
        .value=${String(current)}
        ?disabled=${disabled}
        @change=${(event: Event): void => {
          const field = event.currentTarget;
          if (!(field instanceof HTMLInputElement) || disabled) return;
          if (!field.reportValidity()) {
            field.value = String(current);
            return;
          }
          if (current !== field.valueAsNumber) change({ ...motion, [key]: field.valueAsNumber });
        }}
      />
    </label>`;
  };
  const select = (
    key: 'direction' | 'easing',
    label: StudioMessageKey,
    choices: readonly (readonly [string, StudioMessageKey])[],
    fallback: string,
  ): TemplateResult => {
    const current = motion[key] ?? options.defaults?.[key] ?? fallback;
    return html`<label class="scalar-control">
      <span>${message(label)}</span>
      <select
        name=${key}
        ?disabled=${disabled}
        @change=${(event: Event): void => {
          const field = event.currentTarget;
          if (!(field instanceof HTMLSelectElement) || disabled) return;
          if (current !== field.value && choices.some(([id]) => id === field.value))
            change({ ...motion, [key]: field.value });
        }}
      >
        ${choices.map(([id, title]) => html`<option value=${id} .selected=${current === id}>${message(title)}</option>`)}
      </select>
    </label>`;
  };
  return html`<div class="motion-controls">
    ${
      kind === 'slide' || (kind === 'parallax' && !(motion.parallax ?? options.defaults?.parallax))
        ? html`
            <h3>${message('studio.shell/motion-movement')}</h3>
            ${select('direction', 'studio.shell/motion-direction', directions, 'up')}
            ${numberField('distance', 'studio.shell/motion-distance', 24, 1, 150)}
          `
        : nothing
    }
    ${
      kind === 'parallax'
        ? html`<p class="hint">${message('studio.shell/motion-scroll')}</p>
            <p class="motion-reduced hint">${message('studio.shell/motion-reduced')}</p>
            ${options.supportsParallax ? renderParallaxControls(options) : nothing}`
        : html`
            <h3>${message('studio.shell/motion-timing')}</h3>
            ${numberField('duration', 'studio.shell/motion-duration', 450, 100, 5000)}
            ${numberField('delay', 'studio.shell/motion-delay', 0, 0, 5000)}
            ${select('easing', 'studio.shell/motion-easing', easing, 'ease-out')}
          `
    }
    ${
      replay && kind !== 'parallax'
        ? html`<button type="button" class="motion-replay" @click=${replay}>
              ${message('studio.shell/motion-replay')}
            </button>
            <p class="motion-reduced hint">${message('studio.shell/motion-reduced')}</p>`
        : nothing
    }
  </div>`;
}
