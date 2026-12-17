import { parseStudioMotion } from '@kumwe/studio-core';
import type { StudioMotion, StudioPresentationIntent } from '@kumwe/studio-protocol';

/** Emit one safe, scoped animation for each animated node, including script-free pages. */
export function motionCss(
  scope: string,
  kind: Exclude<StudioPresentationIntent['animation'], 'none' | undefined>,
  value: unknown,
): string {
  let motion: StudioMotion;
  try {
    motion = parseStudioMotion(value ?? {});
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
    // The fallback also allows the editor to replay the effect without scrolling.
    css += `@keyframes ${name}{from{${shifted}}to{transform:translate${axis}(${-offset}px)}}`;
    css += `${target}{animation:${name} 450ms ease-out}`;
    css += `@supports (animation-timeline:view()){${target}:not([data-studio-play]){animation-timeline:view();animation-duration:auto;animation-timing-function:linear;animation-fill-mode:both}}`;
  } else {
    const start =
      kind === 'slide' ? `;${shifted}` : kind === 'scale' ? ';transform:scale(.85)' : '';
    css += `@keyframes ${name}{from{opacity:0${start}}}`;
    css += `${target}{animation:${name} ${duration}ms ${easing} ${delay}ms backwards;transition:none}`;
    css += `${target}[data-studio-motion]:not([data-studio-motion-visible]){animation-play-state:paused}`;
  }
  return css + '}';
}
