import { STUDIO_SITE_STYLE_MAX_BYTES } from '@kumwe/studio-core';
import { css, html, nothing, type CSSResult, type TemplateResult } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import type { StudioSiteStyle, StudioSiteTextPart } from '@kumwe/studio-protocol';
import type { StudioMessageKey } from './messages.js';
import { builderIcon } from './builder-icon.js';
import type { StudioSiteDesign } from './site-design.js';
import { renderSiteControls } from './site-controls.js';
import { renderSiteTypography } from './site-typography.js';

const panels = {
  website: ['studio.shell/site-website', 'desktop'],
  layout: ['studio.shell/site-layout', 'layout'],
  headerStyle: ['studio.shell/site-control-top', 'layout'],
  footerStyle: ['studio.shell/site-control-bottom', 'layout'],
  style: ['studio.shell/site-style', 'settings'],
  pages: ['studio.shell/site-pages', 'page'],
  templates: ['studio.shell/site-templates', 'layers'],
  menus: ['studio.shell/site-menus', 'studio.core/navigation'],
  modules: ['studio.shell/site-modules', 'library'],
  settings: ['studio.shell/site-settings', 'settings'],
  global: ['studio.shell/site-global', 'settings'],
  typography: ['studio.shell/site-typography', 'studio.core/heading'],
  button: ['studio.shell/site-buttons', 'studio.core/call-to-action'],
  card: ['studio.shell/site-cards', 'studio.core/card'],
  form: ['studio.shell/site-forms', 'studio.core/search'],
  navigation: ['studio.shell/site-navigation', 'studio.core/navigation'],
  motion: ['studio.shell/site-motion', 'right'],
} as const;

export type SiteView = keyof typeof panels;
const hints: Partial<Record<SiteView, StudioMessageKey>> = {
  layout: 'studio.shell/site-layout-hint',
  style: 'studio.shell/site-style-hint',
  pages: 'studio.shell/site-pages-hint',
  templates: 'studio.shell/site-templates-hint',
  menus: 'studio.shell/site-menus-hint',
  modules: 'studio.shell/site-modules-hint',
  settings: 'studio.shell/site-settings-hint',
};

interface PanelOptions {
  parent?: SiteView | undefined;
  buildRegion?: ((region: 'header' | 'footer') => void) | undefined;
  design: StudioSiteDesign;
  view: SiteView;
  level: StudioSiteTextPart;
  message: (key: StudioMessageKey, parameters?: Readonly<Record<string, string>>) => string;
  open: (view: SiteView) => void;
  back: () => void;
  exit: () => void;
  onLevel: (part: StudioSiteTextPart) => void;
  pageStyles: TemplateResult | typeof nothing;
  templates: boolean;
  report: (key: StudioMessageKey) => void;
}

