import type {
  JsonValue,
  StudioChartDataset,
  StudioChartSpec,
  StudioDrawingDocument,
  StudioDrawingPoint,
  StudioDrawingStroke,
  StudioMoneyValue,
  StudioMotion,
  StudioPresentationIntent,
  StudioDecoration,
  StudioFont,
  StudioSiteModule,
  StudioSiteRole,
  StudioSiteStyle,
  StudioSiteSurface,
  StudioSiteTextStyle,
  StudioStyleRole,
  StudioTextStyle,
  StudioTypography,
  StudioTableDocument,
} from '@kumwe/studio-protocol';
import { canonicalStringify, utf8ByteLength } from './canonical.js';
import { parseSiteBlocks } from './validation.js';

export const STUDIO_SITE_STYLE_MAX_BYTES = 524288;
export const STUDIO_SITE_STYLE_MAX_DEPTH = 64;

const CHART_TYPES = new Set(['bar', 'doughnut', 'line', 'pie']);
const MONEY_AMOUNT = /^-?(?:0|[1-9][0-9]{0,17})(?:\.[0-9]{1,6})?$/u;
const CURRENCY = /^[A-Z]{3}$/u;
const DRAWING_COLOR = /^(?:#[0-9A-Fa-f]{6}|[a-z][a-z0-9-]{0,62}\/[a-z][a-z0-9-]{0,62})$/u;

/** Parse and detach one canonical chart spec, refusing library-specific configuration. */
export function parseStudioChartSpec(value: unknown): StudioChartSpec {
  const record = exactRecord(value, ['datasets', 'labels', 'title', 'type'], 'Chart');
  if (typeof record.type !== 'string' || !CHART_TYPES.has(record.type)) {
    throw new TypeError('Chart type must be bar, doughnut, line, or pie.');
  }
  const labels = stringArray(record.labels, 200, 500, 'Chart labels');
  if (
    !Array.isArray(record.datasets) ||
    record.datasets.length < 1 ||
    record.datasets.length > 20
  ) {
    throw new RangeError('Chart datasets must contain between 1 and 20 datasets.');
  }
  const datasets: StudioChartDataset[] = record.datasets.map((candidate, index) => {
    const dataset = exactRecord(candidate, ['label', 'values'], `Chart dataset ${index}`);
    if (typeof dataset.label !== 'string' || dataset.label.length > 500) {
      throw new TypeError(`Chart dataset ${index} label must be a bounded string.`);
    }
    if (!Array.isArray(dataset.values) || dataset.values.length > 200) {
      throw new RangeError(`Chart dataset ${index} values exceed the 200-value limit.`);
    }
    const values = dataset.values.map((item) => {
      if (typeof item !== 'number' || !Number.isFinite(item) || Math.abs(item) > 1e15) {
        throw new TypeError(`Chart dataset ${index} contains an invalid finite number.`);
      }
      return item;
    });
    if (values.length !== labels.length) {
      throw new RangeError(`Chart dataset ${index} must have one value per label.`);
    }
    return { label: dataset.label, values };
  });
  const result: StudioChartSpec = {
    datasets,
    labels,
    type: record.type as StudioChartSpec['type'],
  };
  if (record.title !== undefined) {
    if (typeof record.title !== 'string' || record.title.length > 500) {
      throw new TypeError('Chart title must be a bounded string.');
    }
    result.title = record.title;
  }
  return result;
}

/** Parse bounded vector strokes and reject SVG, data URLs, and canvas commands. */
export function parseStudioDrawingDocument(value: unknown): StudioDrawingDocument {
  const record = exactRecord(value, ['alt', 'height', 'strokes', 'width'], 'Drawing');
  const width = integer(record.width, 1, 4096, 'Drawing width');
  const height = integer(record.height, 1, 4096, 'Drawing height');
  if (typeof record.alt !== 'string' || record.alt.length < 1 || record.alt.length > 5000) {
    throw new TypeError('Drawing alternative text must contain between 1 and 5000 characters.');
  }
  if (!Array.isArray(record.strokes) || record.strokes.length > 5000) {
    throw new RangeError('Drawing strokes exceed the 5000-stroke limit.');
  }
  const strokes: StudioDrawingStroke[] = record.strokes.map((candidate, strokeIndex) => {
    const stroke = exactRecord(
      candidate,
      ['color', 'points', 'width'],
      `Drawing stroke ${strokeIndex}`,
    );
    if (typeof stroke.color !== 'string' || !DRAWING_COLOR.test(stroke.color)) {
      throw new TypeError(`Drawing stroke ${strokeIndex} uses an invalid color token.`);
    }
    if (
      typeof stroke.width !== 'number' ||
      !Number.isFinite(stroke.width) ||
      stroke.width < 0.25 ||
      stroke.width > 64
    ) {
      throw new RangeError(`Drawing stroke ${strokeIndex} width is outside 0.25 through 64.`);
    }
    if (
      !Array.isArray(stroke.points) ||
      stroke.points.length < 1 ||
      stroke.points.length > 10_000
    ) {
      throw new RangeError(`Drawing stroke ${strokeIndex} must contain 1 through 10000 points.`);
    }
    const points: StudioDrawingPoint[] = stroke.points.map((candidatePoint, pointIndex) => {
      const point = exactRecord(candidatePoint, ['x', 'y'], `Drawing point ${pointIndex}`);
      const x = coordinate(point.x, width, `Drawing point ${pointIndex} x`);
      const y = coordinate(point.y, height, `Drawing point ${pointIndex} y`);
      return { x, y };
    });
    return { color: stroke.color, points, width: stroke.width };
  });
  return { alt: record.alt, height, strokes, width };
}

/** Parse exact decimal money without converting through a binary float. */
export function parseStudioMoneyValue(value: unknown): StudioMoneyValue {
  const record = exactRecord(value, ['amount', 'currency'], 'Money');
  if (typeof record.amount !== 'string' || !MONEY_AMOUNT.test(record.amount)) {
    throw new TypeError('Money amount must be a canonical decimal string with at most six places.');
  }
  if (typeof record.currency !== 'string' || !CURRENCY.test(record.currency)) {
    throw new TypeError('Money currency must be an uppercase ISO-style three-letter code.');
  }
  return { amount: record.amount, currency: record.currency };
}

/** Trusted font families. Only the renderer maps tokens to platform font stacks. */
export const STUDIO_FONTS: readonly StudioFont[] = Object.freeze([
  'system',
  'sans',
  'serif',
  'classic',
  'mono',
  'inter',
  'urbanist',
  'roboto',
  'lato',
  'montserrat',
  'opensans',
  'poppins',
  'raleway',
  'merriweather',
  'nunito',
  'verdana',
  'trebuchet',
  'tahoma',
  'garamond',
]);
const decorations: readonly StudioDecoration[] = [
  'none',
  'underline',
  'line-through',
  'overline',
  'line',
  'bullet',
];
const roles: readonly StudioStyleRole[] = ['default', 'secondary', 'tertiary'];
const rgb = /^#[0-9A-Fa-f]{6}$/u;

/** Parse and detach local text overrides. Font sources and CSS declarations are excluded. */
export function parseStudioTypography(value: unknown): StudioTypography {
  const record = exactRecord(value, ['body', 'heading'], 'Typography');
  const result: StudioTypography = {};
  if (record.body !== undefined) result.body = parseTextStyle(record.body);
  if (record.heading !== undefined) result.heading = parseTextStyle(record.heading);
  return result;
}

function parseTextStyle(value: unknown): StudioTextStyle {
  const record = exactRecord(
    value,
    ['color', 'decoration', 'font', 'style', 'weight'],
    'Text style',
  );
  const { color } = record;
  if (
    color !== undefined &&
    (typeof color !== 'string' || !(rgb.test(color) || roles.some((role) => role === color)))
  ) {
    throw new TypeError('Expected an RGB color or a named site role.');
  }
  const decoration = optionalEnum(record.decoration, [...decorations, ...roles], 'decoration');
  const font = optionalEnum(record.font, [...STUDIO_FONTS, ...roles], 'font');
  const style = optionalEnum(record.style, ['normal', 'italic'], 'style');
  const weight = optionalEnum(record.weight, ['regular', 'medium', 'bold'], 'weight');
  return {
    ...(color === undefined ? {} : { color }),
    ...(decoration === undefined ? {} : { decoration }),
    ...(font === undefined ? {} : { font }),
    ...(style === undefined ? {} : { style }),
    ...(weight === undefined ? {} : { weight }),
  };
}

/** Animation kind lives in design. Parameters are closed choices or bounded integers. */
export function parseStudioMotion(value: unknown): StudioMotion {
  const record = exactRecord(
    value,
    ['delay', 'direction', 'distance', 'duration', 'easing'],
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
  };
}

/** Parse closed presentation intent without accepting selectors, declarations, or measurements. */
export function parseStudioPresentationIntent(value: unknown): StudioPresentationIntent {
  const record = exactRecord(
    value,
    [
      'align',
      'animation',
      'height',
      'inverse',
      'margin',
      'marker',
      'padding',
      'position',
      'print',
      'scrolling',
      'visibility',
      'width',
    ],
    'Presentation intent',
  );
  const align = optionalEnum(record.align, ['center', 'end', 'start', 'stretch'], 'align');
  const animation = optionalEnum(
    record.animation,
    ['fade', 'none', 'parallax', 'scale', 'slide'],
    'animation',
  );
  const height = optionalEnum(record.height, ['auto', 'content', 'full', 'viewport'], 'height');
  let inverse: boolean | undefined;
  if (record.inverse !== undefined) {
    if (typeof record.inverse !== 'boolean') throw new TypeError('inverse must be a boolean.');
    inverse = record.inverse;
  }
  const margin = optionalEnum(
    record.margin,
    ['comfortable', 'compact', 'none', 'spacious'],
    'margin',
  );
  const marker = optionalEnum(record.marker, ['check', 'decimal', 'disc', 'none'], 'marker');
  const padding = optionalEnum(
    record.padding,
    ['comfortable', 'compact', 'none', 'spacious'],
    'padding',
  );
  const position = optionalEnum(record.position, ['flow', 'relative', 'sticky'], 'position');
  const print = optionalEnum(record.print, ['hide', 'only', 'show'], 'print');
  const scrolling = optionalEnum(
    record.scrolling,
    ['auto', 'clip', 'snap', 'visible'],
    'scrolling',
  );
  const width = optionalEnum(record.width, ['auto', 'content', 'full'], 'width');
  let visibility: StudioPresentationIntent['visibility'];
  if (record.visibility !== undefined) {
    const visibilityRecord = exactRecord(
      record.visibility,
      ['compact', 'expanded', 'medium'],
      'Presentation visibility',
    );
    const compact = optionalEnum(
      visibilityRecord.compact,
      ['hidden', 'visible'],
      'compact visibility',
    );
    const expanded = optionalEnum(
      visibilityRecord.expanded,
      ['hidden', 'visible'],
      'expanded visibility',
    );
    const medium = optionalEnum(
      visibilityRecord.medium,
      ['hidden', 'visible'],
      'medium visibility',
    );
    visibility = {
      ...(compact === undefined ? {} : { compact }),
      ...(expanded === undefined ? {} : { expanded }),
      ...(medium === undefined ? {} : { medium }),
    };
  }
  return {
    ...(align === undefined ? {} : { align }),
    ...(animation === undefined ? {} : { animation }),
    ...(height === undefined ? {} : { height }),
    ...(inverse === undefined ? {} : { inverse }),
    ...(margin === undefined ? {} : { margin }),
    ...(marker === undefined ? {} : { marker }),
    ...(padding === undefined ? {} : { padding }),
    ...(position === undefined ? {} : { position }),
    ...(print === undefined ? {} : { print }),
    ...(scrolling === undefined ? {} : { scrolling }),
    ...(visibility === undefined ? {} : { visibility }),
    ...(width === undefined ? {} : { width }),
  };
}

/** Parse a bounded, text-only table and require one cell per declared column. */
export function parseStudioTableDocument(value: unknown): StudioTableDocument {
  const record = exactRecord(value, ['caption', 'columns', 'rows'], 'Table');
  const columns = stringArray(record.columns, 50, 500, 'Table columns');
  if (columns.length === 0) throw new RangeError('Table must declare at least one column.');
  if (!Array.isArray(record.rows) || record.rows.length > 1000) {
    throw new RangeError('Table rows exceed the 1000-row limit.');
  }
  const rows = record.rows.map((candidate, index) => {
    const cells = stringArray(candidate, 50, 5000, `Table row ${index}`);
    if (cells.length !== columns.length) {
      throw new RangeError(`Table row ${index} must contain one cell per column.`);
    }
    return cells;
  });
  let caption: string | undefined;
  if (record.caption !== undefined) {
    if (typeof record.caption !== 'string' || record.caption.length > 500) {
      throw new TypeError('Table caption must be a bounded string.');
    }
    caption = record.caption;
  }
  return { ...(caption === undefined ? {} : { caption }), columns, rows };
}

function exactRecord(
  value: unknown,
  keys: readonly string[],
  name: string,
): Record<string, unknown> {
  if (
    value === null ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.getPrototypeOf(value) !== Object.prototype
  ) {
    throw new TypeError(`${name} must be a plain JSON object.`);
  }
  const record = value as Record<string, unknown>;
  const allowed = new Set(keys);
  const unknown = Object.keys(record).find((key) => !allowed.has(key));
  if (unknown !== undefined) throw new TypeError(`${name} contains unknown member ${unknown}.`);
  return record;
}

function stringArray(
  value: unknown,
  maximumItems: number,
  maximumLength: number,
  name: string,
): string[] {
  if (!Array.isArray(value) || value.length > maximumItems)
    throw new RangeError(`${name} exceed their item limit.`);
  return value.map((item) => {
    if (typeof item !== 'string' || item.length > maximumLength)
      throw new TypeError(`${name} must be bounded strings.`);
    return item;
  });
}

function integer(value: unknown, minimum: number, maximum: number, name: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < minimum || value > maximum) {
    throw new RangeError(`${name} must be an integer from ${minimum} through ${maximum}.`);
  }
  return value;
}

