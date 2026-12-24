import { parseStudioMotion } from '@kumwe/studio-core';
import type {
  StudioMotion,
  StudioParallax,
  StudioScrollOffset,
  StudioScrollStop,
} from '@kumwe/studio-protocol';

export interface StudioScrollViewport {
  /** Client coordinate of the visible top edge in the element's document. */
  top: number;
  /** Width and height in unscaled CSS pixels. */
  height: number;
  width: number;
  scale?: number;
}

export interface StudioParallaxHandle {
  update(viewport: StudioScrollViewport): void;
  dispose(): void;
}

/** A simple direction becomes the equivalent two editable stops without changing the draft. */
export function resolveStudioParallax(motion: StudioMotion): StudioParallax {
  if (motion.parallax) return motion.parallax;
  const { direction = 'up', distance = 24 } = motion;
  const start = direction === 'down' || direction === 'right' ? -distance : distance;
  const track = [
    { position: 0, value: start },
    { position: 100, value: -start },
  ];
  return direction === 'down' || direction === 'up' ? { y: track } : { x: track };
}

function offset(value: StudioScrollOffset | undefined, height: number, viewport: number): number {
  return (value?.px ?? 0) + ((value?.vh ?? 0) * viewport + (value?.percent ?? 0) * height) / 100;
}

function progress(effect: StudioParallax, target: DOMRect, viewport: StudioScrollViewport): number {
  const { top, height, scale = 1 } = viewport;
  const size = target.height / scale;
  const start = offset(effect.start, size, height);
  const span = height + size - start - offset(effect.end, size, height);
  const travelled = height - (target.top - top) / scale - start;
  const t = span <= 0 ? Number(travelled >= 0) : Math.min(1, Math.max(0, travelled / span));
  const easing = effect.easing ?? 0;
  return 100 * (easing < 0 ? 1 - (1 - t) ** (1 - easing / 25) : t ** (1 + easing / 25));
}

function interpolate(
  track: StudioScrollStop[],
  at: number,
  viewport: StudioScrollViewport,
  length = 0,
): number {
  const resolve = ({ value, unit }: StudioScrollStop): number => {
    if (unit === 'vw') return (value * viewport.width) / 100;
    if (unit === 'vh') return (value * viewport.height) / 100;
    if (unit === '%') return (value * length) / 100;
    return value;
  };
  let from = track[0];
  if (!from) return 0;
  if (at <= from.position) return resolve(from);
  for (const to of track.slice(1)) {
    if (at <= to.position) {
      const start = resolve(from);
      return start + ((resolve(to) - start) * (at - from.position)) / (to.position - from.position);
    }
    from = to;
  }
  return resolve(from);
}

interface MotionElement {
  element: HTMLElement;
  effect: StudioParallax;
  target: HTMLElement;
  restore: () => void;
  raise: boolean;
}

function readElement(element: HTMLElement): MotionElement | undefined {
  const raw = element.dataset.studioParallax;
  if (
    !raw ||
    raw.length > 8192 ||
    !element.dataset.studioScope ||
    !(element.dataset.studioNode || element.dataset.studioRegionNode)
  )
    return;
  let effect: StudioParallax;
  try {
    effect = resolveStudioParallax(parseStudioMotion(JSON.parse(raw)));
  } catch {
    return;
  }
  const { style } = element;
  const properties = [
    'transform',
    'transformOrigin',
    'filter',
    'opacity',
    'zIndex',
    'position',
    'animation',
    'transition',
  ] as const;
  const initial = properties.map((key) => [key, style[key]] as const);
  const raise =
    effect.zIndex === true &&
    element.ownerDocument.defaultView?.getComputedStyle(element).position === 'static';
  return {
    element,
    effect,
    raise,
    target: effect.target === 'parent' ? (element.parentElement ?? element) : element,
    restore: () => {
      for (const [key, value] of initial) if (style[key] !== value) style[key] = value;
    },
  };
}

