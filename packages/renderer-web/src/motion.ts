import { parseStudioMotion } from '@kumwe/studio-core';
import type { StudioMotion, StudioPresentationIntent } from '@kumwe/studio-protocol';

/** Emit one safe, scoped animation for each animated node, including script-free pages. */
export function motionCss(
  scope: string,
  kind: Exclude<StudioPresentationIntent['animation'], 'none' | undefined>,
  value: unknown,
  defaults?: StudioMotion,
): string {
  let motion: StudioMotion;
  try {
    motion = { ...defaults, ...parseStudioMotion(value ?? {}) };
  } catch {
    return '';
  }
  const {
    direction = 'up',
    distance = 24,
    duration = 450,
    delay = 0,
    easing = 'ease-out',
  } = motion;
  const axis = direction === 'up' || direction === 'down' ? 'Y' : 'X';
  const offset = direction === 'down' || direction === 'right' ? -distance : distance;
  const shifted = `transform:translate${axis}(${offset}px)`;
  const target = `[data-studio-scope=${scope}][data-studio-animation]`;
  const name = `studio-${scope}`;
  let css = '@media (prefers-reduced-motion:no-preference){';
  if (kind === 'parallax') {
    // A timed replay starts and finishes at rest. Scroll progress can instead
    // cover the full distance without a jump back to the resting position.
    const end = `transform:translate${axis}(${-offset}px)`;
    css += `@keyframes ${name}{25%{${shifted}}75%{${end}}}`;
    css += `${target}{animation:${name} 900ms ease-in-out}`;
    css += `@supports (animation-timeline:view()){@keyframes ${name}-scroll{from{${shifted}}to{${end}}}`;
    css += `${target}:not([data-studio-play]){animation-timeline:view();animation-name:${name}-scroll;animation-duration:auto;animation-timing-function:linear;animation-fill-mode:both}}`;
  } else {
    const start =
      kind === 'slide' ? `;${shifted}` : kind === 'scale' ? ';transform:scale(.85)' : '';
    css += `@keyframes ${name}{from{opacity:0${start}}}`;
    css += `${target}{animation:${name} ${duration}ms ${easing} ${delay}ms backwards;transition:none}`;
    css += `${target}[data-studio-motion]:not([data-studio-motion-visible]){animation-play-state:paused}`;
  }
  return css + '}';
}