function coordinate(value: unknown, maximum: number, name: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > maximum) {
    throw new RangeError(`${name} must be a finite coordinate inside the drawing bounds.`);
  }
  return value;
}

function optionalEnum<TValue extends string>(
  value: unknown,
  values: readonly TValue[],
  name: string,
): TValue | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !values.some((candidate) => candidate === value)) {
    throw new TypeError(`${name} is not an allowed presentation value.`);
  }
  return value as TValue;
}

type SiteField<T> = (value: unknown) => T;

/** Validate only own, listed members. Construct a detached tree without spreading input. */
function siteFields<T extends object>(fields: {
  [K in keyof T]-?: SiteField<NonNullable<T[K]>>;
}): SiteField<T> {
  const names = Object.keys(fields);
  return (value) => {
    const record = exactRecord(value, names, 'Site style');
    const result: Partial<T> = {};
    for (const key of Object.keys(record) as (keyof T & string)[]) {
      result[key] = fields[key](record[key]);
    }
    return result as T;
  };
}

function siteNumber(min: number, max: number, fractional = false): SiteField<number> {
  return (value) => {
    if (!fractional) return integer(value, min, max, 'Site style');
    if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max)
      throw new RangeError(`Site value must be between ${min} and ${max}.`);
    return value;
  };
}

