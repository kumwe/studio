import { css, type CSSResult } from 'lit';

/** Browser chrome only. No workspace measurement becomes authored document data. */
export const canvasWorkspaceStyles: CSSResult = css`
  :host {
    container: studio-workspace / inline-size;
    min-inline-size: 0;
    --studio-border: #dfe3eb;
    --studio-panel: #ffffff;
    --studio-primary: #3157d5;
    --studio-muted: #596579;
    --studio-panel-width: clamp(22rem, 31cqi, 31.25rem);
  }

  /* The library shares the first column with the outline. The inspector
     takes over that same space while the page remains mounted. */
  .workspace {
    background: #eef1f6;
    position: relative;
    block-size: var(--studio-workspace-height, clamp(32rem, 74vh, 62rem));
    grid-template-columns: var(--studio-panel-width) minmax(0, 1fr);
    grid-template-rows: 0 minmax(8rem, 1fr) minmax(10rem, 1fr) auto auto;
    min-block-size: 28rem;
    overflow: hidden;
  }

  .workspace[data-library='open'] {
    grid-template-rows: minmax(8rem, 0.9fr) minmax(8rem, 1.1fr) minmax(10rem, 0.8fr) auto auto;
  }

  .panel,
  .canvas {
    box-sizing: border-box;
    min-block-size: 0;
    padding: 0.875rem;
  }

  .library {
    border-block: 1px solid var(--studio-border);
    grid-column: 1;
    grid-row: 1;
    overflow: auto;
    scrollbar-gutter: stable;
    padding-block-start: 0;
  }

  .outline {
    grid-column: 1;
    grid-row: 2;
    overflow: auto;
    scrollbar-gutter: stable;
  }

  .outline:focus-visible {
    outline: 0.1875rem solid var(--studio-primary);
    outline-offset: -0.1875rem;
  }

  .canvas {
    background: #eef1f6;
    display: flex;
    flex-direction: column;
    grid-column: 2;
    grid-row: 1 / 4;
    scroll-padding-block-start: 3.5rem;
    overflow: auto;
    padding: 0;
    scrollbar-gutter: stable;
  }

  .inspector {
    grid-column: 1;
    grid-row: 3;
    overflow: auto;
    scrollbar-gutter: stable;
  }

  .pane-switcher {
    display: none;
  }

  /* The command palette is a workspace-level layer: Ctrl+K reaches it from
     any pane, and it never depends on the canvas pane being visible. */
  .command-palette {
    align-self: start;
    box-shadow: 0 0.5rem 2rem #18202a26;
    grid-column: 1 / -1;
    grid-row: 1 / -1;
    inline-size: min(100% - 2rem, 36rem);
    justify-self: center;
    margin: 3rem 1rem 0;
    max-block-size: calc(100% - 4rem);
    overflow: auto;
    position: relative;
    z-index: 3;
  }

  .carry-label {
    position: absolute;
    inset: 0;
    z-index: 4;
    pointer-events: none;
    fill: #253b83;
    font-size: 0.8125rem;
    font-weight: 550;
  }
  .carry-label text {
    fill: white;
  }
  .outline-keys {
    font-size: 0.75rem;
    color: var(--studio-muted);
    margin-block: 0.375rem;
  }
  summary {
    min-block-size: 1.5rem;
    line-height: 1.5rem;
    cursor: pointer;
  }

  .library-tools {
    position: sticky;
    inset-block-start: 0;
    padding-block: 0.75rem 0.5rem;
    background: var(--studio-panel);
    z-index: 1;
  }

  .library-filters {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
  }

  .library-filters button {
    font-size: 0.75rem;
    font-weight: 550;
    padding: 0.3rem 0.375rem;
    min-block-size: 1.9rem;
    border-color: transparent;
    flex: 1 0 auto;
    text-align: center;
  }

  .library-filters button[aria-pressed='true'] {
    color: var(--studio-primary);
    background: color-mix(in srgb, var(--studio-primary), transparent 91%);
    box-shadow: none;
  }

  .library-guide {
    margin: 0 0 0.625rem;
    font-size: 0.75rem;
  }

  .palette button:not(:disabled),
  .preview-canvas-overlay[data-interactive='true'] .preview-canvas-region {
    cursor: grab;
  }

  .palette button:active:not(:disabled),
  .preview-canvas-overlay[data-interactive='true'] .preview-canvas-region:active {
    cursor: grabbing;
  }

  .library-search {
    display: grid;
    font-size: 0.8125rem;
    gap: 0.375rem;
    margin-block-end: 0.5rem;
  }

  .library-search input {
    border: 1px solid var(--studio-border);
    border-radius: 0.375rem;
    box-sizing: border-box;
    font: inherit;
    inline-size: 100%;
    min-inline-size: 0;
    padding: 0.625rem;
  }

  .palette {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.5rem;
  }

  .palette button {
    align-items: center;
    block-size: 100%;
    display: flex;
    flex-direction: column;
    font-size: 0.8125rem;
    scroll-margin-block-start: 7rem;
    user-select: none;
    gap: 0.25rem;
    inline-size: 100%;
    justify-content: center;
    min-block-size: 4.5rem;
    overflow-wrap: break-word;
    padding: 0.5rem 0.375rem;
    border-radius: 0.6rem;
    background: var(--studio-panel);
    font-weight: 550;
    text-align: center;
  }

  .palette button:hover:not(:disabled) {
    background: #f2f5ff;
    border-color: var(--studio-primary);
  }

  .block-symbol {
    inline-size: 100%;
    block-size: 2.625rem;
    pointer-events: none;
    display: block;
  }
  .pattern-palette .block-symbol {
    block-size: 4.25rem;
  }
  .palette button:hover:not(:disabled),
  .canvas-starters button:hover:not(:disabled) {
    border-color: var(--studio-primary);
    box-shadow: 0 2px 5px #2437691a;
  }

  .pattern-heading {
    margin-block-start: 1.25rem;
  }

  .pattern-palette {
    grid-template-columns: minmax(0, 1fr);
  }

  .studio-rich-text-strict-surface [role='toolbar'],
  .studio-rich-text-strict-toolbar > span {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
    margin-block-end: 0.375rem;
    font-size: 0.8125rem;
  }

  .studio-rich-text-strict-toolbar > span {
    flex: auto;
    min-inline-size: 0;
    margin: 0;
  }
  .studio-rich-text-strict-surface > details {
    color: var(--studio-muted);
    margin-block-start: 0.375rem;
    font-size: 0.8125rem;
  }
  .studio-rich-text-strict-block-controls,
  .studio-rich-text-strict-insert {
    justify-content: end;
    margin-block: 0.375rem;
  }

  .studio-rich-text-strict-surface :is([role='toolbar'] button, [role='toolbar'] select) {
    min-inline-size: 2rem;
    min-block-size: 2rem;
    padding: 0.25rem 0.375rem;
    font-size: inherit;
    text-align: center;
    max-inline-size: 100%;
  }

  .studio-rich-text-strict-surface [role='toolbar'] select {
    flex: auto;
    text-transform: capitalize;
  }
  .studio-rich-text-strict-toolbar > button[data-format] {
    background: none;
    border-color: transparent;
  }
  .studio-rich-text-strict-toolbar button:hover {
    color: var(--studio-primary);
  }

  .studio-rich-text-strict-toolbar [data-format='bold'] {
    font-weight: 650;
  }
  .studio-rich-text-strict-toolbar [data-format='italic'] {
    font-style: italic;
  }
  .studio-rich-text-strict-toolbar [data-format='strike'] {
    text-decoration: line-through;
  }

  .studio-rich-text-strict-blocks .studio-rich-text-field[contenteditable='true'] {
    padding: 0.625rem;
    border: 1px solid var(--studio-border);
    border-radius: 0.375rem;
    min-block-size: 2.5rem;
    overflow-wrap: anywhere;
    white-space: pre-wrap;
  }

  .selection-actions {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.375rem;
    margin-block: 1rem;
  }
  .selection-actions button,
  .page-actions button {
    font-size: 0.8125rem;
    padding: 0.375rem 0.5rem;
    text-align: center;
    overflow-wrap: anywhere;
  }
  .selection-actions .outline-delete {
    color: #ad233b;
  }
  .selection-actions button:hover:not(:disabled),
  .canvas-edit-block:hover {
    border-color: var(--studio-primary);
  }
  .selection-actions .outline-move-up::before {
    content: '↑ ' / '';
  }
  .selection-actions .outline-move-down::before {
    content: '↓ ' / '';
  }
  .inspector-sizing,
  .inspector-advanced {
    font-size: 0.8125rem;
    border-block-start: 1px solid var(--studio-border);
    padding-block-start: 0.75rem;
  }
  .inspector-sizing summary {
    font-weight: 550;
  }
  .inspector-sizing .inspector-layout > h3 {
    display: none;
  }
  .inspector input:not([type='checkbox'], [type='radio'], [type='file']),
  .inspector select,
  .inspector textarea {
    padding: 0.5rem;
    border: 1px solid var(--studio-border);
    border-radius: 0.375rem;
    font: inherit;
    color: inherit;
  }

  .local-canvas-region .preview-status,
  .page-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }

  .page-actions .canvas-add-end,
  .canvas-add-zone .canvas-add-page {
    border-color: transparent;
    background: var(--studio-primary);
    color: white;
    font-weight: 550;
  }
  .local-canvas-region .preview-stage[hidden] {
    display: none;
  }
  .local-canvas-region .preview-stage:has(> .canvas-add-zone) {
    background: var(--studio-panel);
    display: grid;
    align-content: start;
  }
  .local-canvas-region .preview-stage:has(> .canvas-add-zone) .local-canvas-host {
    grid-area: 1 / 1;
    visibility: hidden;
  }
  .local-canvas-region .canvas-add-zone {
    grid-area: 1 / 1;
    z-index: 2;
    align-self: center;
    pointer-events: none;
    border-width: 1px;
    padding: 1.25rem 0.75rem;
    font-size: 0.875rem;
  }
  .canvas-add-zone button {
    pointer-events: auto;
  }
  .canvas-add-zone h2 {
    font-size: 1.125rem;
    text-transform: none;
    letter-spacing: normal;
  }
  .canvas-starters {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 8rem), 1fr));
    gap: 0.75rem;
    max-inline-size: 36rem;
    margin-inline: auto;
  }
  .local-canvas-region > .canvas-add-zone .canvas-starters {
    max-inline-size: 46rem;
  }
  .canvas-starters button {
    display: grid;
    justify-items: center;
    text-align: center;
    font-size: 0.8125rem;
    gap: 0.375rem;
  }
  .canvas-starters .block-symbol {
    block-size: 3.5rem;
  }

  .canvas-toolbar {
    align-items: center;
    background: white;
    border-block-end: 1px solid var(--studio-border);
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    inset-block-start: 0;
    justify-content: space-between;
    margin: 0;
    padding: 0.5rem 0.75rem;
    position: sticky;
    z-index: 2;
  }

  .canvas-toolbar :is(.toolbar, .viewport-switcher, .command-palette-toggle) {
    margin: 0;
  }

  .canvas-toolbar button {
    font-size: 0.8125rem;
  }

  .preview-region {
    background: transparent;
    border: 0;
    margin: 0;
    padding: 0;
  }

  .canvas-add-zone {
    border: 2px dashed var(--studio-primary);
    border-radius: 0.5rem;
    margin: 0.75rem;
    padding: 1rem;
    text-align: center;
  }

  .add-glyph {
    margin-inline-end: 0.25rem;
  }

  .outline-level-add {
    margin-block-start: 0.5rem;
  }

  .library-destination {
    border: 1px dashed var(--studio-primary);
    font-size: 0.8125rem;
    overflow-wrap: anywhere;
    padding: 0.375rem 0.5rem;
  }

  .canvas-add-zones {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
    padding: 0.5rem 0.75rem;
  }

  .preview-canvas-add-zone :is(rect, text) {
    pointer-events: none;
  }

  .preview-canvas-add-zone :is(rect, circle) {
    stroke: var(--studio-primary);
    stroke-width: 2;
    vector-effect: non-scaling-stroke;
  }

  .preview-canvas-add-zone rect {
    fill: color-mix(in srgb, var(--studio-primary), transparent 94%);
    stroke-dasharray: 6 4;
  }

  .preview-canvas-add-zone circle {
    cursor: pointer;
    fill: white;
  }

  .preview-canvas-add-zone text {
    dominant-baseline: central;
    fill: var(--studio-primary);
    font-size: 1.25rem;
    text-anchor: middle;
  }

  .preview-status {
    font-size: 0.75rem;
  }

  .preview-stage {
    background: white;
    border: 0;
    box-shadow: none;
    min-block-size: 20rem;
  }

  .outline .tree {
    gap: 0.25rem;
  }

  .outline-entry {
    font-size: 0.8125rem;
    inline-size: 100%;
  }

  .node-children {
    margin-inline-start: 0.25rem;
    padding-inline-start: 0.5rem;
  }

  .outline-slot-label {
    color: var(--studio-muted);
    font-size: 0.75rem;
  }

  .inspector-slot {
    display: block;
    min-inline-size: 0;
  }

  .inspector-default[hidden] {
    display: none;
  }

  .scalar-control {
    display: grid;
    font-size: 0.8125rem;
    gap: 0.375rem;
    margin-block-end: 0.875rem;
  }
  .scalar-control :is(input, select, textarea) {
    box-sizing: border-box;
    inline-size: 100%;
    max-inline-size: 100%;
    min-inline-size: 0;
  }
  .scalar-checkbox {
    display: flex;
    align-items: center;
  }
  .scalar-checkbox input {
    inline-size: 1.125rem;
    block-size: 1.125rem;
    flex: 0 0 auto;
  }
  .scalar-control [aria-invalid='true'] {
    border-color: #a32929;
  }

  .inspector-selection {
    font-size: 1rem;
    margin: 0 0 0.75rem;
  }

  /* The selection path sits under the details header, above the sections. */
  .inspector .breadcrumb ol {
    margin: 0 0 0.75rem;
  }

  .inspector-advanced {
    border-block-start: 1px solid var(--studio-border);
    margin-block-start: 1rem;
    padding-block-start: 0.75rem;
  }

  .inspector-advanced > summary {
    cursor: pointer;
    font-size: 0.8125rem;
    font-weight: 550;
    margin-block-end: 0.75rem;
  }

  .diagnostics {
    grid-column: 1 / -1;
    grid-row: 4;
    max-block-size: 8rem;
    overflow: auto;
    padding-block: 0.5rem;
  }

  .diagnostics[data-empty='true'] {
    display: none;
  }

  .statusbar {
    background: white;
    font-size: 0.75rem;
    grid-column: 1 / -1;
    grid-row: 5;
    min-block-size: 2rem;
    padding: 0.375rem 0.875rem;
  }

  .workspace[data-contextual='true'] > .statusbar {
    display: none;
  }

  /* The closed disclosure hides the palette only at wide widths; the narrow
     Blocks sheet always shows it, so the landmark survives every sheet path. */
  @container studio-workspace (width >= 56rem) {
    .workspace:is(
      [data-site-panel='website'],
      [data-site-panel='style'],
      [data-site-panel='pages'],
      [data-site-panel='layout'],
      [data-site-panel='settings']
    ) {
      grid-template-columns: 19rem minmax(0, 1fr);
    }
    .library-tap[data-measured='true'] {
      display: none;
    }
    .palette button {
      touch-action: none;
    }
    .workspace[data-library='closed'] > .library {
      display: none;
    }

    /* One layer at a time: the structure view (outline and its disclosure)
       or the details view (inspector). Hidden regions keep their DOM, so
       imperatively mounted authoring controls keep their holders; the row
       tracks collapse because a hidden grid item does not shrink minmax(). */
    .workspace[data-panel-view='structure'] > .inspector,
    .workspace[data-panel-view='details'] > .outline,
    .workspace[data-panel-view='details'] > .library {
      display: none;
    }

    .workspace[data-panel-view='structure'] {
      grid-template-rows: 0 minmax(8rem, 1fr) 0 auto auto;
    }

    .workspace[data-panel-view='structure'][data-library='open'] {
      grid-template-rows: minmax(12rem, 1fr) clamp(8rem, 29%, 16rem) 0 auto auto;
    }

    .workspace[data-panel-view='details'],
    .workspace[data-panel-view='details'][data-library='open'] {
      grid-template-rows: 0 0 minmax(10rem, 1fr) auto auto;
    }
  }

  @container studio-workspace (width < 56rem) {
    .canvas {
      /* Account for the second row of the sticky toolbar when controls wrap. */
      scroll-padding-block-start: 5.5rem;
    }

    .library-drag,
    .page-guide {
      display: none;
    }
    .palette button:not(:disabled) {
      cursor: pointer;
    }
    .workspace,
    .workspace[data-library='open'] {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: auto minmax(0, 1fr) auto auto;
      min-block-size: 28rem;
    }

    .diagnostics {
      grid-row: 3;
    }

    .statusbar {
      grid-row: 4;
    }

    .pane-switcher {
      background: white;
      display: flex;
      flex-wrap: wrap;
      gap: 0.375rem;
      grid-column: 1;
      grid-row: 1;
      padding: 0.5rem;
    }

    .command-palette {
      grid-column: 1;
      grid-row: 1 / -1;
      margin-block-start: 3.5rem;
    }

    .pane-switcher button {
      flex: 1 1 auto;
      font-size: 0.8125rem;
      text-align: center;
    }

    .library,
    .outline,
    .inspector,
    .canvas {
      grid-column: 1;
      grid-row: 2;
      min-inline-size: 0;
    }

    .workspace:not([data-pane='library']) > .library,
    .workspace:not([data-pane='outline']) > .outline,
    .workspace:not([data-pane='inspector']) > .inspector,
    .workspace:not([data-pane='canvas']) > .canvas {
      display: none;
    }

    .palette {
      grid-template-columns: repeat(auto-fit, minmax(7rem, 1fr));
    }

    .pattern-palette {
      grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
    }
  }
`;