export function renderSitePanel(options: PanelOptions): TemplateResult {
  const {
    design,
    level,
    view,
    message: t,
    open,
    back,
    exit,
    report,
    parent,
    buildRegion,
  } = options;
  const site = design.style;
  const saving = design.status === 'saving';
  const onChange = (next: StudioSiteStyle) => design.edit(next);
  const row = (target: SiteView) => {
    const hint =
      view === 'website' && (target !== 'settings' || design.downloadable) && hints[target];
    const label = t(panels[target][0]);
    return html`<button
      type="button"
      class="site-row"
      data-site-open=${target}
      aria-label=${label}
      aria-describedby=${hint ? 'site-hint-' + target : nothing}
      @click=${() => open(target)}
    >
      ${builderIcon(panels[target][1])}
      <span
        >${label}${hint ? html`<small id=${'site-hint-' + target}>${t(hint)}</small>` : nothing}</span
      >
      <span aria-hidden="true">›</span>
    </button>`;
  };
  async function importStyle(event: Event): Promise<void> {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement)) return;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      if (file.size > STUDIO_SITE_STYLE_MAX_BYTES) throw new RangeError();
      design.importJson(await file.text());
      report('studio.shell/site-loaded');
    } catch {
      report('studio.shell/site-invalid');
    }
  }

  function contents(): TemplateResult | typeof nothing {
    switch (view) {
      case 'website':
        return html`${row('layout')}${row('style')}${row('pages')}
        ${options.templates ? row('templates') : nothing}${row('menus')}${row('modules')}${row('settings')}`;
      case 'style':
        return html`<p class="hint">${t('studio.shell/site-all')}</p>
          ${row('global')}${row('typography')}
          <h3>${t('studio.shell/site-components')}</h3>
          ${row('button')}${row('card')}${row('form')}${row('navigation')}${row('motion')}`;
      case 'pages':
        return html`<button type="button" class="site-row" @click=${exit}>
            ${builderIcon('page')}${t('studio.shell/site-current')}
          </button>
          ${options.pageStyles}
          ${design.pages.map(
            (page) =>
              html`<button type="button" class="site-row" @click=${() => design.openPage(page.id)}>
                ${builderIcon('page')}${page.label}
              </button>`,
          )}`;
      case 'settings':
        return html` ${
            design.downloadable
              ? html`<h3>${t('studio.shell/site-design-file')}</h3>
                  <button type="button" @click=${() => design.download()}>
                    ${t('studio.shell/site-download')}
                  </button>
                  <label
                    >${t('studio.shell/site-import')}<input
                      type="file"
                      accept=".json,application/json"
                      @change=${importStyle}
                  /></label>`
              : nothing
          }
          <p class="hint">${t('studio.shell/site-reset-hint')}</p>
          <button
            class="site-reset"
            type="button"
            ?disabled=${!Object.keys(site).length}
            @click=${() => onChange({})}
          >
            ${t('studio.shell/site-reset')}
          </button>`;
      case 'typography':
        return renderSiteTypography({
          site,
          level,
          ...(design.baseFont ? { baseFont: design.baseFont } : {}),
          baseColor: design.baseColors?.[level === 'body' ? 'body' : 'heading'],
          onLevel: options.onLevel,
          onChange,
          message: (key) => t(key as StudioMessageKey),
        });
      case 'templates':
        // Templates open the existing patterns library.
        return nothing;
      default: {
        const region =
          view === 'headerStyle' ? 'header' : view === 'footerStyle' ? 'footer' : undefined;
        return html` ${
          region && buildRegion
            ? html`
                <button
                  type="button"
                  data-build-region=${region}
                  @click=${() => buildRegion(region)}
                >
                  ${builderIcon('layout')}
                  ${t(region === 'header' ? 'studio.shell/site-build-header' : 'studio.shell/site-build-footer')}
                </button>
                <p class="hint">${t('studio.shell/site-region-info')}</p>
              `
            : nothing
        }
        ${view === 'layout' ? html`${row('headerStyle')}${row('footerStyle')}${row('menus')}` : nothing}
        ${renderSiteControls({ section: view, site, onChange, message: t })}
        ${view === 'menus' ? row('layout') : region ? row('modules') : nothing}`;
      }
    }
  }

  return html`<div class="panel-header site-head">
      <button type="button" class="panel-back" @click=${back}>
        ${builderIcon('left')}${parent ? t('studio.shell/panel-back-to', { label: t(panels[parent][0]) }) : t('studio.shell/panel-back')}
      </button>
      <h2 tabindex="-1">${t(panels[view][0])}</h2>
      <div class="site-history">
        ${(['undo', 'redo'] as const).map((op) => {
          const label = t(op === 'undo' ? 'studio.shell/site-undo' : 'studio.shell/site-redo');
          return html`<button
            type="button"
            title=${label}
            aria-label=${label}
            ?disabled=${saving || !(op === 'undo' ? design.canUndo : design.canRedo)}
            @click=${() => design[op]()}
          >
            ${builderIcon(op)}
          </button>`;
        })}
      </div>
    </div>
    <div class="site-panel" data-site-view=${view}>
      <div class="site-scope">
        ${
          design.hosted
            ? html`<button
                  type="button"
                  ?disabled=${!design.dirty || saving}
                  @click=${() => design.save()}
                >
                  ${t('studio.shell/site-save')}
                </button>
                <span role="status"
                  >${t(design.status === 'failed' ? 'studio.shell/site-failed' : saving ? 'studio.shell/site-saving' : design.dirty ? 'studio.shell/site-draft' : 'studio.shell/site-saved')}</span
                >`
            : t('studio.shell/site-local')
        }
      </div>
      <fieldset ?disabled=${saving}>${keyed(view, contents())}</fieldset>
    </div>`;
}