function apply(
  { element, effect, raise }: MotionElement,
  at: number,
  viewport: StudioScrollViewport,
  rect: DOMRect,
): void {
  const { style } = element;
  const { x, y, scale, rotate, opacity, blur, origin, zIndex } = effect;
  const transform: string[] = [];
  const zoom = viewport.scale ?? 1;
  if (x) transform.push(`translateX(${interpolate(x, at, viewport, rect.width / zoom)}px)`);
  if (y) transform.push(`translateY(${interpolate(y, at, viewport, rect.height / zoom)}px)`);
  if (rotate) transform.push(`rotate(${interpolate(rotate, at, viewport)}deg)`);
  if (scale) transform.push(`scale(${interpolate(scale, at, viewport) / 100})`);
  if (transform.length) style.transform = transform.join(' ');
  if (origin) style.transformOrigin = origin;
  if (opacity) style.opacity = String(interpolate(opacity, at, viewport) / 100);
  if (blur) style.filter = `blur(${interpolate(blur, at, viewport)}px)`;
  if (zIndex) {
    if (raise) style.position = 'relative';
    style.zIndex = '100';
  }
}

/**
 * One evaluator for a page, a scaled shadow canvas or a script-free same-origin frame.
 * Measure every trigger at rest before applying any transforms, including parent transforms.
 * The host can then measure the moving edit handles synchronously in the same paint.
 */
export function createStudioParallax(root: ParentNode): StudioParallaxHandle {
  const items: MotionElement[] = [];
  for (const node of root.querySelectorAll<HTMLElement>(
    '[data-studio-animation="parallax"][data-studio-parallax]',
  )) {
    const item = readElement(node);
    if (item) items.push(item);
  }
  const view = items[0]?.element.ownerDocument.defaultView;
  const reduced = view?.matchMedia?.('(prefers-reduced-motion: reduce)');
  const print = view?.matchMedia?.('print');
  const active = new Set<MotionElement>();
  const reset = (): void => {
    for (const item of active) item.restore();
    active.clear();
  };
  return {
    update(viewport) {
      if (!items.length) return;
      if (
        reduced?.matches ||
        print?.matches ||
        viewport.width <= 0 ||
        viewport.height <= 0 ||
        (viewport.scale ?? 1) <= 0
      ) {
        reset();
        return;
      }
      for (const item of items) {
        if (viewport.width < (item.effect.breakpoint ?? 0)) {
          if (active.delete(item)) item.restore();
          continue;
        }
        const style = item.element.style;
        active.add(item);
        style.animation = 'none';
        style.transition = 'none';
        style.transform = 'none';
      }
      const samples = Array.from(active, (item) => {
        const rect = item.element.getBoundingClientRect();
        const target = item.target === item.element ? rect : item.target.getBoundingClientRect();
        return { item, rect, at: progress(item.effect, target, viewport) };
      });
      for (const { item, at, rect } of samples) apply(item, at, viewport, rect);
    },
    dispose() {
      reset();
      items.length = 0;
    },
  };
}

/** A public page owns one animation frame and one listener set, independent of block count. */
export function observeParallax(root: ParentNode): () => void {
  const marker = root.querySelector<HTMLElement>('[data-studio-parallax]');
  const view = marker?.ownerDocument.defaultView;
  if (!view) return () => undefined;
  const handle = createStudioParallax(root);
  let frame: number | undefined;
  const refresh = (): void => {
    frame = undefined;
    handle.update({ top: 0, width: view.innerWidth, height: view.innerHeight });
  };
  const schedule = (): void => {
    frame ??= view.requestAnimationFrame(refresh);
  };
  const reduced = view.matchMedia?.('(prefers-reduced-motion: reduce)');
  const print = view.matchMedia?.('print');
  reduced?.addEventListener?.('change', schedule);
  print?.addEventListener?.('change', schedule);
  view.addEventListener('scroll', schedule, true);
  view.addEventListener('resize', schedule);
  view.addEventListener('load', schedule, true);
  const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : undefined;
  if (resize)
    for (const target of root.querySelectorAll('[data-studio-parallax]')) {
      resize.observe(target);
      if (target.parentElement) resize.observe(target.parentElement);
    }
  refresh();
  return () => {
    reduced?.removeEventListener?.('change', schedule);
    print?.removeEventListener?.('change', schedule);
    view.removeEventListener('scroll', schedule, true);
    view.removeEventListener('resize', schedule);
    view.removeEventListener('load', schedule, true);
    resize?.disconnect();
    if (frame !== undefined) view.cancelAnimationFrame(frame);
    handle.dispose();
  };
}
