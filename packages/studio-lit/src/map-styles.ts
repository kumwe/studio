import { css, type CSSResult } from 'lit';

/** Each slot measures its own available space, including nested layouts and narrow sheets. */
export const mapStyles: CSSResult = css`
  .panel-header > h2 {
    margin: 0;
  }

  .add-blocks-toggle,
  .panel-back,
  .outline-whole-tree {
    font-size: 0.8125rem;
  }

  .panel-back-glyph {
    margin-inline-end: 0.25rem;
  }

  /* An opened level lays its header out as two lines: the way back beside
     the disclosure, then the level's name beside the way to the whole tree. */
  .panel-header[data-scope] {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    justify-items: start;
  }

  .panel-header[data-scope] > :is(.add-blocks-toggle, .outline-whole-tree) {
    justify-self: end;
  }

  .outline-scope-heading {
    overflow-wrap: anywhere;
  }

  /* The inset ring is mirrored on the page. The selection bar remains
     visible when a selected row is also hovered. */
  .outline-entry[data-hovered='true'] {
    box-shadow: inset 0 0 0 1px var(--studio-primary);
  }
  .outline-entry[data-hovered='true'][aria-pressed='true'] {
    box-shadow:
      inset 3px 0 var(--studio-primary),
      inset 0 0 0 1px var(--studio-primary);
  }
  .outline-move-destination-label {
    flex-basis: 100%;
    font-size: 0.75rem;
    min-inline-size: 0;
    color: var(--studio-muted);
  }
  .outline-move-destination {
    border: 1px solid var(--studio-border);
    border-radius: 0;
    box-sizing: border-box;
    font: inherit;
    inline-size: 100%;
    min-inline-size: 0;
    color: inherit;
    background: white;
    text-overflow: ellipsis;
    padding: 0.375rem 0.5rem;
  }

  .outline .tree {
    grid-template-columns: minmax(0, 1fr);
    gap: 0;
  }
  .outline > .tree {
    gap: 1.25rem;
    padding-block: 0.5rem;
  }
  .map-slot,
  .map-item {
    container-type: inline-size;
    min-inline-size: 0;
  }
  .map-item {
    display: flex;
    flex-direction: column;
    position: relative;
  }
  .map-slot {
    border: 0;
    margin: 0;
    padding: 0;
  }
  .map-slot .outline-slot-label {
    display: block;
    padding: 0.25rem 0.5rem;
    font-size: 0.6875rem;
    line-height: 1.25;
    overflow-wrap: anywhere;
  }
  .map-slot[data-level='true'] {
    margin-block: 0.875rem;
  }
  .map-slot[data-level='true'] > .outline-slot-label {
    padding: 0.625rem;
    font-size: 0.8125rem;
    font-weight: 550;
  }
  [data-columns='2'] {
    --studio-columns: 2;
  }
  [data-columns='3'] {
    --studio-columns: 3;
  }
  [data-columns='4'] {
    --studio-columns: 4;
  }
  [data-columns='5'] {
    --studio-columns: 5;
  }
  [data-columns='6'] {
    --studio-columns: 6;
  }
  [data-columns='7'] {
    --studio-columns: 7;
  }
  [data-columns='8'] {
    --studio-columns: 8;
  }
  [data-columns='9'] {
    --studio-columns: 9;
  }
  [data-columns='10'] {
    --studio-columns: 10;
  }
  [data-columns='11'] {
    --studio-columns: 11;
  }
  [data-columns='12'] {
    --studio-columns: 12;
  }

  .map-slot > .tree:not([data-columns='1']) {
    grid-template-columns: repeat(var(--studio-columns), minmax(3.75rem, 1fr));
    overflow-x: auto;
    /* Allow the last row's insert button to straddle the edge without clipping. */
    padding-block-end: 0.75rem;
    margin-block-end: -0.75rem;
    row-gap: 0.75rem;
  }
  .map-row {
    position: relative;
    display: flex;
    flex: 1;
  }
  .map-item:has(> .map-slot) > .map-row {
    flex: none;
  }
  .map-slot:has(> .outline-level-add),
  .map-slot .outline-level-add {
    display: flex;
    flex-direction: column;
    flex: 1;
    margin: 0;
  }
  .map-slot .outline-level-add button {
    flex: 1;
  }
  .map-row > .outline-entry {
    background: #f1f2f4;
    border: 1px solid white;
    border-radius: 0;
    color: #49505a;
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.375rem;
    padding: 0.375rem 1.75rem;
    min-block-size: 3rem;
    min-inline-size: 0;
    line-height: 1.35;
    font-size: 0.8125rem;
    text-align: center;
    scroll-margin-block-start: 6rem;
  }
  .map-row .outline-entry:has(.map-handle) {
    cursor: grab;
  }
  .map-row .outline-entry[data-carrying] {
    cursor: grabbing;
    opacity: 0.55;
  }
  .map-row .map-handle {
    position: absolute;
    inset-inline-start: 0;
    inset-block: 0;
    display: grid;
    place-items: center;
    inline-size: 1.5rem;
    touch-action: none;
    visibility: hidden;
    pointer-events: none;
  }
  .map-handle::before {
    content: '';
    inline-size: 10px;
    block-size: 15px;
    background: radial-gradient(circle, currentColor 1.1px, transparent 1.5px) 0 0 / 5px 5px;
  }
  @media (forced-colors: active) {
    .map-handle::before {
      forced-color-adjust: none;
      color: ButtonText;
    }
  }
  /* Only a visible grip claims a touch gesture. A mouse can drag the entire row. */
  .map-row:hover > .outline-entry .map-handle,
  .map-row .outline-entry[data-carrying] .map-handle,
  .outline:not(:has(.map-row:hover)) .outline-entry:focus-visible .map-handle {
    visibility: visible;
    pointer-events: auto;
  }
  @media (any-pointer: coarse) {
    .outline:not(:has(.map-row:hover, .outline-entry:focus-visible))
      .outline-entry[aria-pressed='true']
      .map-handle {
      visibility: visible;
      pointer-events: auto;
    }
  }
  .outline
    .map-row
    > .outline-entry:is([data-hovered='true'], :focus-visible, [aria-pressed='true']) {
    border-color: var(--studio-primary);
    color: var(--studio-primary);
    background: color-mix(in srgb, var(--studio-primary) 6%, white);
  }
  .map-row .builder-icon,
  .outline-controls .builder-icon {
    flex: none;
    font-size: 1rem;
  }
  .map-link {
    display: flex;
    position: absolute;
    inset-inline-end: 0.375rem;
    inset-block-start: 0.3125rem;
    color: var(--studio-primary);
  }
  .map-link .builder-icon {
    font-size: 0.875rem;
  }
  .map-label,
  .map-caption {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    min-inline-size: 0;
  }
  .map-caption {
    color: var(--studio-muted);
    font-size: 0.75rem;
  }
  .map-row:has(.map-caption) .map-label {
    flex-shrink: 0;
    max-inline-size: 50%;
  }
  /* Layout controls read as labels, not another stack of content tiles. */
  :is([data-section='true'], [data-columns-block]) > .map-row > .outline-entry,
  .map-row > .outline-entry[aria-label] {
    min-block-size: 2.25rem;
    font-size: 0.75rem;
    background: none;
    border-color: transparent;
    padding-block: 0.125rem;
  }
  [data-section='true'] > .map-row > .outline-entry {
    justify-content: start;
    padding-inline: 0.375rem min(5rem, 40%);
    font-weight: 550;
    letter-spacing: 0.025em;
    text-transform: uppercase;
  }
  [data-section='true'] > .map-row .map-handle {
    inset-inline: auto 3.125rem;
  }
  [data-section='true'] > .map-row .map-caption {
    color: inherit;
  }
  [data-section='true'] > .map-row .outline-entry > .builder-icon,
  .map-row > .outline-entry[aria-label] > .builder-icon {
    display: none;
  }
  .map-row .unresolved {
    overflow-wrap: anywhere;
    min-inline-size: 0;
  }
  .map-shortcuts,
  .map-row .map-after {
    position: absolute;
    background: white;
    border: 1px solid var(--studio-border);
    z-index: 1;
  }
  .map-shortcuts {
    display: flex;
    inset-block-start: 0;
    inset-inline-end: 0;
  }
  .map-row .map-after {
    border-radius: 100%;
    inset-block-end: -0.75rem;
    inset-inline-start: calc(50% - 0.75rem);
    color: var(--studio-primary);
  }
  .map-shortcuts button,
  .map-row .map-after,
  .outline-controls button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.25rem;
    min-block-size: 1.5rem;
    min-inline-size: 1.5rem;
    padding: 0.1875rem;
    font-size: 0.75rem;
  }
  .map-shortcuts button,
  .outline-controls button {
    border-color: transparent;
  }
  .map-row .map-after .add-glyph,
  .outline-controls .add-glyph {
    margin: 0;
    line-height: 1;
    font-size: 1rem;
  }
  .map-shortcuts button:hover,
  .map-row .map-after:hover,
  .outline-controls button:enabled:hover {
    color: var(--studio-primary);
    border-color: currentColor;
  }
  .map-row:not(:hover, :focus-within) :is(.map-after, .map-shortcuts) {
    display: none;
  }

  /* Keep the complete command set at the selected row. Names stay in the
     accessibility tree when a narrow column only has room for the icons. */
  .outline-controls {
    display: flex;
    flex-wrap: wrap;
    background: white;
    align-items: center;
    gap: 0.125rem;
    margin: 0;
    padding: 0.25rem;
    border-block-end: 1px solid var(--studio-border);
  }
  .outline-controls .outline-edit {
    color: var(--studio-primary);
  }
  .map-inserts {
    flex-basis: 100%;
    min-inline-size: 0;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem;
  }
  .outline-controls .outline-delete:hover:enabled {
    color: #b91c1c;
  }
  .outline-controls :is(.outline-add-before, .outline-add-after, .outline-add-into) {
    color: var(--studio-primary);
    flex-wrap: wrap;
    overflow-wrap: anywhere;
    max-inline-size: 100%;
  }
  [data-section='true'] > .map-row:has(.map-caption) .map-label,
  .outline-controls
    :is(.outline-move-up, .outline-move-down, .outline-duplicate, .outline-delete)
    .action-label,
  .map-slot[data-simple='true'] > .outline-slot-label,
  .map-row .map-after .add-label,
  .map-add-empty .add-label {
    position: absolute;
    clip-path: inset(50%);
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    white-space: nowrap;
  }
  .outline .outline-level-add button {
    inline-size: 100%;
    min-block-size: 2.75rem;
    color: var(--studio-primary);
    text-align: center;
    border-radius: 0;
    border-color: transparent;
    overflow-wrap: anywhere;
  }
  .outline .outline-level-add button:enabled:hover {
    border-color: var(--studio-primary);
  }
  .outline-level-add .map-add-empty .add-glyph {
    margin: 0;
    font-size: 1.375rem;
    line-height: 1;
  }
  @container (max-width: 15rem) {
    [data-section='false'] > .map-row .map-caption {
      display: none;
    }
    .map-row:has(.map-caption) .map-label {
      flex-shrink: 1;
      max-inline-size: 100%;
    }
    .map-row .map-duplicate {
      display: none;
    }
    .outline-controls .action-label,
    .outline-controls :is(.outline-add-before, .outline-add-after) .add-label {
      position: absolute;
      clip-path: inset(50%);
      inline-size: 1px;
      block-size: 1px;
      overflow: hidden;
      white-space: nowrap;
    }
    .outline-controls .outline-add-before::after {
      content: '↑';
    }
    .outline-controls .outline-add-after::after {
      content: '↓';
    }
  }
  /* Keep each section's title at the top. Scoped views keep the item captions. */
  [data-section='true'] [data-section='false'] > .map-row .map-caption {
    display: none;
  }
  @container (max-width: 11rem) {
    .map-row .map-label {
      white-space: normal;
      text-wrap: balance;
      overflow-wrap: anywhere;
    }
    .map-item > .outline-controls {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(max(1.5rem, 30%), 1fr));
      padding-inline: 0;
    }
    .outline-controls > .map-inserts,
    .outline-controls > .outline-move-destination-label {
      grid-column: 1 / -1;
      justify-content: center;
    }
  }
  @container (max-width: 8.5rem) {
    .map-row .outline-entry {
      flex-direction: column;
      gap: 0.1875rem;
      padding: 0.5625rem 0.25rem;
      font-size: 0.75rem;
    }
    .map-row .map-label {
      max-inline-size: 100%;
    }
    .map-row .map-handle {
      inset-block-end: auto;
      block-size: 1.5rem;
    }
    .map-slot .outline-slot-label {
      text-align: center;
      padding-inline: 0.0625rem;
    }
  }
  @container (max-width: 7rem) {
    .map-row > .outline-entry[aria-label] {
      min-block-size: 3.25rem;
      padding-block-start: 1.375rem;
    }
  }
  .map-item[data-drop='before']::before,
  .map-item[data-drop='after']::after {
    content: '';
    pointer-events: none;
    position: absolute;
    z-index: 1;
    inset-inline: 0;
    border-block-start: 0.1875rem solid var(--studio-primary);
  }
  .map-item[data-drop='before']::before {
    inset-block-start: 0;
  }
  .map-item[data-drop='after']::after {
    inset-block-end: 0;
  }
  .map-slot[data-drop='inside'] {
    outline: 0.125rem dashed var(--studio-primary);
  }
`;
