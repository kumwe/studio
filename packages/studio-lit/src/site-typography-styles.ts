import { STUDIO_FONT_STACKS } from '@kumwe/studio-renderer-web';
import { css, unsafeCSS, type CSSResult } from 'lit';

// Only renderer constants enter this stylesheet. Site data selects a face by its closed ID.
const faces = Object.entries(STUDIO_FONT_STACKS)
  .map(([id, stack]) => `.site-typography [data-face="${id}"]{font-family:${stack}}`)
  .join('');

export const siteTypographyStyles: CSSResult = css`
  ${unsafeCSS(faces)}
  .site-typography .text-style-header label {
    display: grid;
    grid-template-columns: minmax(0, max-content) auto;
    flex: 1;
    align-items: center;
    gap: 0.75rem;
  }
  .site-typography .text-style-header select {
    inline-size: auto;
  }
  .site-typography.text-style {
    border: 0;
  }
  .site-typography details {
    padding: 0;
    margin: 0;
    min-inline-size: 0;
    border: 0;
    border-block-end: 1px solid var(--studio-border);
  }
  .site-typography summary {
    cursor: pointer;
    padding-block: 0.75rem;
    font-weight: 500;
    overflow-wrap: anywhere;
  }
  .site-typography summary span {
    float: inline-end;
    font-weight: 400;
    color: var(--studio-muted);
  }
  .site-typography details[open] > summary,
  .site-typography summary:hover,
  .text-style .edit-global-type,
  .site-typography .type-library summary {
    color: var(--studio-primary);
  }
  .site-typography .type-fields {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.625rem;
    padding-block: 0.5rem 1rem;
  }
  .type-fields > label {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr);
    align-items: center;
    gap: 0.5rem;
  }
  .type-fields .type-library,
  .text-style .edit-global-type {
    border: none;
    background: transparent;
  }
  .type-fields .type-library summary {
    padding-block: 0.375rem;
  }
  .type-library div {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    max-block-size: 14rem;
    overflow: auto;
    margin-block: 0.5rem;
    background: white;
  }
  .type-library div button {
    font-size: 1rem;
    text-align: start;
    border: 0;
    border-radius: 0;
  }
  .type-library button:is([aria-pressed='true'], :hover) {
    background: color-mix(in srgb, var(--studio-primary) 10%, white);
    color: var(--studio-primary);
  }
  .type-library button:not([hidden]) ~ p,
  .type-library button[hidden] {
    display: none;
  }
`;
