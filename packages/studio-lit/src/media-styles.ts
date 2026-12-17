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
      gap: 0.25rem;
    }
    p {
      margin: 0;
    }
    :is(select, textarea, input:not([type='checkbox'])) {
      box-sizing: border-box;
      inline-size: 100%;
      min-inline-size: 0;
    }
    .media-actions,
    label:has(input[type='checkbox']) {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
    }
    input[type='checkbox'] {
      flex: none;
      inline-size: auto;
    }
    details label {
      margin-block-start: 0.5rem;
    }
    .media-focal:not([hidden]) {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.5rem;
    }
  }
`;
