import { createCoreProductionPatterns, parseStudioSiteStyle } from '@kumwe/studio-core';
import type { StudioSiteStyle } from '@kumwe/studio-protocol';
import { render } from 'lit';
import { afterEach, describe, expect, it } from 'vitest';
import { renderSiteControls } from '../src/site-controls.js';

afterEach(() => document.body.replaceChildren());

function mount(
  section: Parameters<typeof renderSiteControls>[0]['section'],
  initial: StudioSiteStyle = {},
  region?: 'header' | 'footer',
) {
  const container = document.body.appendChild(document.createElement('div'));
  let style = initial;
  function redraw() {
    render(
      renderSiteControls({
        section,
        site: style,
        region,
        message: (key) => key,
        onChange(next) {
          style = parseStudioSiteStyle(next);
          redraw();
        },
      }),
      container,
    );
  }
  redraw();
  function find(selector: string) {
    const element = container.querySelector<HTMLElement>(selector);
    if (!element) throw new Error('Missing ' + selector);
    return element;
  }
  function change(selector: string, value: string) {
    const input = find(selector);
    if (!(input instanceof HTMLInputElement || input instanceof HTMLSelectElement))
      throw new Error(selector);
    input.value = value;
    input.dispatchEvent(new Event('change'));
  }
  return { container, find, change, style: () => style };
}