function siteChoice<T extends string>(choices: readonly T[]): SiteField<T> {
  return (value) => {
    const option = optionalEnum(value, choices, 'Site style');
    if (option === undefined) throw new TypeError('Missing site choice.');
    return option;
  };
}

function siteColor(value: unknown): string {
  if (typeof value !== 'string' || !rgb.test(value)) throw new TypeError('Invalid RGB color.');
  return value;
}

const siteRole = siteFields<StudioSiteRole>({
  color: siteColor,
  font: siteChoice(STUDIO_FONTS),
  decoration: siteChoice(decorations),
});
const textSize = siteNumber(8, 256);
const siteText = siteFields<StudioSiteTextStyle>({
  default: siteRole,
  secondary: siteRole,
  tertiary: siteRole,
  size: textSize,
  mobileSize: textSize,
  tabletSize: textSize,
  weight: siteChoice(['regular', 'medium', 'bold']),
  style: siteChoice(['italic', 'normal']),
  lineHeight: siteNumber(0.8, 4, true),
  letterSpacing: siteNumber(-5, 30, true),
  ruleColor: siteColor,
  ruleWidth: siteNumber(1, 16),
  ruleGap: siteNumber(0, 100),
  ruleLength: siteNumber(1, 100),
});
const surface = siteFields<StudioSiteSurface>({
  color: siteColor,
  background: siteColor,
  radius: siteNumber(0, 100),
  borderColor: siteColor,
  borderWidth: siteNumber(0, 12),
  borderStyle: siteChoice(['solid', 'dashed', 'dotted']),
  transform: siteChoice(['none', 'uppercase', 'lowercase', 'capitalize']),
  align: siteChoice(['start', 'center', 'end']),
  letterSpacing: siteNumber(-5, 30, true),
  shadow: siteChoice(['none', 'soft', 'strong']),
  padding: siteNumber(0, 128),
});

