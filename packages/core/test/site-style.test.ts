import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import { protocolSchemas, type StudioSiteStyle } from '@kumwe/studio-protocol';
import { parseStudioSiteStyle, parseStudioTypography, STUDIO_FONTS } from '../src/index.js';

const ajv = new Ajv2020({ allErrors: true, strict: true });
for (const schema of protocolSchemas) ajv.addSchema(schema);
const validate = ajv.getSchema(
  'https://schemas.kumwe.org/studio/v1/theme.schema.json#/$defs/siteStyle',
);
const local = ajv.getSchema(
  'https://schemas.kumwe.org/studio/v1/blueprint.schema.json#/$defs/typography',
);

describe('site design contract', () => {
  it('parses a complete bounded profile without retaining input references', () => {
    const source: StudioSiteStyle = {
      typography: {
        h1: {
          default: { font: 'serif', color: '#1A135F', decoration: 'line' },
          secondary: { font: 'classic', decoration: 'bullet' },
          tertiary: { font: 'sans' },
          weight: 'medium',
          style: 'italic',
          size: 256,
          tabletSize: 72,
          mobileSize: 8,
          lineHeight: 1.25,
          letterSpacing: -0.75,
          ruleColor: '#e1a345',
          ruleLength: 100,
          ruleGap: 0,
          ruleWidth: 2,
        },
        h2: { default: { font: 'urbanist' } },
        body: { default: { font: 'inter' } },
      },
      button: { radius: 4, color: '#ffffff', background: '#268465', padding: 12 },
      card: { borderColor: '#aa8899', borderWidth: 1, shadow: 'soft' },
      form: { padding: 128 },
      navigation: { shadow: 'none' },
      spacing: 0,
      link: '#FF00FF',
      motion: { duration: 350, direction: 'up' },
      contentWidth: 1280,
      mobileMenu: 'collapse',
      menuPosition: 'both',
      header: '🏜️ Windhoek',
      headerStyle: { transform: 'uppercase', letterSpacing: 0.5, align: 'center' },
      footerStyle: { borderStyle: 'dotted', align: 'end' },
      modules: [
        { kind: 'heading', position: 'header', label: 'Tours' },
        { kind: 'link', position: 'both', label: 'Help', url: '/help' },
        { kind: 'divider', position: 'footer' },
        { kind: 'button', position: 'footer', label: 'Schedule', url: '#schedule' },
        { kind: 'text', position: 'both', label: 'Open weekdays' },
      ],
      footer: '© 2026',
      menu: [
        { label: 'Home', url: '/' },
        { label: 'Tour', url: '/tour?id=1&lang=af' },
        { label: 'Contact', url: '#email' },
        { label: 'Support', url: 'https://help.example.org:443/a' },
      ],
    };
    expect(validate?.(source), ajv.errorsText(validate?.errors)).toBe(true);
    const parsed = parseStudioSiteStyle(source);
    expect(parsed).toStrictEqual(source);
    expect(parsed.typography?.h1?.secondary).not.toBe(source.typography?.h1?.secondary);
    expect(parsed.modules?.[1]).not.toBe(source.modules?.[1]);
    expect(parsed.menu?.[0]).not.toBe(source.menu?.[0]);
    expect(parsed.motion).not.toBe(source.motion);
    expect(parseStudioSiteStyle({})).toStrictEqual({});
  });

  it('keeps the font inventory in sync and reserves role references for page and block choices', () => {
    for (const font of STUDIO_FONTS) {
      const style = { typography: { h6: { default: { font } } } };
      expect(validate?.(style)).toBe(true);
      expect(parseStudioSiteStyle(style)).toStrictEqual(style);
      expect(local?.({ body: { font } })).toBe(true);
      expect(parseStudioTypography({ body: { font } }).body?.font).toBe(font);
    }
    for (const role of ['default', 'secondary', 'tertiary']) {
      const typography = { heading: { font: role, color: role, decoration: role } };
      expect(local?.(typography)).toBe(true);
      expect(parseStudioTypography(typography)).toStrictEqual(typography);
    }
  });

  it('rejects unsafe or ambiguous profiles in both the schema and runtime parser', () => {
    for (const invalid of [
      null,
      [],
      { css: 'body{}' },
      { typography: { h7: {} } },
      { typography: { h4: { size: 257 } } },
      { typography: { h2: { secondary: { font: 'tertiary' } } } },
      { typography: { h3: { default: { decoration: 'default' } } } },
      { typography: { body: { tertiary: { color: 'secondary' } } } },
      { typography: { h6: { default: { font: 'url(example)' } } } },
      { typography: { h5: { letterSpacing: Infinity } } },
      { typography: { h2: { lineHeight: 0 } } },
      { typography: { h1: { ruleColor: 'red;' } } },
      { typography: { h1: { ruleLength: 101 } } },
      { card: { radius: 1.5 } },
      { card: { borderWidth: 13 } },
      { button: { background: 'var(--css)' } },
      { motion: { duration: 99999 } },
      { header: '<img src="bad">' },
      { footer: '😀'.repeat(501) },
      { headerStyle: { transform: 'rotate(30deg)' } },
      { footerStyle: { align: 'left' } },
      { card: { borderStyle: 'hidden' } },
      { button: { letterSpacing: -6 } },
      { modules: Array.from({ length: 33 }, () => ({ kind: 'divider', position: 'header' })) },
      ...[
        { kind: 'link', position: 'both', label: 'Help' },
        { kind: 'button', position: 'both', label: 'Help', url: 'javascript:alert(1)' },
        { kind: 'divider', position: 'header', label: 'Extra' },
        { kind: 'text', position: 'footer', label: 'Test', url: '/' },
        { kind: 'heading', position: 'footer', label: '<b>Test</b>' },
        { kind: 'heading', position: 'footer' },
        { kind: 'text', position: 'footer', label: 'x'.repeat(121) },
        { kind: 'embed', position: 'both' },
        { kind: 'divider', position: 'article' },
        { kind: 'divider' },
      ].map((module) => ({ modules: [module] })),
      { menu: [{ url: '/' }] },
      { menu: [{ label: '', url: '/' }] },
      { menu: Array.from({ length: 33 }, () => ({ label: 'Home', url: '/' })) },
      ...[
        'javascript:alert(1)',
        'data:text/html,Hello',
        '//elsewhere',
        '/\\elsewhere',
        '/a\nb',
        'https://x@y',
        'https://example.org/"',
        'http://example.org',
      ].map((url) => ({ menu: [{ label: 'Link', url }] })),
    ]) {
      expect(validate?.(invalid)).toBe(false);
      expect(() => parseStudioSiteStyle(invalid)).toThrow();
    }
  });
});
