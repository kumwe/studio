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
  website: 'studio.shell/site-website',
  layout: 'studio.shell/site-layout',
  headerStyle: 'studio.shell/site-control-top',
  footerStyle: 'studio.shell/site-control-bottom',
  style: 'studio.shell/site-style',
  pages: 'studio.shell/site-pages',
  templates: 'studio.shell/site-templates',
  menus: 'studio.shell/site-menus',
  modules: 'studio.shell/site-modules',
  settings: 'studio.shell/site-settings',
  global: 'studio.shell/site-global',
  typography: 'studio.shell/site-typography',
  button: 'studio.shell/site-buttons',
  card: 'studio.shell/site-cards',
  form: 'studio.shell/site-forms',
  navigation: 'studio.shell/site-navigation',
  motion: 'studio.shell/site-motion',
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
  pageOptions: TemplateResult | typeof nothing;
  region?: 'header' | 'footer' | undefined;
  edit?: ((next: StudioSiteStyle) => void) | undefined;
  query: string;
  search: (query: string) => void;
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
  const onChange = options.edit ?? ((next: StudioSiteStyle) => design.edit(next));
  const row = (target: SiteView) => {
    const hint =
      view === 'website' && (target !== 'settings' || design.downloadable) && hints[target];
    const label = t(panels[target]);
    const area =
      target === 'headerStyle' ? 'header' : target === 'footerStyle' ? 'footer' : undefined;
    const builder = area && buildRegion;
    return html`<button
      type="button"
      class="site-row"
      data-site-open=${target}
      data-build-region=${builder ? area : nothing}
      title=${hint ? t(hint) : builder ? t(area === 'header' ? 'studio.shell/site-build-header' : 'studio.shell/site-build-footer') : nothing}
      @click=${() => (area && buildRegion ? buildRegion(area) : open(target))}
    >
      ${label}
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
        return html`<div class="site-home">
          ${row('layout')}${row('style')}${row('pages')}
          ${options.templates ? row('templates') : nothing}${row('menus')}${row('modules')}${row('settings')}
        </div>`;
      case 'style':
        return html`<h3>${t('studio.shell/site-general')}</h3>
          ${row('global')}${row('typography')}
          <h3>${t('studio.shell/site-components')}</h3>
          ${row('button')}${row('card')}${row('form')}${row('navigation')}${row('motion')}`;
      case 'pages': {
        const query = options.query.trim().toLocaleLowerCase();
        const pages = design.pages.filter((page) => page.label.toLocaleLowerCase().includes(query));
        const search = t('studio.shell/site-search');
        return html` ${
          design.pages.length
            ? html`<input
                type="search"
                aria-label=${search}
                placeholder=${search}
                .value=${options.query}
                @input=${(event: Event) => options.search((event.currentTarget as HTMLInputElement).value)}
              />`
            : nothing
        }
        ${
          query
            ? nothing
            : html`<button type="button" class="site-row current-page" @click=${exit}>
                  ${t('studio.shell/site-current')}
                </button>
                ${options.pageOptions}`
        }
        ${pages.map(
          (page) =>
            html`<button type="button" class="site-row" @click=${() => design.openPage(page.id)}>
              ${page.label}
            </button>`,
        )}
        ${query && !pages.length ? html`<p role="status">${t('studio.shell/site-no-pages')}</p>` : nothing}`;
      }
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
      default:
        return html` ${
          view === 'layout'
            ? html`<p class="hint">${t('studio.shell/site-region-info')}</p>
                ${row('headerStyle')}${row('footerStyle')}`
            : nothing
        }
        ${renderSiteControls({ section: view, site, region: options.region, onChange, message: t })}`;
    }
  }

  const backLabel = parent
    ? t(panels[parent])
    : options.region
      ? t(panels[options.region === 'header' ? 'headerStyle' : 'footerStyle'])
      : t('studio.shell/site-builder');
  return html`<div class="panel-header site-head">
      <button type="button" class="panel-back" @click=${back}>
        ${builderIcon('left')}${t('studio.shell/panel-back-to', { label: backLabel })}
      </button>
      <h2 tabindex="-1" ?hidden=${view === 'website'}>${t(panels[view])}</h2>
      <div
        class="site-history"
        ?hidden=${!!options.region || (view === 'website' && !design.canUndo && !design.canRedo)}
      >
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
      <div class="site-scope" ?hidden=${!!options.region || (!design.hosted && view !== 'style')}>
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
            : t('studio.shell/site-all')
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
  .site-launch button,
  .site-history button,
  .site-head button.panel-back {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    min-block-size: 2.5rem;
    padding: 0.4rem;
    color: inherit;
    background: transparent;
    border: 0;
    font-size: 0.75rem;
    font-weight: 500;
  }
  .site-launch button:first-child,
  .site-head button.panel-back {
    padding-inline-start: 0;
  }
  .panel-header.site-head {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    padding-block: 0.65rem;
    overflow-wrap: anywhere;
  }
  .site-head .panel-back {
    justify-self: start;
    text-align: start;
  }
  .site-history[hidden],
  .site-scope[hidden],
  .site-head h2[hidden] {
    display: none;
  }
  .site-head h2 {
    grid-area: 2/1/3/-1;
    margin-block: 1rem 0.5rem;
    font-size: 1.075rem;
    font-weight: 550;
    letter-spacing: 0.01em;
    text-transform: uppercase;
  }
  .site-head:dir(rtl) .panel-back svg {
    transform: scaleX(-1);
  }
  .site-panel,
  .page-options {
    font-size: 0.8125rem;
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
    margin-block: 1.5rem 0.5rem;
    font-size: 0.75rem;
    font-weight: 550;
    text-transform: uppercase;
  }
  .site-panel .site-row,
  .page-options > summary {
    display: flex;
    align-items: center;
    inline-size: 100%;
    text-align: start;
    border: none;
    border-radius: 0;
    color: inherit;
    background: transparent;
    font-size: 0.825rem;
    font-weight: 450;
    padding: 0.65rem 0.4rem;
    min-block-size: 2.7rem;
    box-sizing: border-box;
    line-height: 1.4;
  }
  .site-home {
    margin-block-start: clamp(1rem, 8vh, 6rem);
  }
  .site-home .site-row {
    justify-content: center;
    font-size: 0.8rem;
    text-transform: uppercase;
    font-weight: 525;
    letter-spacing: 0.02em;
  }
  .site-panel .current-page {
    font-weight: 550;
  }
  .site-panel input[type='search'] {
    box-sizing: border-box;
    width: 100%;
    padding: 0.7rem;
    margin-block-end: 1rem;
    font: inherit;
    border: 1px solid var(--studio-border);
    border-radius: 0;
  }
  .page-options > summary::after {
    content: '+';
    margin-inline-start: auto;
    font-size: 1rem;
  }
  .page-options[open] > summary::after {
    content: '−';
  }
  .site-panel .site-row:hover,
  .page-options > summary:hover,
  .site-launch button:hover,
  .site-history button:enabled:hover {
    background: #e8e8e8;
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
