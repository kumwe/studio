import { css, type CSSResult } from 'lit';

/** Editor chrome stays in the shell, outside the authored page and host preview. */
export const builderStyles: CSSResult = css`
  :host {
    --studio-primary: #0967bd;
    --studio-muted: #536174;
  }
  .builder-icon {
    flex: none;
    pointer-events: none;
    vertical-align: middle;
  }
  .library,
  .library-tools,
  .panel-header,
  .outline,
  .inspector {
    background: #f6f6f6;
  }
  .library,
  .outline,
  .inspector {
    border-block: 0;
    border-inline-start: 0;
    scrollbar-width: thin;
  }
  .outline,
  .inspector {
    padding-inline: clamp(0.75rem, 1.6cqi, 1.625rem);
    scroll-padding-block-start: 4rem;
    padding-block-start: 0;
  }
  .panel-header {
    position: sticky;
    inset-block-start: 0;
    z-index: 2;
    align-items: center;
    display: flex;
    gap: 0.5rem;
    justify-content: space-between;
    padding-block: 0.75rem;
    margin: 0;
  }
  .panel-header button,
  .library-heading button,
  .canvas-toolbar button,
  .selection-actions button {
    align-items: center;
    display: inline-flex;
    gap: 0.4rem;
    justify-content: center;
    line-height: 1.4;
  }
  .panel-header .add-blocks-toggle {
    background: white;
    color: var(--studio-primary);
    border-color: transparent;
    border-radius: 2rem;
    min-block-size: 2.125rem;
  }
  .panel-header .panel-back {
    background: transparent;
    border-color: transparent;
    color: var(--studio-primary);
    padding-inline-start: 0;
  }
  .panel-header .panel-back:hover {
    text-decoration: underline;
  }
  .panel-header .add-blocks-toggle:is(:hover, [aria-expanded='true']) {
    background: var(--studio-primary);
    color: white;
  }
  .breadcrumb[data-single='true'] {
    clip-path: inset(50%);
    position: absolute;
    block-size: 1px;
    inline-size: 1px;
    overflow: hidden;
  }
  .selection-actions .outline-move-up::before,
  .selection-actions .outline-move-down::before {
    content: none;
  }
  .selection-actions .builder-icon,
  .library-heading .builder-icon,
  .panel-header .builder-icon {
    font-size: 1rem;
  }
  .library-heading {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    flex-wrap: wrap;
    padding-block-end: 0.5rem;
  }
  .library-heading h2 {
    margin: 0;
  }
  .library-heading button,
  .canvas-toolbar button {
    background: transparent;
    border-color: transparent;
    padding: 0.375rem;
    min-block-size: 2rem;
    font-size: 0.8125rem;
    color: var(--studio-muted);
  }
  .library-heading .chooser-toggle {
    margin-inline-start: auto;
    color: var(--studio-primary);
  }
  .library-search {
    position: relative;
    display: flex;
    align-items: center;
  }
  .library-search .builder-icon {
    position: absolute;
    inset-inline-start: 0.75rem;
    font-size: 1.125rem;
    color: var(--studio-muted);
  }
  .library-search input {
    padding-inline-start: 2.375rem;
    border-radius: 0;
    font-size: 0.875rem;
    min-block-size: 2.5rem;
  }
  .library-destination {
    margin-block: 0.5rem 0;
    background: #e5f1fd;
    color: #164779;
    font-size: 0.8125rem;
    padding: 0.5rem 0.75rem;
    overflow-wrap: anywhere;
  }
  .library-filters button {
    border-radius: 0;
    background: transparent;
    border-block-end: 2px solid var(--studio-border);
  }
  .library-filters button[aria-pressed='true'] {
    background: transparent;
    border-block-end-color: currentColor;
  }
  .palette button {
    background: transparent;
    border-color: transparent;
    color: #49505a;
    border-radius: 0;
    font-weight: 400;
  }
  .palette button:hover:enabled {
    color: var(--studio-primary);
    border-color: transparent;
    background: #ebedf0;
    box-shadow: none;
  }
  .canvas-toolbar {
    justify-content: flex-start;
    gap: 0.5rem;
    padding-block: 0.375rem;
    min-block-size: 2.375rem;
    flex-shrink: 0;
  }
  .canvas-toolbar .viewport-switcher {
    gap: 0.25rem;
    flex-wrap: wrap;
  }
  .canvas-toolbar .toolbar {
    gap: 0.125rem;
  }
  .canvas-toolbar .command-palette-toggle {
    margin-inline-start: auto;
  }
  .canvas-toolbar .builder-icon {
    font-size: 1.125rem;
  }
  .canvas-toolbar button {
    min-inline-size: 2.125rem;
  }
  .canvas-toolbar button[aria-pressed='true'],
  .canvas-toolbar button:enabled:hover,
  .library-heading button:enabled:hover,
  .library-filters button:hover {
    background: #e4eef9;
    color: #07579e;
  }
  .canvas-toolbar button:disabled {
    opacity: 0.45;
  }
  .preview-canvas-region[data-hovered='true'] {
    fill: transparent;
    stroke: var(--studio-primary);
  }
  .preview-canvas-region[data-selected='true'] {
    fill: #1275e009;
  }
  .canvas-tool-layer {
    position: absolute;
    inset-block-start: 0;
    inset-inline-start: 0;
    pointer-events: none;
    z-index: 1;
  }
  .canvas-tools {
    display: flex;
    align-items: center;
    background: var(--studio-primary);
    color: white;
    border-radius: 0.3125rem;
    pointer-events: auto;
  }
  .canvas-tools button {
    color: inherit;
    background: transparent;
    border: none;
    padding: 0;
    display: grid;
    place-items: center;
    height: 34px;
    width: 35px;
    font-size: 17px;
  }
  .canvas-tools .add-glyph {
    margin: 0;
    font-size: 21px;
  }
  .canvas-tools .add-label {
    display: none;
  }
  .canvas-tools button:focus-visible {
    outline: 2px solid white;
    outline-offset: -3px;
  }
  .canvas-tools button:hover:enabled {
    background: #093f88;
  }
  .canvas-tools button:disabled {
    opacity: 0.5;
  }
  @container studio-workspace (width >= 56rem) {
    .workspace[data-panel-view='structure'][data-library='open']:has(.canvas[data-empty='false']) {
      grid-template-rows: minmax(14rem, 0.85fr) minmax(11rem, 1.15fr) 0 auto auto;
    }
  }
  .command-palette {
    z-index: 7;
  }
  .carry-label {
    z-index: 8;
  }
  .chooser-shade {
    display: none;
  }
  @container studio-workspace (width >= 56rem) {
    .workspace[data-sidebar='hidden'] {
      grid-template-columns: 0 minmax(0, 1fr);
    }
    .workspace[data-sidebar='hidden'] > .panel {
      display: none;
    }
    .workspace[data-chooser='expanded'] .chooser-shade {
      background: #14243852;
      display: block;
      position: absolute;
      inset: 0;
      z-index: 4;
    }
    .workspace[data-chooser='expanded'] > .library {
      position: absolute;
      grid-area: auto;
      inset: 4% max(5%, (100% - 82rem) / 2);
      padding-inline: 2rem;
      border: 0;
      border-radius: 0;
      box-shadow: 0 1.25rem 4rem #11264133;
      z-index: 5;
      scroll-padding-block-start: 11rem;
    }
    /* Keep pointer capture on the same card, exposing the page beneath it. */
    .workspace[data-chooser='expanded'][data-carrying='true'] > :is(.library, .chooser-shade) {
      opacity: 0;
      pointer-events: none;
    }
    .workspace[data-chooser='expanded'] .library-heading {
      padding-block-end: 0.75rem;
    }
    .workspace[data-chooser='expanded'] .library-tools {
      padding-block: 1rem 0.5rem;
      display: grid;
      align-items: center;
      column-gap: 2rem;
      grid-template-columns: minmax(14rem, 1fr) minmax(20rem, 1fr);
    }
    .workspace[data-chooser='expanded'] :is(.library-heading, .library-destination) {
      grid-column: 1 / -1;
    }
    .chooser-count {
      color: var(--studio-muted);
      font-size: 0.8125rem;
      margin-inline-start: 0.625rem;
    }
    .workspace[data-chooser='expanded'] .palette {
      grid-template-columns: repeat(auto-fill, minmax(8.75rem, 1fr));
      gap: 0.5rem;
    }
    .workspace[data-chooser='expanded'] .pattern-palette {
      grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
    }
    .chooser-group {
      grid-column: 1 / -1;
      border-block-end: 1px solid var(--studio-border);
      margin-block: 1rem 0.5rem;
    }
    .chooser-group h3 {
      font-size: 0.8125rem;
      font-weight: 550;
      text-transform: uppercase;
      margin: 0 0 0.625rem;
    }
    .workspace[data-chooser='expanded'] .palette button {
      min-block-size: 6.5rem;
      gap: 0.625rem;
      scroll-margin-block-start: 1rem;
    }

    .palette .builder-icon.block-symbol {
      inline-size: 1.875rem;
      block-size: 1.875rem;
    }
  }
  @container studio-workspace (width < 82rem) {
    .toolbar-label {
      clip-path: inset(50%);
      block-size: 1px;
      inline-size: 1px;
      overflow: hidden;
      position: absolute;
      white-space: nowrap;
    }
  }
  @container studio-workspace (width < 56rem) {
    .canvas-toolbar .sidebar-toggle,
    .library-heading :is(.chooser-toggle, .chooser-close) {
      display: none;
    }
    .library-heading {
      padding-block-end: 0.25rem;
    }
  }
`;
