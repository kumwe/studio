import { describe, expect, it, vi } from 'vitest';
import { CORE_PRODUCTION_BLOCK_TYPES as blocks, STUDIO_FONTS } from '@kumwe/studio-core';
import type { BlueprintNode, StudioSiteStyle, StudioTypography } from '@kumwe/studio-protocol';
import { renderStudioWeb, STUDIO_FONT_STACKS, studioTextLevel } from '../src/index.js';

function block(id: string, type: BlueprintNode['type']): BlueprintNode {
  return {
    authoring: { mode: 'content' },
    id,
    type,
    version: '1.0.0',
    properties: {},
    slots: {},
    bindings: {},
  };
}

function heading(id: string, level: number): BlueprintNode {
  const node = block(id, blocks.heading);
  node.properties.level = level;
  node.bindings.text = {
    source: { kind: 'entry-field', fieldPath: ['title'] },
    onError: 'error',
    onNull: 'empty',
    transforms: [],
  };
  return node;
}

describe('shared site design', () => {
  it('observes the host’s latest design without replacing Entry bindings or page and block exceptions', async () => {
    const first = heading('title', 1);
    const second = heading('subtitle', 2);
    const card = block('card', blocks.card);
    first.typography = { heading: { font: 'secondary', color: 'tertiary' } };
    second.typography = { heading: { decoration: 'none' } };
    const page = {
      roots: [first, second, card],
      typography: {
        heading: { font: 'default', weight: 'medium', decoration: 'secondary' },
      } satisfies StudioTypography,
    };
    const original = structuredClone(page);
    const siteStyle: StudioSiteStyle = {
      typography: {
        h1: {
          default: { font: 'serif', color: '#222222' },
          secondary: { font: 'classic', decoration: 'bullet' },
          tertiary: { color: '#fd2323' },
        },
        h2: { default: { font: 'inter', decoration: 'line' } },
        h3: { default: { font: 'lato', decoration: 'overline' } },
      },
    };
    let title = 'First & foremost';
    const resolveBinding = (node: Readonly<BlueprintNode>, port: string) =>
      node.bindings[port]?.source.kind === 'entry-field' ? title : '';
    const before = await renderStudioWeb(page, { siteStyle, resolveBinding });
    expect(before.html).toContain('<h1 data-studio-part="heading">First &amp; foremost</h1>');
    expect(before.css).toContain(
      'color:#fd2323;font-family:"Times New Roman",Times,serif;font-weight:500;text-decoration:none',
    );
    expect(before.css).toContain(
      'font-family:Inter,sans-serif;font-weight:500;text-decoration:none',
    );
    expect(before.css).toContain(
      '>article>[data-studio-part=heading]{font-family:Lato,sans-serif;font-weight:500;text-decoration:overline}',
    );
    expect(before.css).toContain('[data-studio-part=heading]::after{content:none}');
    title = 'Another page';
    const changed: StudioSiteStyle = {
      typography: {
        ...siteStyle.typography,
        h1: { default: { font: 'tahoma', color: '#abcdef' }, secondary: { font: 'urbanist' } },
      },
    };
    const after = await renderStudioWeb(page, { siteStyle: changed, resolveBinding });
    expect(after.html).toContain('Another page');
    expect(after.css).toContain('color:#abcdef;font-family:Urbanist,sans-serif;font-weight:500');
    expect(after.css).not.toContain('Times New Roman');
    expect(after.css).not.toContain('undefined');
    expect(page).toEqual(original);
  });

  it('supports six independent levels, responsive sizes and alignment-aware ornaments without scripts', async () => {
    const roots = Array.from({ length: 6 }, (_, i) => heading(`heading${i}`, i + 1));
    expect(roots.map((node) => studioTextLevel(node, 'heading'))).toEqual([
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
    ]);
    expect(studioTextLevel(block('title', blocks.card), 'heading')).toBe('h3');
    expect(studioTextLevel(block('title', blocks.article), 'heading')).toBe('h2');
    expect(studioTextLevel(block('text', blocks.richText), 'body')).toBe('body');
    expect(Object.keys(STUDIO_FONT_STACKS)).toEqual([...STUDIO_FONTS]);
    const { css, enhancements } = await renderStudioWeb(
      { roots },
      {
        siteStyle: {
          typography: {
            h1: {
              size: 52,
              tabletSize: 40,
              mobileSize: 28,
              lineHeight: 1.35,
              letterSpacing: -1.5,
              default: { decoration: 'line' },
              ruleWidth: 3,
              ruleGap: 8,
              ruleColor: '#556677',
              ruleLength: 60,
            },
            h6: { default: { decoration: 'bullet' }, ruleLength: 75, ruleWidth: 4, ruleGap: 7 },
          },
        },
      },
    );
    expect(css).toContain('h1{font-size:52px;letter-spacing:-1.5px;line-height:1.35}');
    expect(css).toContain(
      '@media (width<48rem){[data-studio-site]:is([data-studio-block],[data-studio-bar]) h1{font-size:28px}}',
    );
    expect(css).toContain(
      '@media (width>=48rem){@media (width<75rem){[data-studio-site]:is([data-studio-block],[data-studio-bar]) h1{font-size:40px}}}',
    );
    expect(css).toContain(
      'background:#556677;position:relative;inline-size:60%;block-size:3px;margin-inline:-60% 0;inset-inline-end:8px',
    );
    expect(css).toContain('margin-inline-end:-60%;inset-inline-start:8px');
    expect(css).toContain('inline-size:4px;block-size:0.75em;margin-inline:0 7px');
    expect(enhancements).toEqual([]);
  });

  it('aligns section children inline and restores the website gap outside a tablet override', async () => {
    const section = block('area', blocks.section);
    section.responsive = { spacing: { medium: 'comfortable' }, alignment: { medium: 'center' } };
    section.slots.content = [heading('title', 1)];
    const { css } = await renderStudioWeb({ roots: [section] }, { siteStyle: { spacing: 23 } });
    expect(css.match(/gap:23px;align-items:stretch;justify-items:stretch/gu)).toHaveLength(2);
    expect(css).toContain(
      'gap:1rem;align-items:center;justify-items:center}}@media (width>=75rem)',
    );
  });

  it('keeps site surfaces, nested layout defaults and motion separate from explicit block choices', async () => {
    const section = block('area', blocks.section);
    const stack = block('inside', blocks.stack);
    const card = block('panel', blocks.card);
    card.properties.design = { animation: 'slide', padding: 'compact' };
    card.motion = { duration: 830 };
    section.slots.content = [
      stack,
      card,
      block('action', blocks.callToAction),
      block('find', blocks.search),
    ];
    stack.properties.spacing = 'spacious';
    const { css, html, enhancements } = await renderStudioWeb(
      { roots: [section] },
      {
        siteStyle: {
          card: {
            padding: 33,
            align: 'center',
            color: '#334455',
            radius: 16,
            borderColor: '#abcd12',
            shadow: 'strong',
          },
          button: { background: '#ff00aa', radius: 7 },
          form: { color: '#112233', borderWidth: 3 },
          contentWidth: 1200,
          background: '#123456',
          spacing: 21,
          motion: { duration: 2000, direction: 'left', distance: 31, easing: 'linear', delay: 100 },
        },
      },
    );
    expect(css).toContain('>[data-studio-layout]{display:grid;gap:21px}');
    expect(css).toContain('>[data-studio-layout]{gap:2rem}');
    expect(css).toContain('max-inline-size:1200px');
    expect(css).toContain('background:#123456');
    expect(css).toContain(':not([data-studio-padding]){padding:33px}');
    expect(html).toContain('data-studio-padding="compact"');
    expect(css).toContain(':not([data-studio-align]){text-align:center}');
    expect(css).toContain('color:#334455;border-radius:16px;border:1px solid #abcd12;box-shadow:');
    expect(css).toContain(
      '[data-studio-part=action]:only-child{background:#ff00aa;border-radius:7px}',
    );
    expect(css).toContain('form input{color:#112233;border:3px solid currentColor}');
    expect(css).toContain('translateX(31px)');
    expect(css).toContain('830ms linear 100ms backwards');
    expect(enhancements).toHaveLength(1);
  });

  it('uses escaped header and footer content, ordinary links and an optional native compact menu', async () => {
    const page = { roots: [heading('main', 1)] };
    const siteStyle: StudioSiteStyle = {
      header: 'This & that',
      footer: 'Our "team"',
      menu: [{ label: 'A & B', url: '/news?a=1&b=2' }],
      navigation: { color: '#00abcd' },
      menuPosition: 'both',
    };
    const { html, css, enhancements } = await renderStudioWeb(page, { siteStyle });
    expect(html).toMatch(/^<header .*This &amp; that.*<h1 .*<footer .*Our "team".*<\/footer>$/u);
    expect(html.match(/data-studio-node=/gu)).toHaveLength(1);
    expect(html.match(/<summary>Menu<\/summary>/gu)).toHaveLength(2);
    expect(html).toContain('<a href="/news?a=1&amp;b=2">A &amp; B</a>');
    expect(css).toContain('color:#00abcd');
    expect(enhancements).toEqual([]);
    const wrapped = await renderStudioWeb(page, {
      siteStyle: { ...siteStyle, mobileMenu: 'wrap', menuPosition: 'footer' },
    });
    expect(wrapped.html).not.toContain('<details>');
    expect(wrapped.html.match(/<nav /gu)).toHaveLength(1);
  });

  it('renders ordered modules, independent header and footer settings and ordinary links without page nodes', async () => {
    const siteStyle: StudioSiteStyle = {
      headerStyle: {
        align: 'center',
        background: '#ddeeff',
        letterSpacing: 2.5,
        borderStyle: 'dotted',
      },
      footerStyle: { align: 'end', color: '#112233', transform: 'uppercase' },
      typography: { h2: { default: { font: 'serif', decoration: 'line' } } },
      button: { color: '#123456', borderWidth: 3, borderStyle: 'dashed' },
      modules: [
        { kind: 'heading', label: 'Hot & cold', position: 'header' },
        { kind: 'divider', position: 'both' },
        { kind: 'button', label: 'Read more', url: '/more', position: 'header' },
        { kind: 'text', label: 'Write to us', position: 'footer' },
        { kind: 'link', label: 'Contact', url: '/contact?x=y&z=2', position: 'footer' },
      ],
    };
    const { html, css, enhancements } = await renderStudioWeb({ roots: [] }, { siteStyle });
    expect(html).toContain(
      '<h2>Hot &amp; cold</h2><hr><a data-studio-site-button href="/more">Read more</a></header>',
    );
    expect(html).toContain(
      '<hr><span data-studio-site-text>Write to us</span><a href="/contact?x=y&amp;z=2">Contact</a></footer>',
    );
    expect(html).not.toContain('data-studio-node');
    expect(css).toContain(
      'background:#ddeeff;border:1px dotted currentColor;text-align:center;letter-spacing:2.5px',
    );
    expect(css).toContain('header[data-studio-bar]{justify-content:center}');
    expect(css).toContain(
      'footer[data-studio-bar]{color:#112233;text-align:end;text-transform:uppercase}',
    );
    expect(css).toContain(
      'a[data-studio-site-button]{color:#123456;border:3px dashed currentColor}',
    );
    expect(css).toContain('[data-studio-bar]) h2{font-family:Georgia,serif}');
    expect(enhancements).toEqual([]);
  });

  it('resets inherited ornaments for embedded rich headings and actions', async () => {
    const rich = block('body', blocks.richText);
    const button = block('button', blocks.callToAction);
    rich.typography = { body: { decoration: 'none' } };
    button.typography = { body: { decoration: 'underline' } };
    const { css } = await renderStudioWeb(
      { roots: [rich, button] },
      {
        siteStyle: {
          typography: {
            h2: { default: { decoration: 'line' } },
            body: { default: { decoration: 'bullet' } },
          },
        },
      },
    );
    expect(css).toContain('h1,h2,h3,h4,h5,h6,li:not(:has(p))))::after{content:none}');
    expect(css).toContain('[data-studio-part=action]:only-child::after{content:none}');
    expect(css).toContain('[data-studio-part=action]:only-child{text-decoration:underline}');
  });

  it('keeps legacy output identical and fails before resolving a binding on invalid style input', async () => {
    const page = { roots: [heading('title', 1)] };
    expect(await renderStudioWeb(page, { siteStyle: {} })).toEqual(await renderStudioWeb(page));
    const resolveBinding = vi.fn();
    for (const invalid of [
      { header: '<script>' },
      {
        modules: [{ kind: 'button', position: 'header', label: 'bad', url: 'javascript:alert(1)' }],
      },
      { menu: [{ label: 'News', url: 'javascript:alert(1)' }] },
      { typography: { h3: { default: { font: 'url(external)' } } } },
      { button: { background: 'red;display:none' } },
    ]) {
      await expect(
        renderStudioWeb(page, { siteStyle: invalid as StudioSiteStyle, resolveBinding }),
      ).rejects.toThrow();
    }
    expect(resolveBinding).not.toHaveBeenCalled();
  });
});