describe('Site-wide settings', () => {
  it('keeps page width in Layout and puts navigation settings with the links', () => {
    const menu = [{ label: 'News', url: '/news' }];
    const { style, change, container } = mount('layout', { menu });
    change('[name=contentWidth]', '2600');
    expect(style()).toEqual({ menu });
    change('[name=contentWidth]', '1080');
    expect(style()).toEqual({ menu, contentWidth: 1080 });
    expect(container.querySelector('[name=menuPosition], [name=mobileMenu]')).toBeNull();
  });

  it('shows placement and mobile behavior as soon as the first menu link is added', () => {
    const { style, change, container, find } = mount('menus', { contentWidth: 1080 });
    const placement = () => container.querySelector('[name=menuPosition], [name=mobileMenu]');
    expect(placement()).toBeNull();
    change('form [name=label]', 'News');
    change('form [name=url]', '/news');
    find('form').dispatchEvent(new Event('submit', { cancelable: true }));
    expect(find('[name=menuPosition]')).toHaveProperty('value', 'header');
    expect(find('[name=mobileMenu]')).toHaveProperty('value', 'collapse');
    change('[name=mobileMenu]', 'wrap');
    change('[name=menuPosition]', 'both');
    expect(style()).toEqual({
      menu: [{ label: 'News', url: '/news' }],
      contentWidth: 1080,
      mobileMenu: 'wrap',
      menuPosition: 'both',
    });
    find('details button:last-child').click();
    expect(placement()).toBeNull();
  });

  it('starts new links in the current region without moving an existing menu', () => {
    for (const existing of [undefined, 'header'] as const) {
      const { style, change, find } = mount(
        'menus',
        existing ? { menuPosition: existing, menu: [{ label: 'Home', url: '/' }] } : {},
        'footer',
      );
      change('form [name=label]', 'News');
      change('form [name=url]', '/news');
      find('form').dispatchEvent(new Event('submit', { cancelable: true }));
      expect(style().menuPosition).toBe(existing ?? 'footer');
    }
  });

  it('keeps an optional caption separate from dynamic footer content', () => {
    const footerBlocks = createCoreProductionPatterns().find(
      (item) => item.id === 'studio.pattern/article',
    )?.roots;
    const title = footerBlocks?.[0]?.slots.items?.[0];
    if (!footerBlocks || !title) throw new Error('Missing article title');
    title.bindings.text = {
      source: { kind: 'entry-field', fieldPath: ['title'] },
      onError: 'error',
      onNull: 'empty',
      transforms: [],
    };
    const before = structuredClone(footerBlocks);
    const { find, change, style } = mount('footerStyle', { footerBlocks });
    const caption = find('[name=footer]').closest('details');
    expect(caption?.open).toBe(false);
    caption?.querySelector('summary')?.click();
    change('[name=footer]', 'Contact');
    change('[name=align]', 'center');
    expect(style()).toEqual({
      footerBlocks: before,
      footer: 'Contact',
      footerStyle: { align: 'center' },
    });
    const reopened = mount('footerStyle', style());
    expect(reopened.find('[name=footer]').closest('details')?.open).toBe(true);
    reopened.change('[name=footer]', '');
    expect(reopened.style()).toEqual({ footerBlocks: before, footerStyle: { align: 'center' } });
  });

  it('edits shared header and footer text with independent advanced controls', () => {
    const header = mount('headerStyle');
    header.change('[name=header]', ' Studio ');
    header.change('[name=letterSpacing]', '1.25');
    header.change('[name=borderStyle]', 'dashed');
    header.change('[name=transform]', 'uppercase');
    header.change('[name=align]', 'end');
    const footer = mount('footerStyle', header.style());
    footer.change('[name=footer]', '<b>Kumwe</b>');
    expect(footer.style().footer).toBeUndefined();
    footer.change('[name=footer]', 'Contact');
    footer.change('[name=letterSpacing]', '31');
    footer.change('[name=align]', 'center');
    expect(footer.style()).toEqual({
      header: 'Studio',
      footer: 'Contact',
      headerStyle: {
        letterSpacing: 1.25,
        borderStyle: 'dashed',
        transform: 'uppercase',
        align: 'end',
      },
      footerStyle: { align: 'center' },
    });
  });

  it('groups surface controls and resets presentation without clearing a shared caption or menu', () => {
    const original = { footer: 'Contact', menu: [{ label: 'Home', url: '/' }] };
    const { find, change, style } = mount('footerStyle', original);
    const reset = find('.text-style-header button');
    expect(reset).toHaveProperty('disabled', true);
    expect(find('[name=borderWidth]').closest('details')).toBe(
      find('[name=shadow]').closest('details'),
    );
    expect(find('[name=align]').closest('details')).not.toBe(
      find('[name=borderStyle]').closest('details'),
    );
    change('[name=borderStyle]', 'dashed');
    change('[name=align]', 'center');
    expect(reset).toHaveProperty('disabled', false);
    reset.click();
    expect(style()).toEqual(original);
  });

  it('only shows saved items in the region where they appear and never offers a creation form', () => {
    const site: StudioSiteStyle = {
      modules: [{ kind: 'text', position: 'footer', label: 'Contact' }],
    };
    for (const section of ['headerStyle', 'footerStyle'] as const) {
      expect(mount(section).container.querySelector('.site-shared, form')).toBeNull();
    }
    expect(mount('headerStyle', site).container.querySelector('.site-shared')).toBeNull();
    const { container, find } = mount('footerStyle', site);
    expect(find('.site-shared')).toHaveProperty('open', false);
    expect(find('.site-shared [name=label]')).toHaveProperty('value', 'Contact');
    expect(container.querySelector('form, [name=url], [name=kind]')).toBeNull();
  });

  it('edits and reorders saved shared items without disturbing the other region, blocks or menu', async () => {
    const menu = [{ label: 'Docs', url: '/docs' }];
    const footerBlocks = createCoreProductionPatterns().find(
      (item) => item.id === 'studio.pattern/article',
    )?.roots;
    if (!footerBlocks) throw new Error('Missing article');
    const header = { kind: 'heading', position: 'header', label: 'News' } as const;
    const link = { kind: 'button', position: 'both', label: 'Help', url: '/help' } as const;
    const divider = { kind: 'divider', position: 'footer' } as const;
    const { change, style, find, container } = mount('footerStyle', {
      menu,
      footerBlocks,
      modules: [link, header, divider],
    });
    find('.site-shared > summary').click();
    find('details[name=site-item] summary').click();
    expect(container.querySelectorAll('details[name=site-item]')).toHaveLength(2);
    change('[name=url]', '//external.example/path');
    expect(style().modules?.[0]).toEqual(link);
    expect(find('[name=url] + small').textContent).toBe('studio.shell/site-control-addresses');
    change('[name=label]', 'Support');
    change('[name=url]', 'https://example.org/help');
    const updated = { ...link, label: 'Support', url: 'https://example.org/help' };
    find('.site-menu-actions button:nth-child(2)').click();
    await Promise.resolve();
    expect(style()).toEqual({ menu, footerBlocks, modules: [divider, updated, header] });
    expect(document.activeElement).toBe(find('details[name=site-item][open] summary'));
    expect(document.activeElement?.textContent).toContain('Support');
    change('details[name=site-item][open] [name=position]', 'header');
    await Promise.resolve();
    expect(document.activeElement?.textContent).toContain('studio.shell/site-control-divider');
    find('.site-menu-actions button:last-child').click();
    await Promise.resolve();
    expect(container.querySelector('.site-shared')).toBeNull();
    expect(document.activeElement).toBe(
      find('[name=footer]').closest('details')?.querySelector('summary'),
    );
    expect(style()).toEqual({
      menu,
      footerBlocks,
      modules: [{ ...updated, position: 'header' }, header],
    });
  });

  it('keeps an intervening footer item in place when swapping two shared items in the header', () => {
    const first = { kind: 'text', position: 'both', label: 'Hello' } as const;
    const footer = { kind: 'divider', position: 'footer' } as const;
    const last = { kind: 'text', position: 'both', label: 'Goodbye' } as const;
    const { find, style } = mount('headerStyle', { modules: [first, footer, last] });
    find('.site-menu-actions button:nth-child(2)').click();
    expect(style().modules).toEqual([last, footer, first]);
  });

  it('keeps draft links until a valid destination is added and preserves focus through moves', async () => {
    const home = { label: 'Home', url: '/' };
    const { style, find, change } = mount('menus', { menu: [home] });
    const form = find('form');
    change('form [name=label]', 'Team');
    change('form [name=url]', 'javascript:alert(0)');
    const submit = () => form.dispatchEvent(new Event('submit', { cancelable: true }));
    submit();
    expect(style().menu).toEqual([home]);
    expect(find('form [name=url] + small').textContent).toBe('studio.shell/site-control-addresses');
    expect(find('form [name=label]')).toHaveProperty('value', 'Team');
    change('form [name=url]', '#team');
    submit();
    expect(style().menu).toEqual([home, { label: 'Team', url: '#team' }]);
    find('details').setAttribute('open', '');
    change('details [name=url]', '//example.org');
    change('details [name=label]', 'Welcome');
    find('details button:nth-child(2)').click();
    await Promise.resolve();
    expect(style().menu).toEqual([
      { label: 'Team', url: '#team' },
      { label: 'Welcome', url: '/' },
    ]);
    expect(find('details[open] summary').textContent.trim()).toBe('Welcome');
    find('details[open] button:last-child').click();
    expect(style().menu).toEqual([{ label: 'Team', url: '#team' }]);
    find('details button:last-child').click();
    expect(style()).toEqual({});
  });

  it('sets and clears global defaults without modifying the previous style', () => {
    const initial = { link: '#f6aabb', typography: { h1: { size: 32 } } };
    const { change, find, style } = mount('global', initial);
    change('.text-hex', '#abc');
    change('[name=spacing]', '0');
    find('#site-link ~ button').click();
    expect(style()).toEqual({ background: '#aabbcc', spacing: 0, typography: initial.typography });
    expect(initial).toEqual({ link: '#f6aabb', typography: { h1: { size: 32 } } });
  });

  it.each(['card', 'form', 'button', 'navigation'] as const)(
    'edits and resets %s surfaces',
    (section) => {
      const { change, find, style, container } = mount(section);
      change('#site-color', '#012345');
      change('[name=borderWidth]', '0');
      expect(container.querySelector('#site-borderColor')).toBeNull();
      change('[name=shadow]', 'soft');
      expect(style()).toEqual({ [section]: { color: '#012345', borderWidth: 0, shadow: 'soft' } });
      change('[name=borderWidth]', '');
      change('[name=shadow]', '');
      find('#site-color ~ button').click();
      expect(style()).toEqual({});
    },
  );

  it('shares the motion bounds and clears just the global motion defaults', () => {
    const { style, change, find } = mount('motion', { spacing: 24 });
    change('[name=duration]', '650');
    change('[name=direction]', 'right');
    change('[name=delay]', '7500');
    expect(style()).toEqual({ spacing: 24, motion: { duration: 650, direction: 'right' } });
    find('button').click();
    expect(style()).toEqual({ spacing: 24 });
  });
});