function siteLabel(value: unknown, menu = false): string {
  if (
    typeof value !== 'string' ||
    (menu && !value) ||
    value.length > 1000 ||
    Array.from(value).length > (menu ? 120 : 500) ||
    /[^ -~\u0080-\u{10ffff}]|[<>]/u.test(value)
  )
    throw new TypeError('Expected a bounded plain text label.');
  return value;
}

const menuUrl =
  /^(?:https:\/\/[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?(?::[0-9]{1,5})?(?:[/?#]|$)|\/(?!\/)|#)[^\s\\<>"']*$/u;

function siteUrl(url: unknown): string {
  if (
    typeof url !== 'string' ||
    url.length > 4096 ||
    Array.from(url).length > 2048 ||
    /[^ -~\u0080-\u{10ffff}]/u.test(url) ||
    !menuUrl.test(url)
  )
    throw new TypeError('Expected a secure address, site path or fragment.');
  return url;
}

function siteMenu(value: unknown): NonNullable<StudioSiteStyle['menu']> {
  if (!Array.isArray(value) || value.length > 32)
    throw new RangeError('A menu can contain at most 32 links.');
  return Array.from(value, (item) => {
    const { label, url } = exactRecord(item, ['label', 'url'], 'Menu link');
    return { label: siteLabel(label, true), url: siteUrl(url) };
  });
}

const sitePosition = siteChoice(['header', 'footer', 'both']);
const moduleKind = siteChoice(['heading', 'text', 'link', 'button', 'divider']);

function siteModules(value: unknown): StudioSiteModule[] {
  if (!Array.isArray(value) || value.length > 32)
    throw new RangeError('A site can contain at most 32 modules.');
  return Array.from(value, (item) => {
    const module = exactRecord(item, ['kind', 'position', 'label', 'url'], 'Site module');
    const kind = moduleKind(module.kind);
    const position = sitePosition(module.position);
    if (kind === 'link' || kind === 'button')
      return { kind, position, label: siteLabel(module.label, true), url: siteUrl(module.url) };
    if (Object.hasOwn(module, 'url')) throw new TypeError('Only links and buttons take a URL.');
    if (kind === 'divider') {
      if (Object.hasOwn(module, 'label')) throw new TypeError('A divider has no label.');
      return { kind, position };
    }
    return { kind, position, label: siteLabel(module.label, true) };
  });
}

const siteStyle = siteFields<StudioSiteStyle>({
  typography: siteFields<NonNullable<StudioSiteStyle['typography']>>({
    body: siteText,
    h1: siteText,
    h2: siteText,
    h3: siteText,
    h4: siteText,
    h5: siteText,
    h6: siteText,
  }),
  background: siteColor,
  link: siteColor,
  button: surface,
  card: surface,
  form: surface,
  navigation: surface,
  spacing: siteNumber(0, 128),
  motion: parseStudioMotion,
  header: siteLabel,
  footer: siteLabel,
  headerBlocks: parseSiteBlocks,
  footerBlocks: parseSiteBlocks,
  menu: siteMenu,
  menuPosition: sitePosition,
  headerStyle: surface,
  footerStyle: surface,
  modules: siteModules,
  mobileMenu: siteChoice(['collapse', 'wrap']),
  contentWidth: siteNumber(320, 2560),
});

/** Parse a closed site profile without storing executable CSS, markup or font sources. */
export function parseStudioSiteStyle(value: unknown): StudioSiteStyle {
  const style = siteStyle(value);
  // Labels and controls are already individually bounded. Embedded block trees
  // also share a single site-wide import/export limit across both regions.
  if (
    (style.headerBlocks || style.footerBlocks) &&
    utf8ByteLength(
      canonicalStringify(style as unknown as JsonValue, {
        maximumDepth: STUDIO_SITE_STYLE_MAX_DEPTH,
      }),
    ) > STUDIO_SITE_STYLE_MAX_BYTES
  ) {
    throw new RangeError('Website design exceeds 512 KiB.');
  }
  return style;
}
