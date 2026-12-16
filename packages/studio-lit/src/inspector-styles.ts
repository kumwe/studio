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
    border-block-end: 2px solid var(--studio-border);
    color: var(--studio-muted);
    cursor: pointer;
    font-size: 0.8125rem;
    font-weight: 500;
    list-style: none;
    margin: 0 0 1rem;
    padding: 0.625rem 0.125rem;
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
    font-weight: 600;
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

  .inspector-item > span:first-child {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .inspector-item small {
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
    font-weight: 500;
    margin-block-start: 1rem;
  }

  .inspector-items .inspector-item-add {
    min-block-size: 2.25rem;
  }

  .inspector-items .inspector-item-add:hover {
    border-color: var(--studio-primary);
  }
`;
