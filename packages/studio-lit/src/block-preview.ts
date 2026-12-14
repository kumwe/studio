import { html, svg, type TemplateResult } from 'lit';
import { CORE_PRODUCTION_BLOCK_TYPES as block } from '@kumwe/studio-core';

// Static palette illustrations only. An extension ID selects an illustration, never SVG markup.
// Each layer is one filled path. Open horizontal lines stand in for text at thumbnail scale.
type Sketch = readonly [tint: string, indigo?: string, ink?: string, teal?: string, white?: string];
const colors = ['#dce3ff', '#5364db', '#354569', '#15998f', '#fff'];

function box(x: number, y: number, width: number, height: number): string {
  return `M${x} ${y}h${width}v${height}H${x}Z`;
}

function dot(x: number, y: number, radius: number): string {
  const diameter = radius * 2;
  return `M${x - radius} ${y}a${radius} ${radius} 0 1 0 ${diameter} 0a${radius} ${radius} 0 1 0 -${diameter} 0`;
}

const panel = box(21, 10, 66, 32);
const landscape = [panel, 'M21 42l23-23 24 23Z', 'M49 42l21-17 17 17Z', dot(60, 19, 3)] as const;
const fallback: Sketch = [panel, 'M46 26h16M54 18v16'];
const blocks = new Map<string, Sketch>([
  [
    block.accordion,
    [
      'M22 9h64v8H22ZM22 22h64v8H22ZM22 35h64v8H22Z',
      'M72 13h7M72 26h7M72 39h7',
      'M29 13h22M29 26h29M29 39h24',
    ],
  ],
  [block.accordionItem, [panel, 'M70 18h8', 'M29 18h26M29 27h46M29 33h33']],
  [block.article, [box(31, 6, 46, 40), box(38, 13, 24, 4), 'M38 24h31M38 30h31M38 36h21']],
  [
    block.attachment,
    [
      panel,
      'M65 25l-10 10a7 7 0 0 1-10-10l10-10a4 4 0 0 1 6 6L51 31l-1-1 10-10a3 3 0 0 0-4-4l-10 10a6 6 0 0 0 8 8l10-10Z',
    ],
  ],
  [
    block.audio,
    [
      '',
      dot(30, 26, 10),
      'M49 24v4M55 18v16M61 12v28M67 19v14M73 16v20M79 21v10M85 24v4',
      '',
      'M28 22v8l6-4Z',
    ],
  ],
  [
    block.badge,
    ['M40 16h28a10 10 0 0 1 0 20H40a10 10 0 0 1 0-20', 'M49 26h18', '', dot(40, 26, 3)],
  ],
  [
    block.callToAction,
    ['', box(23, 14, 62, 24), '', '', 'M33 26h22M63 26h8M67 21l5 5-5 5-1-1 4-4-4-4Z'],
  ],
  [block.callout, [panel, box(21, 10, 3, 32), 'M33 20h23M33 27h42M33 33h32']],
  [
    block.card,
    [box(30, 5, 48, 42), 'M30 24l15-12 11 9 10-6 12 9Z', 'M37 31h30M37 38h19', dot(59, 12, 2)],
  ],
  [
    block.chart,
    [box(26, 27, 10, 14) + box(71, 21, 10, 20), box(41, 17, 10, 24), '', box(56, 9, 10, 32)],
  ],
  [
    block.code,
    ['', 'M60 11l-12 30', 'M41 16 29 26l12 10-3 1-13-11 13-11ZM67 16l12 10-12 10 3 1 13-11-13-11Z'],
  ],
  [block.columns, [box(57, 10, 30, 32), box(21, 10, 30, 32)]],
  [
    block.contentCollection,
    [box(22, 9, 15, 14) + box(22, 29, 15, 14), 'M44 13h26M44 33h26', 'M44 20h41M44 40h41'],
  ],
  [
    block.contentReference,
    [box(22, 10, 45, 32), 'M58 26h24M76 20l7 6-7 6-1-1 5-5-5-5Z', 'M29 18h19M29 25h14M29 32h18'],
  ],
  [block.countdown, [panel, dot(54, 26, 13), '', '', 'M53 17v10l7 3-1 1-8-3V17Z']],
  [block.cover, [...landscape, 'M38 26h32M46 32h16']],
  [block.descriptionItem, ['', box(24, 15, 25, 5), 'M24 28h60M24 35h42']],
  [block.descriptionList, ['', 'M24 8h25M24 30h25', 'M24 15h60M24 21h42M24 37h60M24 43h42']],
  [
    block.diagram,
    [
      box(42, 7, 24, 12),
      box(24, 32, 20, 12),
      'M54 20v6M34 26h40M34 26v6M74 26v6',
      box(64, 32, 20, 12),
    ],
  ],
  [block.dialog, [panel, box(38, 14, 32, 24), '', '', 'M44 21h19M44 27h13M57 33h7']],
  [block.divider, ['', 'M20 26h68', '', dot(54, 26, 3)]],
  [
    block.drawing,
    ['', 'M28 37c15 9 26-9 37 0t16-1q-5 10-16 3t-20 0q-12 5-17-2ZM32 33l2-9L53 5l7 7-19 19Z'],
  ],
  [block.embed, [panel, 'M39 17 28 26l11 9M69 17l11 9-11 9', '', box(47, 19, 14, 14)]],
  [
    block.gallery,
    [
      box(21, 10, 41, 32) + box(68, 10, 19, 13) + box(68, 29, 19, 13),
      'M21 42l15-16 9 8 8-5 9 13Z',
      '',
      dot(47, 21, 3),
    ],
  ],
  [
    block.grid,
    [box(21, 29, 30, 13) + box(57, 10, 30, 13) + box(57, 29, 30, 13), box(21, 10, 30, 13)],
  ],
  [block.heading, ['', box(22, 18, 49, 9), 'M22 34h65']],
  [block.icon, ['', 'M54 7l6 12 14 2-10 10 2 13-12-6-12 6 2-13-10-10 14-2Z']],
  [block.image, landscape],
  [block.label, ['M26 16h42l12 10-12 10H26Z', 'M34 26h22', '', dot(67, 26, 2)]],
  [block.math, ['', 'M39 12h30v3H45l11 11-11 11h24v3H39v-3l12-11-12-11Z']],
  [block.money, [box(23, 10, 62, 32), dot(54, 26, 10), '', dot(33, 26, 2) + dot(75, 26, 2)]],
  [block.navigation, [box(16, 16, 76, 20), 'M41 26h10M58 26h10M75 26h10', '', dot(27, 26, 4)]],
  [block.navigationItem, ['', 'M30 26h34M30 34h34', 'M72 23l5 6 5-6Z']],
  [block.notice, [panel, 'M43 22h32M43 30h22', '', dot(32, 26, 6), 'M32 23v3M32 29h0']],
  [block.popover, ['M29 8h50v21H60l-6 6-6-6H29Z', 'M44 42h20', 'M37 16h34M37 22h21']],
  [block.progress, [box(20, 22, 68, 8), box(20, 22, 42, 8), '', dot(62, 26, 6)]],
  [block.richText, ['', 'M23 13h45', 'M23 22h62M23 30h62M23 38h34']],
  [block.search, [box(19, 14, 70, 24), dot(32, 25, 5), 'M36 29l4 4M47 26h30', '', dot(32, 25, 2)]],
  [block.section, [panel, box(28, 16, 52, 20)]],
  [block.stack, [box(21, 22, 66, 8) + box(21, 35, 66, 8), box(21, 9, 66, 8)]],
  [block.spinner, [dot(54, 26, 16), 'M54 10a16 16 0 0 1 16 16H54Z', '', '', dot(54, 26, 10)]],
  [block.tab, [panel, box(21, 10, 23, 7), 'M28 26h48M28 33h29']],
  [block.table, [panel, box(21, 10, 66, 8), '', '', 'M21 20h66M21 31h66M43 10v32M65 10v32']],
  [block.tabs, [panel, box(21, 10, 20, 8), 'M47 14h14M68 14h14M28 26h48M28 33h29']],
  [block.video, [panel, dot(54, 26, 11), '', '', 'M51 21v10l8-5Z']],
]);

