import type {
  StudioMotion,
  StudioParallax,
  StudioScrollStop,
  StudioScrollOffset,
} from '@kumwe/studio-protocol';
import { exactRecord, integer, optionalEnum } from './bounded-values.js';

function parseParallax(input: unknown): StudioParallax {
  const limits = {
    x: [-4096, 4096],
    y: [-4096, 4096],
    rotate: [-3600, 3600],
    scale: [0, 1000],
    opacity: [0, 100],
    blur: [0, 100],
  } as const;
  const tracks = Object.keys(limits) as (keyof typeof limits)[];
  const data = exactRecord(
    input,
    [...tracks, 'origin', 'easing', 'target', 'start', 'end', 'zIndex', 'breakpoint'],
    'Parallax',
  );
  const result: StudioParallax = {};
  for (const name of tracks) {
    const track = data[name];
    if (track === undefined) continue;
    if (!Array.isArray(track) || track.length < 2 || track.length > 12)
      throw new RangeError('Each parallax effect needs two to twelve stops.');
    const [min, max] = limits[name];
    let previous = -1;
    result[name] = Array.from(track, (item: unknown): StudioScrollStop => {
      const stop = exactRecord(
        item,
        name === 'x' || name === 'y' ? ['position', 'value', 'unit'] : ['position', 'value'],
        'Scroll stop',
      );
      const position = integer(stop.position, previous + 1, 100, 'Scroll position');
      previous = position;
      const value = integer(stop.value, min, max, 'Scroll value');
      const unit = optionalEnum(stop.unit, ['px', '%', 'vw', 'vh'], 'Translation unit');
      return unit === undefined ? { position, value } : { position, value, unit };
    });
  }
  if (Object.keys(result).length === 0) throw new TypeError('Parallax needs at least one effect.');
  const origin = optionalEnum(
    data.origin,
    [
      'top left',
      'top center',
      'top right',
      'center left',
      'center center',
      'center right',
      'bottom left',
      'bottom center',
      'bottom right',
    ],
    'Transform origin',
  );
  const target = optionalEnum(data.target, ['element', 'parent'], 'Scroll target');
  if (origin !== undefined) result.origin = origin;
  if (target !== undefined) result.target = target;
  if (data.easing !== undefined) result.easing = integer(data.easing, -100, 100, 'Scroll easing');
  if (data.breakpoint !== undefined)
    result.breakpoint = integer(data.breakpoint, 0, 4096, 'Scroll breakpoint');
  if (data.zIndex !== undefined) {
    if (typeof data.zIndex !== 'boolean') throw new TypeError('zIndex must be a boolean.');
    result.zIndex = data.zIndex;
  }
  for (const key of ['start', 'end'] as const) {
    if (data[key] === undefined) continue;
    const units = ['px', 'vh', 'percent'] as const;
    const fields = exactRecord(data[key], units, 'Scroll offset');
    const offset: StudioScrollOffset = {};
    for (const unit of units) {
      const max = unit === 'px' ? 4096 : 200;
      if (fields[unit] !== undefined)
        offset[unit] = integer(fields[unit], -max, max, 'Scroll offset');
    }
    result[key] = offset;
  }
  return result;
}

/** Animation kind lives in design. Parameters are closed choices or bounded integers. */
export function parseStudioMotion(value: unknown): StudioMotion {
  const record = exactRecord(
    value,
    ['delay', 'direction', 'distance', 'duration', 'easing', 'parallax'],
    'Motion',
  );
  const direction = optionalEnum(record.direction, ['down', 'left', 'right', 'up'], 'direction');
  const easing = optionalEnum(
    record.easing,
    ['linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out'],
    'easing',
  );
  return {
    ...(record.delay === undefined ? {} : { delay: integer(record.delay, 0, 5000, 'Delay') }),
    ...(direction === undefined ? {} : { direction }),
    ...(record.distance === undefined
      ? {}
      : { distance: integer(record.distance, 1, 150, 'Distance') }),
    ...(record.duration === undefined
      ? {}
      : { duration: integer(record.duration, 100, 5000, 'Duration') }),
    ...(easing === undefined ? {} : { easing }),
    ...(record.parallax === undefined ? {} : { parallax: parseParallax(record.parallax) }),
  };
}
