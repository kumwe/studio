import { describe, it, expect } from 'vitest';
import { CORE_PRODUCTION_BLOCK_TYPES as blocks } from '@kumwe/studio-core';
import type { BlueprintNode, StudioTypography } from '@kumwe/studio-protocol';
import { renderStudioWeb } from '../src/index.js';

function block(id: string, type: BlueprintNode['type']): BlueprintNode {
  return {
    authoring: { mode: 'content' },
    id,
    type,
    properties: {},
    bindings: {},
    slots: {},
    version: '1.0.0',
  };
}

describe('page styles', () => {
  it('inherits through nested containers, keeps local exceptions per setting and does not rewrite the document', async () => {
    const section = block('section', blocks.section);
    const card = block('card', blocks.card);
    const badge = block('badge', blocks.badge);
    card.typography = { heading: { font: 'mono' }, body: { decoration: 'none' } };
    section.slots.content = [card, badge];
    const page = {
      roots: [section],
      typography: {
        heading: { font: 'serif', color: '#223344' },
        body: { font: 'classic', decoration: 'underline' },
      } satisfies StudioTypography,
    };
    const original = structuredClone(page);
    const { css } = await renderStudioWeb(page);
    expect(css).toContain(
      '>article>[data-studio-part=heading]{color:#223344;font-family:ui-monospace,monospace}',
    );
    expect(css).toContain('font-family:"Times New Roman",Times,serif;text-decoration:none');
    expect(css).toContain(
      '>[data-studio-badge]{font-family:"Times New Roman",Times,serif;text-decoration:underline}',
    );
    expect(page).toEqual(original);
    delete card.typography;
    expect((await renderStudioWeb(page)).css).toContain(
      '>article>[data-studio-part=heading]{color:#223344;font-family:Georgia,serif}',
    );
    expect((await renderStudioWeb({ roots: [section] })).css).not.toContain('#223344');
  });
  it('rejects invalid styling independently for each layer', async () => {
    const badge = block('badge', blocks.badge);
    const invalid = { body: { color: 'red;outline:0;position:fixed' } };
    const valid = { body: { color: '#123456' } };
    for (const [local, page] of [
      [invalid, valid],
      [valid, invalid],
    ] as const) {
      badge.typography = local;
      const { css } = await renderStudioWeb({ roots: [badge], typography: page });
      expect(css).toContain('>[data-studio-badge]{color:#123456}');
      expect(css).not.toContain('red;outline:0;position:fixed');
    }
  });
  it('uses the selected badge tone at each width and leaves solid ink legible', async () => {
    const badge = block('badge', blocks.badge);
    badge.properties = { appearance: 'soft', tone: 'information' };
    badge.responsive = {
      appearance: { medium: 'solid', expanded: 'outline' },
      tone: { medium: 'success', expanded: 'warning' },
    };
    const { css } = await renderStudioWeb({ roots: [badge] });
    expect(css).toContain('color:var(--studio-badge-information,#1554b8)');
    expect(css).toContain('background:#11754b;color:white;border:0');
    expect(css).toContain(
      'color:var(--studio-badge-warning,#965400);border:1px solid var(--studio-badge-warning,#965400)',
    );
  });
});
