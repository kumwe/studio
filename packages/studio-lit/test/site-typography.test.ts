import { createCoreProductionPatterns, parseStudioSiteStyle } from '@kumwe/studio-core';
import type { StudioSiteStyle, StudioSiteTextPart, StudioTextStyle } from '@kumwe/studio-protocol';
import { render } from 'lit';
import { afterEach, describe, expect, it } from 'vitest';
import { renderSiteTypography } from '../src/site-typography.js';
import { renderTextStyle } from '../src/text-style.js';

afterEach(() => document.body.replaceChildren());

function fixture() {
  const panel = document.body.appendChild(document.createElement('div'));
  function find(selector: string) {
    const element = panel.querySelector<HTMLElement>(selector);
    if (!element) throw new Error('Missing ' + selector);
    return element;
  }
  function field(selector: string) {
    const element = find(selector);
    if (!(element instanceof HTMLInputElement || element instanceof HTMLSelectElement))
      throw new Error('Missing field ' + selector);
    return element;
  }
  function change(selector: string, value: string) {
    const element = field(selector);
    element.value = value;
    element.dispatchEvent(new Event('change'));
  }
  return { panel, find, field, change };
}

describe('Site typography', () => {
  it('sets named fonts, color and decorations, controls responsive metrics and resets just one level', () => {
    const { panel, find, field, change } = fixture();
    let site: StudioSiteStyle = { link: '#123456' };
    let level: StudioSiteTextPart = 'h1';
    function draw() {
      render(
        renderSiteTypography({
          site,
          level,
          message: (key) => key,
          onLevel(id) {
            level = id;
            draw();
          },
          onChange(next) {
            site = parseStudioSiteStyle(next);
            draw();
          },
        }),
        panel,
      );
    }
    draw();
    expect(panel.querySelectorAll('[name=level] option')).toHaveLength(7);
    change('[data-role=default] [name=font]', 'serif');
    change('[data-role=secondary] [name=font]', 'classic');
    change('[data-role=tertiary] [name=font]', 'sans');
    change('[data-role=default] [name=decoration]', 'line');
    change('[data-role=tertiary] [name=decoration]', 'bullet');
    change('[data-role=secondary] .text-hex', 'abc');
    change('[name=ruleWidth]', '3');
    change('[name=ruleWidth]', '300');
    change('[name=ruleLength]', '90');
    change('[name=size]', '54');
    change('[name=mobileSize]', '30');
    change('[name=tabletSize]', '36');
    change('[name=lineHeight]', '1.2');
    change('[name=letterSpacing]', '-0.5');
    change('[name=weight]', 'medium');
    expect(site.typography?.h1).toEqual({
      default: { font: 'serif', decoration: 'line' },
      secondary: { font: 'classic', color: '#aabbcc' },
      tertiary: { font: 'sans', decoration: 'bullet' },
      size: 54,
      mobileSize: 30,
      tabletSize: 36,
      letterSpacing: -0.5,
      lineHeight: 1.2,
      weight: 'medium',
      ruleWidth: 3,
      ruleLength: 90,
    });
    const roleSummary = find('[data-role=secondary] summary');
    roleSummary.click();
    find('[data-role=secondary] .reset-role').click();
    expect(document.activeElement).toBe(roleSummary);
    expect(site.typography?.h1?.secondary).toBeUndefined();
    expect(site.typography?.h1?.default?.font).toBe('serif');
    expect(site.typography?.h1?.tertiary?.font).toBe('sans');
    expect(site.typography?.h1?.size).toBe(54);
    change('[name=level]', 'h2');
    expect(field('[name=size]').value).toBe('');
    const search = field('[data-role=default] [type=search]');
    search.value = 'uRb';
    search.dispatchEvent(new Event('input'));
    expect(find('button[data-face=opensans]').hidden).toBe(true);
    const urbanist = find('button[data-face=urbanist]');
    expect(urbanist.hidden).toBe(false);
    urbanist.click();
    change('[name=level]', 'h1');
    expect(field('[name=size]').value).toBe('54');
    find('.text-style-header button').click();
    expect(site).toEqual({
      link: '#123456',
      typography: { h2: { default: { font: 'urbanist' } } },
    });
    change('[name=level]', 'h2');
    change('[data-role=default] [name=font]', '');
    expect(site).toEqual({ link: '#123456' });
  });

  it('stores role references, shows the correct per-level source, and returns to site or page defaults', () => {
    const section = createCoreProductionPatterns().find((item) => item.id === 'studio.pattern/hero')
      ?.roots[0];
    const node = section?.slots.content?.[0]?.slots.items?.find((item) => item.id === 'hero-title');
    if (!node) throw new Error('Missing heading fixture');
    const heading = node;
    const { panel, find, field, change } = fixture();
    const site: StudioSiteStyle = {
      typography: {
        h1: {
          default: { font: 'inter' },
          secondary: { font: 'urbanist', color: '#987654' },
          tertiary: { decoration: 'line' },
        },
      },
    };
    let local: StudioTextStyle = {};
    let opened: StudioSiteTextPart | undefined;
    function draw() {
      render(
        renderTextStyle({
          node: { ...heading, properties: { level: 1 }, typography: { heading: local } },
          page: { heading: { font: 'secondary' } },
          site,
          baseFont: 'system',
          baseColor: '#18202a',
          parts: ['heading'],
          part: 'heading',
          disabled: false,
          message: (key) => key,
          onPart: () => undefined,
          onChange(style) {
            local = style;
            draw();
          },
          onSite(id) {
            opened = id;
          },
        }),
        panel,
      );
    }
    draw();
    expect(find('[data-style=font] option').textContent).toContain(
      'style-page · studio.shell/type-secondary · Urbanist',
    );
    expect(find('[data-style=color] option').textContent).toContain('#18202a');
    expect(find('[data-style=decoration] option').textContent).toContain('text-style-none');
    change('[data-style=font]', 'default');
    change('[data-style=color]', 'secondary');
    change('[data-style=decoration]', 'tertiary');
    expect(local).toEqual({ font: 'default', color: 'secondary', decoration: 'tertiary' });
    expect(field('#color-picker').value).toBe('#987654');
    expect(find('[data-style=font] [value=default]').textContent).toContain('Inter');
    find('.edit-global-type').click();
    expect(opened).toBe('h1');
    change('[data-style=font]', '');
    change('.text-hex', '8ac');
    expect(local).toEqual({ color: '#88aacc', decoration: 'tertiary' });
    find('.text-style-header button').click();
    expect(local).toEqual({});
  });
});
