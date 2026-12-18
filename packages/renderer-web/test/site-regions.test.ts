import { describe, expect, it, vi } from 'vitest';
import { createCoreProductionPatterns } from '@kumwe/studio-core';
import {
  STUDIO_CONTRACT_VERSION,
  type BlueprintNode,
  type StudioSiteStyle,
} from '@kumwe/studio-protocol';
import {
  enhancePublishedStudio,
  needsStudioPublicEnhancementRuntime,
  renderStudioWeb,
} from '../src/index.js';

function pattern(name: string): BlueprintNode[] {
  const item = createCoreProductionPatterns().find(
    (candidate) => candidate.id === 'studio.pattern/' + name,
  );
  if (!item) throw new Error(name);
  return item.roots;
}

function article() {
  const roots = pattern('article');
  const title = roots[0]?.slots.items?.[0];
  if (!title) throw new Error('Missing title');
  title.bindings.text = {
    source: { kind: 'entry-field', fieldPath: ['title'] },
    onError: 'error',
    onNull: 'empty',
    transforms: [],
  };
  return { roots, title };
}

describe('shared header and footer compositions', () => {
  it('keeps duplicate node IDs across all trees distinct and bindings, local styles and page styles isolated', async () => {
    const { roots, title } = article();
    title.typography = { heading: { font: 'secondary' } };
    const siteStyle: StudioSiteStyle = {
      typography: { h2: { secondary: { font: 'urbanist' } } },
      headerBlocks: roots,
      footerBlocks: roots,
    };
    const page = article();
    const scopedStyles = {
      [title.id]: { rules: [{ target: 'self', declarations: { color: '#123456' } }] },
    } as const;
    const resolveBinding = vi.fn(() => 'Page only');
    const first = await renderStudioWeb(
      {
        roots: page.roots,
        typography: { heading: { weight: 'bold' } },
      },
      { siteStyle, scopedStyles, resolveBinding },
    );
    expect(first.html.match(/Page only/gu)).toHaveLength(1);
    expect(first.html.match(/Start writing/gu)).toHaveLength(2);
    expect(first.css.match(/color:#123456/gu)).toHaveLength(1);
    expect(first.css.match(/font-weight:700/gu)).toHaveLength(1);
    expect(
      first.css.match(
        /\[data-studio-region-node\]>\[data-studio-part=heading\]\{font-family:Urbanist/gu,
      ),
    ).toHaveLength(2);
    expect(resolveBinding).toHaveBeenCalledTimes(2);
    const before = structuredClone(siteStyle);
    for (const value of ['one', 'two']) {
      const { html } = await renderStudioWeb(
        { roots: page.roots },
        {
          siteStyle,
          resolveBinding,
          resolveRegionBinding: (region, node, key) =>
            node.bindings[key]?.source.kind === 'entry-field' ? region + ' <' + value + '>' : '',
        },
      );
      expect(html).toContain('header &lt;' + value + '&gt;');
      expect(html).toContain('footer &lt;' + value + '&gt;');
      expect(html.indexOf('</header>')).toBeLessThan(html.indexOf('Page only'));
      expect(html.indexOf('Page only')).toBeLessThan(html.indexOf('<footer'));
      expect(html.match(/data-studio-node="article-title"/gu)).toHaveLength(1);
      expect(html.match(/data-studio-region-node="article-title"/gu)).toHaveLength(2);
    }
    expect(siteStyle).toEqual(before);
  });

  it('resolves media through the host for a shared multi-column composition', async () => {
    const roots = pattern('document-header');
    const image = roots[0]?.slots.items?.[0];
    if (!image) throw new Error('Missing image');
    const asset = {
      accessibility: { altText: 'A sample', mode: 'informative' },
      assetId: 'asset-1',
      contractVersion: STUDIO_CONTRACT_VERSION,
      kind: 'media-reference',
      usage: 'studio.media/content',
    };
    image.bindings.asset = {
      source: { kind: 'static-value', value: asset },
      onError: 'error',
      onNull: 'empty',
      transforms: [],
    };
    const resolveMedia = vi.fn(() => ({ src: '/site.png', altText: 'Site logo' }));
    const { html, css } = await renderStudioWeb(
      { roots: [] },
      {
        resolveMedia,
        siteStyle: {
          footer: 'About',
          modules: [{ kind: 'divider', position: 'footer' }],
          menu: [{ label: 'Contact', url: '/contact' }],
          menuPosition: 'footer',
          footerStyle: { background: '#234567' },
          footerBlocks: roots,
        },
      },
    );
    expect(resolveMedia).toHaveBeenCalledWith(asset, 'footer');
    expect(html).toContain('data-studio-layout="columns"');
    expect(html).toContain('src="/site.png"');
    expect(html).toContain('Document title');
    expect(html).toContain('<span>About</span><hr><nav');
    expect(css).toContain('footer[data-studio-bar]{background:#234567}');
    expect(css).not.toContain('[data-studio-bar] details{display:none}');
    expect(css).toContain('[data-studio-bar]>nav details{display:none}');
  });

  it('renders only the edited region using the draft roots, matching chrome and normal editable markers', async () => {
    const siteStyle: StudioSiteStyle = {
      footer: 'Contact',
      header: 'Welcome',
      footerBlocks: pattern('hero'),
      headerBlocks: pattern('article'),
      menu: [{ label: 'Home', url: '/' }],
      menuPosition: 'both',
    };
    const { html } = await renderStudioWeb(
      { roots: article().roots },
      {
        editingRegion: 'footer',
        siteStyle,
        resolveRegionBinding: (region) => 'Live ' + region,
      },
    );
    expect(html).toMatch(/^<footer .*Contact.*Home.*Live footer.*<\/footer>$/u);
    expect(html).not.toMatch(/Welcome|Build something meaningful|data-studio-region-node|<header/u);
    expect(html).toContain('data-studio-node="article-title" data-studio-scope="footer-');
    const empty = await renderStudioWeb({ roots: [] }, { editingRegion: 'header' });
    expect(empty.html).toBe('<header data-studio-site data-studio-bar></header>');
    await expect(
      renderStudioWeb({ roots: [] }, { editingRegion: 'script' as 'footer' }),
    ).rejects.toThrow();
  });

  it('activates shared tabs in document order without colliding with page controls', async () => {
    const roots = pattern('tabbed-content');
    const output = await renderStudioWeb(
      { roots },
      { siteStyle: { headerBlocks: roots, footerBlocks: roots } },
    );
    const scopes = output.enhancements.map((job) => job.scope);
    const pageScope = scopes[1];
    if (!pageScope) throw new Error('Missing page enhancement');
    expect(scopes).toEqual([
      'header-' + pageScope,
      expect.stringMatching(/^s/u),
      'footer-' + pageScope,
    ]);
    const host = document.createElement('div');
    host.innerHTML = output.html;
    const tabs = () => [...host.querySelectorAll<HTMLButtonElement>('[data-studio-tab]')];
    expect(host.querySelectorAll('[data-studio-tab-list][hidden]')).toHaveLength(3);
    const handle = enhancePublishedStudio(host);
    try {
      expect(new Set(tabs().map((tab) => tab.id)).size).toBe(6);
      for (const tab of tabs()) {
        const panelId = tab.getAttribute('aria-controls');
        if (!panelId) throw new Error('Missing ARIA binding');
        const panel = host.querySelector('#' + panelId);
        expect(panel?.getAttribute('aria-labelledby')).toBe(tab.id);
      }
      tabs().at(-1)?.click();
      expect(tabs().map((tab) => tab.getAttribute('aria-selected'))).toEqual([
        'true',
        'false',
        'true',
        'false',
        'false',
        'true',
      ]);
    } finally {
      handle.dispose();
    }
    const justFooter = await renderStudioWeb({ roots: [] }, { siteStyle: { footerBlocks: roots } });
    expect(needsStudioPublicEnhancementRuntime(justFooter.enhancements)).toBe(true);
  });
});
