import { CORE_PRODUCTION_BLOCK_TYPES as block } from '@kumwe/studio-core';
import { svg, type TemplateResult } from 'lit';

const frame = 'M2 4h20v16H2Z';
const dot = 'a.7 .7 0 1 1 1.4 0a.7 .7 0 1 1-1.4 0Z';
const search = 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6';
const fallback = 'M12 2l9 5v10l-9 5-9-5V7Zm-9 5 9 5 9-5M12 12v10';

// Match only exact identifiers. Contributions can never supply SVG or path data.
const paths = new Map<string, string>([
  [block.accordion, 'M2 3h20v7H2ZM2 14h20v7H2ZM6 6.5h5M16 6l1 1 1-1M6 17.5h5M16 17l1 1 1-1'],
  [block.accordionItem, frame + 'M2 10h20M6 7h5M16 7h2M6 14h12M6 17h7'],
  [block.article, 'M4 2h16v20H4ZM8 6h5M8 10h8M8 14h8M8 18h5'],
  [
    block.attachment,
    'M20 11 11 20a5.7 5.7 0 0 1-8-8l9-9a4 4 0 0 1 5.6 5.6l-9 9a2.1 2.1 0 0 1-3-3L14 6',
  ],
  [block.audio, 'M2 10v4M6 6v12M10 3v18M14 8v8M18 5v14M22 10v4'],
  [block.badge, 'M8 6h8a6 6 0 0 1 0 12H8A6 6 0 0 1 8 6ZM7 12h.2M11 12h6'],
  [block.callToAction, 'M2 6h20v12H2ZM6 12h11M14 9l3 3-3 3'],
  [block.callout, frame + 'M6 4v16M10 9h5M10 13h8M10 16h6'],
  [block.card, 'M4 2h16v20H4ZM4 12h16M4 12l5-5 4 4 3-2 4 3M8 15.5h8M8 19h5'],
  [block.chart, 'M3 21V11h4v10ZM10 21V3h4v18ZM17 21V7h4v14Z'],
  [block.code, 'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16'],
  [block.columns, 'M2 4h8v16H2ZM14 4h8v16h-8Z'],
  [block.contentCollection, 'M2 4h6v6H2ZM2 14h6v6H2ZM12 5h7M12 9h10M12 15h7M12 19h10'],
  [block.contentReference, 'M16 7V3H3v18h13v-4M7 7h4M7 17h3M10 12h12M19 9l3 3-3 3'],
  [
    block.countdown,
    'M20.5 13a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0ZM10 2h4M12 2v2.5M12 8v5l3 2M18 7l2-2',
  ],
  [block.cover, frame + 'M2 17l4-4 4 4M12 20l6-6 4 4M8 9h8'],
  [block.descriptionItem, 'M3 6h8M6 12h15M6 17h10'],
  [block.descriptionList, 'M2 3h8M6 7h16M6 10h11M2 14h8M6 18h16M6 21h11'],
  [block.diagram, 'M8 2h8v6H8ZM2 16h7v6H2ZM15 16h7v6h-7ZM12 8v4M5.5 16v-4h13v4'],
  [block.dialog, frame + 'M6 8h12v8H6ZM9 11h5M13 14h2'],
  [block.divider, 'M2 12h7M15 12h7M12 9l3 3-3 3-3-3Z'],
  [block.drawing, 'M3 16l1-4 9-9a2.8 2.8 0 0 1 4 4l-9 9-5 1ZM10 6l4 4M3 21c7-5 10 3 18-3'],
  [block.embed, frame + 'M10 9l-4 3 4 3M14 9l4 3-4 3'],
  [block.gallery, 'M2 4h12v16H2ZM17 4h5v6h-5ZM17 14h5v6h-5ZM2 17l5-5 7 7M10 8h.2'],
  [block.grid, 'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z'],
  [block.heading, 'M5 5h4M7 5v14M5 19h4M15 5h4M17 5v14M15 19h4M7 12h10'],
  [block.icon, 'M12 2l3 6.5 7 1-5 5 1 7-6-3.5-6 3.5 1-7-5-5 7-1Z'],
  [block.image, frame + 'M2 17l6-6 6 6M12 15l5-5 5 5M14 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z'],
  [block.label, 'M2 5h12l8 7-8 7H2ZM8 12a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0Z'],
  [block.math, 'M19 7V4H5l8 8-8 8h14v-3'],
  [block.money, 'M2 5h20v14H2ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM5 12h.2M19 12h.2'],
  [block.navigation, 'M2 7h20v10H2ZM5 11h2v2H5ZM11 12h3M17 12h2'],
  [block.navigationItem, 'M3 11h10M3 15h10M16 10l2.5 3 2.5-3'],
  [block.notice, 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v6M12 17v-.2'],
  [block.popover, 'M3 3h18v12h-6l-3 3-3-3H3ZM7 7h10M7 11h6M8 21h8'],
  [block.progress, 'M2 9h20v6H2ZM14 9v6M5 12h6'],
  [block.richText, 'M3 5h14M3 10h18M3 15h18M3 20h10'],
  [block.search, search],
  [block.section, frame + 'M6 8h12v8H6Z'],
  [block.spinner, 'M12 2v4M12 18v4M2 12h4M18 12h4M19 5l-3 3M8 16l-3 3M5 5l3 3'],
  [block.stack, 'M3 3h18v7H3ZM3 14h18v7H3Z'],
  [block.tab, 'M2 4h8v4h12v12H2ZM6 12h12M6 16h7'],
  [block.table, frame + 'M2 9h20M2 14.5h20M9 4v16M15 4v16'],
  [block.tabs, frame + 'M2 9h20M9 4v5M16 4v5M6 13h12M6 17h7'],
  [block.video, frame + 'M10 8v8l6-4Z'],

  ['edit', 'M3 21l1-5L17 3a2.8 2.8 0 0 1 4 4L8 20ZM14 6l4 4'],
  ['duplicate', 'M8 8h13v13H8ZM4 16H3V3h13v1'],
  ['delete', 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7'],
  ['plus', 'M4 12h16M12 4v16'],
  ['up', 'M12 20V4m-6 6 6-6 6 6'],
  ['down', 'M12 4v16m-6-6 6 6 6-6'],
  ['right', 'M4 12h16m-6-6 6 6-6 6'],
  ['left', 'M20 12H4m6-6-6 6 6 6'],
  ['more', `M4 12${dot}M11.3 12${dot}M18.6 12${dot}`],
  ['close', 'M5 5l14 14M19 5 5 19'],
  ['search', search],
  ['desktop', 'M2 4h20v13H2ZM12 17v4M8 21h8'],
  ['tablet', 'M4 2h16v20H4ZM11 19h2'],
  ['mobile', 'M7 3h10v18H7ZM11 18h2'],
  ['laptop', 'M4 5h16v11H4ZM4 16l-2 3h20l-2-3'],
  ['website', 'M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0ZM3 12h18M12 3c-5 4-5 14 0 18 5-4 5-14 0-18Z'],
  ['next', 'M9 6l6 6-6 6'],
  ['library', 'M3 4h5v16H3ZM8 4h5v16H8ZM14 5l4-1 4 15-4 1Z'],
  ['layout', frame + 'M2 9h20M9 9v11'],
  ['layers', 'M12 2l10 5-10 5L2 7ZM2 12l10 5 10-5M2 17l10 5 10-5'],
  ['settings', 'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11M8 4v4h4V4ZM14 10v4h4v-4ZM6 16v4h4v-4Z'],
  ['undo', 'M9 4 3 10l6 6M3 10h10a8 8 0 0 1 8 8v1'],
  ['redo', 'M15 4l6 6-6 6M21 10H11a8 8 0 0 0-8 8v1'],
  ['preview', 'M2 12Q12-3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z'],
  ['collapse', frame + 'M9 4v16M17 9l-3 3 3 3'],
  ['expand', frame + 'M9 4v16M14 9l3 3-3 3'],
  ['check', 'M3 12l6 6L21 6'],
  ['link', 'M9 15l6-6M10 6l2-2a5.7 5.7 0 0 1 8 8l-2 2M14 18l-2 2a5.7 5.7 0 0 1-8-8l2-2'],
  ['page', 'M4 2h10l6 6v14H4ZM14 2v6h6M8 13h8M8 17h5'],
]);

/** Decorative only. The surrounding control owns its localized accessible name. */
export function builderIcon(name: string, variant?: 'block-symbol'): TemplateResult {
  return svg`<svg
    class=${variant ? 'builder-icon block-symbol' : 'builder-icon'}
    aria-hidden="true"
    focusable="false"
    width="1em"
    height="1em"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path d=${paths.get(name) ?? fallback}></path>
  </svg>`;
}
