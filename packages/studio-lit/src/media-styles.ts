import { css, type CSSResult } from 'lit';

export const mediaStyles: CSSResult = css`
  .studio-media-control {
    overflow-wrap: anywhere;
    font-size: 0.8125rem;

    &,
    section,
    label {
      display: grid;
      gap: 0.625rem;
      grid-template-columns: minmax(0, 1fr);
    }
    label {
      gap: 0.5rem;
    }
    p {
      margin: 0;
    }
    small,
    p[data-media-asset] {
      color: var(--studio-muted);
      font-size: 0.75rem;
    }
    :is(select, textarea, input:not([type='checkbox'])) {
      box-sizing: border-box;
      inline-size: 100%;
      min-inline-size: 0;
    }
    .media-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }
    label:has(input[type='checkbox']) {
      grid-template-columns: auto minmax(0, 1fr);
      align-items: center;
    }
    input[type='checkbox'] {
      margin: 0;
      inline-size: 1rem;
      block-size: 1rem;
    }
    details {
      border-block-start: 1px solid var(--studio-border);
      margin-block-start: 0.5rem;
    }
    summary {
      cursor: pointer;
      padding-block: 0.625rem;
      &:hover {
        color: var(--studio-primary);
      }
    }
    details label {
      margin-block: 0.625rem 0.25rem;
    }
    @container inspector (width >= 18rem) {
      label:has(> select) {
        grid-template-columns: minmax(0, 1fr) minmax(0, 1.85fr);
        align-items: center;
      }
    }
    .media-focal:not([hidden]) {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.5rem;
    }
  }
`;
