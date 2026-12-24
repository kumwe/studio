import { css, type CSSResult } from 'lit';

/** Native disclosures stay operable as an accordion without subgrid support. */
export const inspectorStyles: CSSResult = css`
  .inspector-default {
    container: inspector / inline-size;
  }
  .inspector-selection {
    text-transform: uppercase;
    font-weight: 550;
    overflow-wrap: anywhere;
  }
  .inspector-sections {
    font-size: 0.8125rem;
    overflow-wrap: anywhere;
    accent-color: var(--studio-primary);
    summary {
      cursor: pointer;
    }

    > details {
      margin: 0;
      padding: 0;
      border: 0;
      min-inline-size: 0;
      > summary {
        border-block-end: 2px solid transparent;
        color: var(--studio-muted);
        font-weight: 400;
        list-style: none;
        margin: 0 0 1rem;
        padding: 0.5rem 0;
        text-align: center;
        &:focus-visible {
          outline: 2px solid var(--studio-primary);
          outline-offset: -2px;
        }
      }
      &[open] > summary,
      > summary:hover {
        color: var(--studio-primary);
        border-color: currentColor;
      }
    }
  }

  /* Share a row with the block name only when all the labels fit. Subgrid
     lets long translations grow the entire row instead of obscuring fields. */
  @supports (grid-template-columns: subgrid) and selector(details::details-content) {
    .inspector-default:not([hidden]):has(> .inspector-selection + .inspector-sections) {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
    }
    @container inspector (width >= 20rem) {
      .inspector-selection:has(+ .inspector-sections) {
        grid-area: 1 / 1;
        margin: 0 0 1rem;
        margin-inline-end: 14rem;
        align-self: center;
      }
      .inspector-selection + .inspector-sections {
        grid-area: 1 / 1 / 3 / 2;
        grid-template-rows: subgrid;
        grid-template-columns: minmax(0, 1fr) repeat(3, 4.5rem);
      }
    }
    .inspector-sections {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      > details {
        display: grid;
        grid-area: 1 / 1 / 3 / -1;
        grid-template-columns: subgrid;
        grid-template-rows: subgrid;
        pointer-events: none;
        > summary {
          display: grid;
          place-items: center;
          grid-area: 1 / -4;
          pointer-events: auto;
        }
        &.inspector-settings > summary {
          grid-column: -3;
        }
        &.inspector-advanced > summary {
          grid-column: -2;
        }
        &:not([open])::details-content {
          display: none;
        }
        &[open]::details-content {
          grid-area: 2 / 1 / 3 / -1;
          min-inline-size: 0;
          pointer-events: auto;
        }
      }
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

  .inspector
    .inspector-default
    :is(input, textarea, select, button, .inspector-authoring-control, [contenteditable]) {
    border-radius: 2px;
  }
  .inspector-default :is(select:enabled, [contenteditable='true']) {
    background: white;
  }
  .inspector-sections :is(h3, dt, .inspector-name, .card-icon-title > span),
  .inspector-content .scalar-control:not(.scalar-checkbox) > span {
    text-transform: uppercase;
    font-size: 0.75rem;
    font-weight: 550;
    letter-spacing: 0.03em;
  }
  .inspector-sections .scalar-control {
    grid-template-columns: minmax(0, 1fr);
    gap: 0.5rem;
    margin-block-end: 1.25rem;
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

  .inspector-content :is(.inspector-items .inspector-item, .inspector-dynamic, .text-style-link) {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    background: transparent;
    border: 0;
    inline-size: 100%;
    min-block-size: 2.75rem;
    padding: 0.5rem 0;
    text-align: start;
    &:hover {
      background: color-mix(in srgb, var(--studio-primary) 6%, transparent);
    }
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

  .inspector-content :is(.inspector-dynamic, .text-style-link) {
    margin-block: 0.5rem 1rem;
    color: var(--studio-primary);
  }

  .inspector-item > svg {
    flex: none;
    color: var(--studio-primary);
  }

  .text-style-link > span:first-child {
    font:
      1.2rem/1 Georgia,
      serif;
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
    scroll-margin-block-start: 1rem;
  }

  .text-style-header button {
    background: transparent;
    border-color: transparent;
    color: var(--studio-primary);
  }

  .text-style-parts button {
    min-inline-size: 0;
    flex: 1;
    text-align: center;
    &[aria-pressed='true'] {
      color: var(--studio-primary);
      border-color: currentColor;
      box-shadow: none;
    }
  }

  .text-style > label,
  .text-color {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.85fr);
    align-items: center;
    gap: 0.5rem;
  }

  :is(.text-style, .motion-controls) :is(input, select) {
    box-sizing: border-box;
    inline-size: 100%;
    min-inline-size: 0;
    min-block-size: 2.25rem;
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
    gap: 0.5rem;
  }
  .card-icon-title small {
    color: var(--studio-muted);
    font-weight: 400;
  }
  .card-icon-choices {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 0.18rem;
    margin-block: 0.5rem 1.25rem;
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
    box-shadow: none;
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
    margin: 0;
    padding: 0;
  }
  .inspector-technical > summary {
    padding-block: 0.8rem;
    font-size: inherit;
    font-weight: 500;
  }
  .inspector-bindings .inspector-binding-model {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 0.5rem;
    border: none;
    padding: 0.5rem 0;
    min-inline-size: 0;
  }
  .inspector-binding-model :is(select, .inspector-binding-status, .inspector-binding-remove),
  .inspector-field-details[open] {
    grid-column: 1 / -1;
  }
  .inspector-field-details > summary {
    color: var(--studio-muted);
    font-size: 0.78rem;
    padding-block: 0.4rem;
  }
  .inspector-field-details:not([open]) {
    grid-area: 1 / 2;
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
    margin-block-end: 0.5rem;
  }
  .text-style > .hint {
    margin: 0 0 0.25rem;
    line-height: 1.5;
  }
  @container inspector (width >= 15rem) {
    .inspector-settings .scalar-control:has(select, input[type='number']) {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.85fr);
      align-items: center;
      margin-block-end: 0.625rem;
    }
  }
  .inspector-settings .motion-controls .scalar-control {
    margin: 0;
  }
  .motion-controls {
    margin-block: 0.375rem 1rem;
    display: grid;
    gap: 0.5rem;
  }
  .parallax-editor {
    min-inline-size: 0;
    & > summary {
      color: var(--studio-primary);
      background: var(--studio-panel);
      padding: 0.625rem;
      border-radius: 0.375rem;
      border: 1px solid var(--studio-border);
      font-weight: 600;
    }
    & fieldset {
      min-inline-size: 0;
      padding: 0;
      border: 0;
      margin: 0;
    }
    & legend {
      padding: 0;
      line-height: 1.5;
    }
    & label:has(input[type='checkbox']),
    & .scroll-actions label {
      display: flex;
      align-items: center;
      gap: 0.45rem;
      cursor: pointer;
      min-block-size: 2.25rem;
    }
    & input[type='checkbox'] {
      inline-size: 1.125rem;
      block-size: 1.125rem;
      min-block-size: 1.125rem;
      flex: none;
      margin: 0;
    }
    & input[type='range'] {
      margin: 0;
      padding: 0;
      border: 0;
      cursor: pointer;
    }
    & .scroll-track {
      margin-block-start: 0.5rem;
      padding-block-end: 0.5rem;
      border-block-end: 1px solid var(--studio-border);
    }
    & .scroll-stop {
      background: var(--studio-panel);
      border-radius: 0.375rem;
      padding: 0.45rem;
      margin-block-end: 0.375rem;
      display: grid;
      gap: 0.25rem;
    }
    & .scroll-number {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(4rem, 5.5rem);
      gap: 0.125rem 0.5rem;
      align-items: center;
      min-inline-size: 0;
    }
    & .scroll-number:has([type='range']) label {
      grid-column: 1/-1;
    }
    & .scroll-actions {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 0.25rem;
    }
    & .scroll-actions select {
      inline-size: auto;
    }
    & .scroll-actions button,
    & .add-stop {
      background: transparent;
      border: 0;
      color: var(--studio-primary);
      padding: 0.325rem;
    }
    & .scroll-options {
      display: grid;
      gap: 0.5rem;
      margin-block-start: 1rem;
    }
    & .scroll-offsets {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 5rem), 1fr));
      gap: 0.25rem;
    }
    & .scroll-offsets .scroll-number {
      grid-template-columns: minmax(0, 1fr);
    }
    & .hint {
      margin: 0;
      line-height: 1.5;
    }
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
  .inspector .inspector-content .inspector-items > button {
    border-radius: 2rem;
    min-block-size: 2.25rem;
    margin-block-start: 0.375rem;
    margin-inline-end: 0.25rem;
    &:hover {
      border-color: var(--studio-primary);
    }
  }
  .inspector-content .selection-actions {
    padding-block-start: 0.75rem;
    border-block-start: 1px solid var(--studio-border);
    button {
      border-color: transparent;
      background: transparent;
    }
  }
  .inspector .inspector-authoring .visually-hidden,
  .inspector .breadcrumb li:last-child,
  .inspector .panel-header:not(.site-head) > h2 {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .inspector .breadcrumb[data-single='true'] {
    display: none;
  }
`;
