import { STUDIO_FONT_STACKS } from '@kumwe/studio-renderer-web';
import { css, unsafeCSS, type CSSResult } from 'lit';

// Only renderer constants enter this stylesheet. Site data selects a face by its closed ID.
const faces = Object.entries(STUDIO_FONT_STACKS)
  .map(([id, stack]) => `.site-typography [data-face="${id}"]{font-family:${stack}}`)
  .join('');

export const siteTypographyStyles: CSSResult = css`
  ${unsafeCSS(faces)}
  .text-style, .site-fields {
    container: settings / inline-size;
  }
  @container settings (width < 14.75rem) {
    :is(.site-fields, .text-style)
      :is(.text-color, .site-field, .scalar-control, .type-fields label),
    .text-style > label {
      grid-template-columns: minmax(0, 1fr);
    }
  }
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
  .site-typography [open] > summary span {
    display: none;
  }
  .site-typography summary span {
    float: inline-end;
    max-inline-size: 55%;
    font-weight: 400;
    color: var(--studio-muted);
    text-align: end;
  }
  .text-style .edit-global-type,
  .site-typography .type-library summary {
    color: var(--studio-primary);
  }
  .site-typography .type-fields {
    padding-block-end: 0.75rem;
  }
  .type-fields .type-library,
  .text-style .edit-global-type {
    border: none;
    background: transparent;
  }
  .text-style .edit-global-type {
    text-align: start;
    padding-inline: 0;
  }
  .type-fields .type-library summary {
    font-size: 0.75rem;
    text-align: end;
    padding: 0;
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
