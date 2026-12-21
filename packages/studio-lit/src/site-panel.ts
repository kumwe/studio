import { STUDIO_SITE_STYLE_MAX_BYTES } from '@kumwe/studio-core';
import { css, html, nothing, svg, type CSSResult, type TemplateResult } from 'lit';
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
    const label = t(panels[target]);
    const area =
      target === 'headerStyle' ? 'header' : target === 'footerStyle' ? 'footer' : undefined;
    const builder = area && buildRegion;
    return html`<button
      type="button"
      class="site-row"
      data-site-open=${target}
      data-build-region=${builder ? area : nothing}
      title=${builder ? t(area === 'header' ? 'studio.shell/site-build-header' : 'studio.shell/site-build-footer') : nothing}
      @click=${() => (area && buildRegion ? buildRegion(area) : open(target))}
    >
      ${label}
    </button>`;
  };

  function home() {
    const destination = (target: SiteView, icon: TemplateResult, hint: StudioMessageKey) =>
      html`<button
        type="button"
        class="site-row"
        data-site-open=${target}
        aria-labelledby="site-label-${target}"
        aria-describedby="site-hint-${target}"
        @click=${() => open(target)}
      >
        ${icon}
        <span>
          <strong id="site-label-${target}">${t(panels[target])}</strong>
          <small id="site-hint-${target}">${t(hint)}</small>
        </span>
        ${target === 'layout' || target === 'style' ? nothing : builderIcon('next')}
      </button>`;

    const layout = html`<svg class="site-art" viewBox="0 0 54 36" aria-hidden="true">
      <rect
        x="1"
        y="1"
        width="52"
        height="34"
        rx="4"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
      />
      <path d="M1 9h52M1 27h52M21 9v18" stroke="currentColor" stroke-width="1.5" />
      <path
        d="M6 5h9m23 0h2m3 0h2m3 0h1"
        stroke="currentColor"
        stroke-linecap="round"
        stroke-width="2"
      />
      <rect x="25" y="13" width="24" height="10" rx="1" fill="currentColor" opacity=".2" />
    </svg>`;
    const style = html`<svg class="site-art" viewBox="0 0 54 36" aria-hidden="true">
      <text x="0" y="28" font-size="29" font-family="Georgia,serif" fill="currentColor">Aa</text>
      ${[
        site.link ?? '#3157d5',
        site.button?.background ?? '#28ac9d',
        site.background ?? '#f6b974',
      ].map(
        (color, i) =>
          svg`<circle cx="46" cy=${6 + i * 12} r="5" fill=${color} stroke="currentColor" stroke-opacity=".18" />`,
      )}
    </svg>`;
    return html`<div class="site-home">
      <div class="site-design">
        ${destination('layout', layout, 'studio.shell/site-layout-hint')}
        ${destination('style', style, 'studio.shell/site-style-hint')}
      </div>
      ${destination('menus', builderIcon('link'), 'studio.shell/site-menus-hint')}
      ${design.pages.length || options.pageOptions !== nothing ? destination('pages', builderIcon('page'), design.pages.length ? 'studio.shell/site-pages-hint' : 'studio.shell/site-current-hint') : nothing}
      ${options.templates ? destination('templates', builderIcon('library'), 'studio.shell/site-templates-hint') : nothing}
      ${destination('settings', builderIcon('settings'), design.downloadable ? 'studio.shell/site-settings-hint' : 'studio.shell/site-reset')}
    </div>`;
  }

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
        return home();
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
      <h2 tabindex="-1">${t(panels[view])}</h2>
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
  .site-scope[hidden] {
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
  [data-site-panel='website'] .site-head h2 {
    font-size: 1.25rem;
    letter-spacing: -0.02em;
    text-transform: none;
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
  .site-launch [data-site-open='website'] {
    color: var(--studio-primary);
    gap: 0.5rem;
    font-size: 0.825rem;
  }
  .site-home .site-row {
    gap: 0.8rem;
    padding: 0.9rem 0.6rem;
    border-radius: 0.55rem;
  }
  .site-home .site-row > span {
    flex: 1;
    min-inline-size: 0;
  }
  .site-home strong,
  .site-home small {
    display: block;
  }
  .site-home strong {
    font-size: 0.875rem;
    font-weight: 550;
  }
  .site-home small {
    color: var(--studio-muted);
    margin-block-start: 0.2rem;
    font-size: 0.75rem;
    font-weight: 400;
  }
  .site-home .builder-icon,
  .site-launch [data-site-open='website'] svg {
    font-size: 1.125rem;
  }
  .site-home .builder-icon:last-child,
  .site-launch [data-site-open='website'] svg:last-child {
    font-size: 0.875rem;
    color: var(--studio-muted);
  }
  .site-home:dir(rtl) .builder-icon:last-child,
  .site-launch:dir(rtl) [data-site-open='website'] svg:last-child {
    transform: scaleX(-1);
  }
  .site-design {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(7rem, 100%), 1fr));
    gap: 0.625rem;
    margin-block-end: 0.75rem;
  }
  .site-design .site-row {
    align-items: flex-start;
    flex-direction: column;
    background: var(--studio-panel);
    border: 1px solid var(--studio-border);
    padding: 0.875rem 0.75rem;
  }
  .site-art {
    width: 2.875rem;
    color: var(--studio-primary);
    direction: ltr;
  }
  .site-design .site-row:last-child .site-art {
    color: inherit;
  }
  .site-panel .site-home .site-row:is(:hover, :focus-visible) {
    background: color-mix(in srgb, var(--studio-primary) 6%, var(--studio-panel));
    color: var(--studio-primary);
    border-color: var(--studio-primary);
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
