import { css, type CSSResult } from 'lit';

/** Native disclosures stay operable as an accordion without subgrid support. */
export const inspectorStyles: CSSResult = css`
  .inspector-sections {
    font-size: 0.875rem;
    overflow-wrap: anywhere;
  }

  .inspector-sections > details {
    margin: 0;
    padding: 0;
    border: none;
    min-inline-size: 0;
  }

  .inspector-sections > details > summary {
    border-block-end: 1px solid var(--studio-border);
    color: var(--studio-muted);
    cursor: pointer;
    font-size: 0.8125rem;
    font-weight: 450;
    list-style: none;
    margin: 0 0 1rem;
    padding: 0.625rem 0.125rem calc(0.625rem + 1px);
    text-align: center;
  }

  .inspector-sections > details[open] > summary,
  .inspector-sections > details > summary:hover {
    border-color: var(--studio-primary);
    color: var(--studio-primary);
  }

  .inspector-sections > details > summary:focus-visible {
    outline: 2px solid var(--studio-primary);
    outline-offset: -2px;
  }

  /* Shared rows keep long translations clear of the controls beneath them. */
  @supports (grid-template-columns: subgrid) and selector(details::details-content) {
    .inspector-sections {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .inspector-sections > details {
      display: grid;
      grid-area: 1 / 1 / 3 / -1;
      grid-template-columns: subgrid;
      grid-template-rows: subgrid;
      pointer-events: none;
    }

    .inspector-sections > details > summary {
      grid-row: 1;
      grid-column: 1;
      pointer-events: auto;
    }

    .inspector-sections > .inspector-settings > summary {
      grid-column: 2;
    }

    .inspector-sections > .inspector-advanced > summary {
      grid-column: 3;
    }

    .inspector-sections > details:not([open])::details-content {
      display: none;
    }

    .inspector-sections > details[open]::details-content {
      grid-area: 2 / 1 / 3 / -1;
      min-inline-size: 0;
      pointer-events: auto;
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    .inspector-sections > details[open]::details-content {
      animation: studio-section-in 150ms ease-out;
    }
    @keyframes studio-section-in {
      from {
        opacity: 0.55;
        transform: translateY(0.2rem);
      }
    }
  }

  .inspector-sections .scalar-control > span,
  .inspector-sections dt {
    font-weight: 500;
  }

  .inspector-sections .scalar-control {
    gap: 0.5rem;
    margin-block-end: 1.25rem;
  }

  .inspector-sections .scalar-control:not(.scalar-checkbox) {
    grid-template-columns: minmax(0, 1fr);
  }

  .inspector-sections dd {
    color: var(--studio-muted);
    margin: 0.125rem 0 0.75rem;
  }

  .inspector-items .inspector-rows {
    gap: 0;
    grid-template-columns: minmax(0, 1fr);
  }

  .inspector-items li + li {
    border-block-start: 1px solid var(--studio-border);
  }

  .inspector-items .inspector-item,
  .inspector-content .inspector-dynamic {
    align-items: center;
    background: transparent;
    border: 0;
    border-radius: 0.25rem;
    display: flex;
    gap: 0.5rem;
    inline-size: 100%;
    min-block-size: 2.75rem;
    padding: 0.5rem 0.375rem;
    text-align: start;
  }

  .inspector-items .inspector-item:hover,
  .inspector-content .inspector-dynamic:hover {
    background: color-mix(in srgb, var(--studio-primary) 6%, transparent);
  }

  .inspector-item > span[dir] {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .inspector-item small {
    flex-shrink: 0;
    max-inline-size: 45%;
    color: var(--studio-muted);
    font-size: 0.75rem;
  }

  .inspector-content .inspector-next {
    font-size: 1.25rem;
    line-height: 1;
    margin-inline-start: auto;
  }

  .inspector-next:dir(rtl) {
    transform: scaleX(-1);
  }

  .inspector-content .inspector-dynamic {
    color: var(--studio-primary);
    font-weight: 450;
    margin-block-start: 1rem;
  }

  .inspector-items .inspector-item-add {
    min-block-size: 2.25rem;
  }

  .inspector-items .inspector-item-add:hover {
    border-color: var(--studio-primary);
  }

  .inspector-item > svg {
    flex: none;
    color: var(--studio-primary);
  }

  .inspector-content .text-style-link {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    inline-size: 100%;
    margin: -0.25rem 0 1rem;
    padding: 0.5rem 0.625rem;
    color: var(--studio-primary);
    border: 1px solid color-mix(in srgb, var(--studio-primary) 18%, transparent);
    background: color-mix(in srgb, var(--studio-primary) 4%, transparent);
    text-align: start;
  }

  .text-style-link > span:first-child {
    font:
      1.2rem/1 Georgia,
      serif;
  }

  .inspector-content .text-style-link:hover {
    border-color: var(--studio-primary);
  }

  .text-style {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.625rem;
    font-size: 0.8125rem;
    margin: 0 0 1.125rem;
    padding-block-end: 1.125rem;
    border-block-end: 1px solid var(--studio-border);
  }

  .text-style-header,
  .text-style-parts {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.375rem;
  }

  .text-style h3 {
    margin: 0;
    font-size: 0.9375rem;
    scroll-margin-block-start: 1rem;
  }

  .text-style-header button {
    background: transparent;
    border-color: transparent;
    color: var(--studio-primary);
  }

  .text-style-parts {
    padding: 0.1875rem;
    background: color-mix(in srgb, var(--studio-primary) 6%, transparent);
    border-radius: 0.5rem;
    margin-block-end: 0.25rem;
  }

  .text-style-parts button {
    min-inline-size: 0;
    flex: 1;
    border-color: transparent;
    background: transparent;
    text-align: center;
  }

  .text-style-parts button[aria-pressed='true'] {
    border-color: var(--studio-border);
    background: white;
    color: var(--studio-primary);
    box-shadow: 0 1px 2px rgb(20 41 77 / 8%);
  }

  .text-style > label,
  .text-color {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.85fr);
    align-items: center;
    gap: 0.5rem;
  }

  .text-style :is(input, select) {
    box-sizing: border-box;
    inline-size: 100%;
    min-block-size: 2.25rem;
    background: white;
    color: inherit;
  }

  .text-color-value {
    display: grid;
    grid-template-columns: 2.25rem minmax(0, 1fr) 1.875rem;
    gap: 0.25rem;
  }

  .text-color-value button {
    padding: 0;
    font-size: 1.125rem;
    text-align: center;
    border-color: transparent;
    background: transparent;
  }

  .text-color-value input[type='color'] {
    padding: 0.1875rem;
    cursor: pointer;
  }

  .text-color-value input[data-theme] {
    background: linear-gradient(135deg, #ffda79, #ff8282, #8085fd, #60d4be);
  }

  .text-color-value input[data-theme]::-webkit-color-swatch {
    opacity: 0;
  }

  .text-color-value input[data-theme]::-moz-color-swatch {
    opacity: 0;
  }

  .text-color .text-hex {
    padding-inline: 0.375rem;
    text-transform: uppercase;
  }

  .text-hex::placeholder {
    text-transform: none;
    color: var(--studio-muted);
  }

  .text-color small {
    display: none;
    grid-column: 1/-1;
    color: #922535;
    font-size: 0.8125rem;
  }

  .text-color .text-hex[data-checked]:invalid {
    border-color: #922535;
  }

  .text-color:has(.text-hex[data-checked]:invalid) small {
    display: block;
  }

  .card-icon-title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-weight: 500;
    gap: 0.5rem;
  }
  .card-icon-title small {
    color: var(--studio-muted);
    font-weight: 400;
  }
  .card-icon-choices {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(1.85rem, 1fr));
    gap: 0.18rem;
    margin-block-start: 0.45rem;
  }
  .inspector .card-icon-choices button {
    display: grid;
    place-items: center;
    min-inline-size: 0;
    min-block-size: 2.15rem;
    padding: 0;
    color: var(--studio-muted);
    background: transparent;
    border: 1px solid transparent;
  }
  .inspector .card-icon-choices button:is([aria-pressed='true'], :hover) {
    background: color-mix(in srgb, var(--studio-primary) 7%, transparent);
    color: var(--studio-primary);
    border-color: currentColor;
    opacity: 1;
  }
  .inspector-authoring .inspector-rows {
    grid-template-columns: minmax(0, 1fr);
    gap: 1.25rem;
  }
  .inspector-authoring-row:has(.studio-media-control) .inspector-authoring-control {
    border: none;
    padding: 0;
    overflow: visible;
  }
  .inspector-technical {
    border-block-start: 1px solid var(--studio-border);
    margin-block-start: 1rem;
  }
  .inspector-technical > summary {
    padding-block: 0.8rem;
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;
  }
  .inspector-bindings .inspector-binding-model {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 0.5rem;
    border: none;
    padding: 0.5rem 0;
    min-inline-size: 0;
  }
  .inspector-binding-model :is(select, .inspector-binding-status) {
    grid-column: 1 / -1;
  }
  .inspector-field-details > summary {
    cursor: pointer;
    color: var(--studio-muted);
    font-size: 0.78rem;
    padding-block: 0.4rem;
  }
  .inspector-field-details:not([open]) {
    grid-area: 1 / 2;
  }
  .inspector-binding-model > .inspector-binding-remove {
    grid-column: 1/-1;
  }
  .inspector-field-details[open] {
    grid-column: 1/-1;
  }
  .inspector-field-details .inspector-binding-path {
    display: block;
  }
  .inspector-binding-model .inspector-binding-remove {
    font-size: 0.78rem;
    border-color: transparent;
    background: transparent;
    color: var(--studio-primary);
    justify-self: end;
  }

  .scalar-control[data-scalar-key='property:appearance'] :is(span, select, option) {
    text-transform: capitalize;
  }
  .inspector .inspector-authoring-row > .inspector-name {
    font-weight: 500;
  }

  .inspector .breadcrumb button {
    border-color: transparent;
    background: transparent;
    padding-inline: 0;
    color: var(--studio-muted);
  }
  .inspector .breadcrumb button:hover {
    color: var(--studio-primary);
    text-decoration: underline;
  }
  .inspector .scalar-properties :is(select, option) {
    text-transform: capitalize;
  }
  .outline-tools {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 0.25rem;
    margin-block-end: 0.5rem;
  }
  .outline-tools details[open] {
    flex-basis: 100%;
  }
  .panel .page-style-link {
    color: var(--studio-primary);
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.8125rem;
    font-weight: 500;
    background: transparent;
    border: 0;
    padding-inline: 0.25rem;
  }
  .page-style-link span {
    font:
      1.1rem Georgia,
      serif;
  }
  .panel .page-style-link:hover {
    background: color-mix(in srgb, var(--studio-primary) 7%, transparent);
  }
  .text-style > .hint {
    margin: 0 0 0.25rem;
    line-height: 1.5;
  }
  .inspector-settings
    .scalar-control:is(
      [data-scalar-key='property:appearance'],
      [data-scalar-key='property:tone'],
      [data-scalar-key='property:design.animation']
    ),
  .inspector-settings .motion-controls .scalar-control {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.85fr);
    align-items: center;
    gap: 0.5rem;
    margin-block-end: 0.625rem;
  }
  .inspector-settings .motion-controls .scalar-control {
    margin: 0;
  }
  .motion-controls {
    margin-block: 0.375rem 1rem;
    display: grid;
    gap: 0.5rem;
  }
  .motion-controls :is(select, input) {
    min-width: 0;
    width: 100%;
    box-sizing: border-box;
  }
  .motion-replay {
    justify-self: start;
    color: var(--studio-primary);
  }
  .motion-reduced {
    display: none;
  }
  @media (prefers-reduced-motion: reduce) {
    .motion-replay {
      display: none;
    }
    .motion-reduced {
      display: block;
    }
  }
  .inspector .card-icon-choices {
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }
  .inspector .inspector-items > .arrange-items {
    margin-inline-start: 0.375rem;
  }
  .inspector .inspector-items > button {
    margin-block-start: 0.375rem;
  }
  .inspector .inspector-authoring .visually-hidden,
  .inspector .breadcrumb-current,
  .inspector .breadcrumb li:last-child,
  .inspector .panel-header:not(.site-head) > h2 {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .inspector .breadcrumb li:nth-last-child(2)::after {
    display: none;
  }
  .inspector .breadcrumb[data-single='true'] {
    display: none;
  }
  .inspector .inspector-selection {
    margin: 0.5rem 0;
    font-weight: 550;
  }
`;