export const sitePanelStyles: CSSResult = css`
  .site-launch,
  .site-history,
  .site-scope {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    flex-wrap: wrap;
  }
  .site-launch {
    justify-content: space-between;
    margin-block: 0.125rem 0.5rem;
    padding-block-end: 0.5rem;
    border-block-end: 1px solid var(--studio-border);
  }
  .site-launch button,
  .site-history button {
    background: none;
    border: none;
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.45rem 0.25rem;
    font-size: 0.84rem;
    color: var(--studio-primary);
  }
  .site-head {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 0.25rem;
    padding-block: 0.375rem;
    overflow-wrap: anywhere;
  }
  .site-head .panel-back {
    justify-self: start;
    text-align: start;
  }
  .site-head h2 {
    grid-area: 2/1/3/-1;
    font-size: 1.05rem;
    font-weight: 550;
    letter-spacing: normal;
    text-transform: none;
  }
  .site-head:dir(rtl) .panel-back svg,
  .site-row:dir(rtl) span[aria-hidden] {
    transform: scaleX(-1);
  }
  .site-panel {
    font-size: 0.875rem;
    overflow-wrap: anywhere;
  }
  .site-panel fieldset {
    padding: 0;
    border: 0;
    margin: 0;
    min-inline-size: 0;
  }
  .site-scope {
    font-size: 0.78rem;
    color: var(--studio-muted);
    padding-block: 0.125rem 0.875rem;
  }
  .site-panel h3 {
    margin-block: 1.25rem 0.25rem;
  }
  .site-panel .site-row {
    display: flex;
    align-items: center;
    gap: 0.875rem;
    inline-size: 100%;
    text-align: start;
    border: none;
    border-bottom: 1px solid var(--studio-border);
    border-radius: 0;
    background: transparent;
    font-size: 0.9rem;
    font-weight: 450;
    padding: 0.68rem 0.25rem;
    min-block-size: 2.75rem;
  }
  .site-row small {
    display: block;
    font-size: 0.77rem;
    color: var(--studio-muted);
    font-weight: 400;
  }
  .site-panel [data-build-region] {
    width: 100%;
    min-height: 2.6rem;
    background: var(--studio-primary);
    color: white;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.6rem;
    font-weight: 550;
    margin-block-end: 0.5rem;
  }
  .site-panel [data-build-region]:hover {
    background: color-mix(in srgb, var(--studio-primary) 85%, black);
  }
  .site-row span[aria-hidden] {
    margin-inline-start: auto;
    color: var(--studio-muted);
    font-size: 1.125rem;
  }
  .site-row svg {
    flex: none;
    color: var(--studio-muted);
    font-size: 1.15rem;
  }
  .site-panel .site-row:hover,
  .site-launch button:hover,
  .site-history button:enabled:hover {
    background: color-mix(in srgb, var(--studio-primary) 7%, transparent);
    color: var(--studio-primary);
  }
  [data-site-view='settings'] fieldset {
    display: grid;
    gap: 1rem;
  }
  [data-site-view='settings'] .hint {
    margin: 0;
    border-top: 1px solid var(--studio-border);
    padding-top: 1rem;
  }
  [data-site-view='settings'] h3 {
    font-size: 0.86rem;
    margin: 0;
  }
  .site-panel .site-reset {
    color: #ab2636;
  }
  .site-panel input[type='file'] {
    max-inline-size: 100%;
    box-sizing: border-box;
    width: 100%;
    display: block;
    margin-block: 0.4rem;
  }
  .site-history button {
    min-inline-size: 1.75rem;
    justify-content: center;
  }
`;