const patterns = new Map<string, Sketch>([
  ['studio.pattern/article', ['', box(27, 12, 89, 9), 'M27 32h155M27 41h155M27 50h155M27 59h91']],
  [
    'studio.pattern/collection-index',
    [
      box(25, 24, 33, 16) + box(25, 46, 33, 16),
      box(25, 9, 64, 6),
      'M67 29h69M67 36h117M67 51h69M67 58h117',
    ],
  ],
  [
    'studio.pattern/document-header',
    [box(26, 14, 56, 44), box(98, 31, 86, 10), 'M26 58l23-21 33 21Z', dot(65, 26, 4)],
  ],
  [
    'studio.pattern/faq',
    [box(23, 11, 164, 50), box(32, 19, 83, 6), 'M32 36h133M32 45h147M32 54h94', 'M165 22h12'],
  ],
  [
    'studio.pattern/feature-grid',
    [
      box(19, 13, 52, 46) + box(79, 13, 52, 46) + box(139, 13, 52, 46),
      'M29 40h32M89 40h32M149 40h32',
      '',
      dot(45, 27, 5) + dot(105, 27, 5) + dot(165, 27, 5),
    ],
  ],
  [
    'studio.pattern/hero',
    [box(10, 5, 190, 62), box(46, 15, 118, 10) + box(80, 46, 50, 12), 'M67 35h76', '', 'M92 52h26'],
  ],
  [
    'studio.pattern/media-gallery',
    [
      box(16, 8, 100, 56) + box(124, 8, 70, 24) + box(124, 40, 70, 24),
      'M16 64l41-34 24 20 11-8 24 22Z',
      'M124 32l39-16 31 16ZM124 64l24-17 46 17Z',
      dot(77, 22, 5),
    ],
  ],
  [
    'studio.pattern/pricing',
    [box(55, 5, 100, 62), box(77, 47, 56, 12), 'M88 16h34M82 27h46v9H82Z', '', 'M90 53h30'],
  ],
  [
    'studio.pattern/product',
    [
      box(19, 9, 78, 54),
      box(108, 14, 57, 8) + 'M19 63l32-28 46 28Z',
      'M108 32h82M108 40h55',
      dot(73, 26, 5) + box(108, 51, 33, 6),
    ],
  ],
  [
    'studio.pattern/tabbed-content',
    [
      box(21, 25, 168, 38) + box(78, 9, 50, 16),
      box(21, 9, 50, 16),
      'M90 17h26M31 36h144M31 45h144M31 54h94',
      '',
      'M33 17h26',
    ],
  ],
]);

function preview(layers: Sketch, viewBox = '0 0 108 52'): TemplateResult {
  return html`<svg
    class="block-symbol"
    aria-hidden="true"
    focusable="false"
    viewBox=${viewBox}
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    ${layers.map((d, index) => (d ? svg`<path fill=${colors[index]} stroke=${colors[index]} d=${d}></path>` : null))}
  </svg>`;
}

export function renderBlockPreview(id: string): TemplateResult {
  return preview(blocks.get(id) ?? fallback);
}

export function renderPatternPreview(id: string): TemplateResult {
  const layers = patterns.get(id);
  return layers ? preview(layers, '0 0 210 72') : preview(fallback);
}

export function renderColumnsPreview(count: number): TemplateResult {
  const width = 72 / count;
  return preview([
    Array.from({ length: count }, (_, i) => box(21 + i * width, 10, width - 6, 32)).join(''),
    'M21 10h66',
  ]);
}
