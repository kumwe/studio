import { describe, expect, it } from 'vitest';
import type { MediaProvider } from '@kumwe/studio-media';
import type { MediaAsset, MediaPage, MediaQuery, MediaReference } from '@kumwe/studio-protocol';
import { StudioAuthoringControlRegistry } from '../src/index.js';

const FIRST_ASSET: MediaAsset = {
  byteSize: 1_024,
  contractVersion: '0.1-draft',
  filename: 'windhoek.jpg',
  id: 'media-1',
  kind: 'media-asset',
  mediaKind: 'image',
  mediaType: 'image/jpeg',
  metadata: { altText: 'Windhoek skyline', caption: 'Namibia' },
  revision: 'media-r1',
  state: 'ready',
};

const SECOND_ASSET: MediaAsset = {
  ...FIRST_ASSET,
  filename: 'swakopmund.jpg',
  id: 'media-2',
  metadata: { altText: 'Atlantic coast' },
  revision: 'media-r2',
};

class Provider implements MediaProvider {
  public readonly queries: MediaQuery[] = [];
  public missing = false;
  public lookups = 0;

  public get(assetId: string): Promise<MediaAsset | null> {
    this.lookups += 1;
    if (this.missing) return Promise.resolve(null);
    return Promise.resolve(assetId === SECOND_ASSET.id ? SECOND_ASSET : FIRST_ASSET);
  }

  public list(query: MediaQuery): Promise<MediaPage> {
    this.queries.push(structuredClone(query));
    return Promise.resolve({ assets: [FIRST_ASSET, SECOND_ASSET] });
  }

  public upload(): Promise<MediaAsset> {
    return Promise.resolve(FIRST_ASSET);
  }
}

function root(): HTMLDivElement {
  const element = document.createElement('div');
  document.body.append(element);
  return element;
}

function reference(asset: MediaAsset): MediaReference {
  return {
    accessibility: { altText: asset.metadata.altText ?? asset.filename, mode: 'informative' },
    assetId: asset.id,
    assetRevision: asset.revision,
    contractVersion: '0.1-draft',
    kind: 'media-reference',
    usage: 'studio.media/gallery',
  };
}

async function settle(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

describe('Studio media authoring controls', () => {
  it('browses through the host and keeps only an accessible canonical reference', async () => {
    const provider = new Provider();
    const holder = root();
    const changes: unknown[] = [];
    const control = await new StudioAuthoringControlRegistry({ media: { provider } }).mount(
      'studio.control/media-reference',
      {
        holder,
        mediaTypes: ['image/jpeg'],
        onChange: (change) => changes.push(change),
        usage: 'studio.media/hero',
        value: undefined,
      },
    );
    await settle();

    holder.querySelector<HTMLButtonElement>('[aria-label="Select windhoek.jpg (image)"]')?.click();
    const alt = holder.querySelector<HTMLInputElement>('[aria-label="Media alternative text"]');
    if (alt === null) throw new Error('Missing media alternative-text control.');
    alt.value = 'City at sunset';
    alt.dispatchEvent(new InputEvent('input', { bubbles: true }));

    expect(control.value()).toMatchObject({
      accessibility: { altText: 'City at sunset', mode: 'informative' },
      assetId: 'media-1',
      kind: 'media-reference',
      usage: 'studio.media/hero',
    });
    expect(JSON.stringify(control.value())).not.toMatch(/byteSize|filename|https?:|renditions/u);
    expect(provider.queries).toEqual([{ limit: 40, mediaTypes: ['image/jpeg'] }]);
    expect(changes).not.toHaveLength(0);
    control.destroy();
    holder.remove();
  });

  it('keeps browse and selection active while a browse-only host disables byte intake', async () => {
    const holder = root();
    const control = await new StudioAuthoringControlRegistry({
      media: { provider: new Provider(), uploadsEnabled: false },
    }).mount('studio.control/media-reference', { holder, value: undefined });
    await settle();

    expect(holder.querySelector<HTMLInputElement>('[aria-label="Upload media"]')?.disabled).toBe(
      true,
    );
    expect(
      holder.querySelector<HTMLButtonElement>('[aria-label="Select windhoek.jpg (image)"]')
        ?.disabled,
    ).toBe(false);
    control.destroy();
    holder.remove();
  });

  it('keeps optional card media compact, with a cancellable picker and editable framing', async () => {
    const provider = new Provider();
    const holder = root();
    holder.setAttribute('data-optional-media', '');
    const control = await new StudioAuthoringControlRegistry({ media: { provider } }).mount(
      'studio.control/media-reference',
      { holder, value: undefined },
    );
    const click = (label: string): void => {
      const target = holder.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
      if (!target) throw new Error('Missing button ' + label);
      target.click();
    };
    const field = (label: string): HTMLSelectElement | HTMLInputElement | HTMLTextAreaElement => {
      const target = holder.querySelector<
        HTMLSelectElement | HTMLInputElement | HTMLTextAreaElement
      >(`[aria-label="${label}"]`);
      if (!target) throw new Error('Missing input ' + label);
      return target;
    };
    const change = (label: string, value: string): void => {
      const target = field(label);
      target.value = value;
      target.dispatchEvent(new Event('change'));
    };

    expect(provider.queries).toHaveLength(0);
    click('Choose media');
    await settle();
    const search = field('Search media');
    search.value = 'Windhoek';
    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await settle();
    expect(provider.queries.at(-1)?.search).toBe('Windhoek');
    click('Select windhoek.jpg (image)');
    expect(holder.querySelector('[aria-label="Media library"]')).toBeNull();
    expect(holder.querySelector('[data-media-asset="media-1"]')?.textContent).toBe('windhoek.jpg');
    expect(holder.querySelector('summary')?.textContent).toBe('Caption and display');
    const alt = field('Media alternative text');
    alt.focus();
    for (const text of ['A city', 'A city at dusk']) {
      alt.value = text;
      alt.dispatchEvent(new Event('input'));
      expect(document.activeElement).toBe(alt);
    }
    expect(control.value()).toMatchObject({ accessibility: { altText: 'A city at dusk' } });
    holder.querySelector('summary')?.click();
    change('Media rendition fit', 'cover');
    change('Focal point', '100,0');
    expect(control.value()).toMatchObject({
      focalPoint: { x: 1, y: 0 },
      renditionIntent: { fit: 'cover', role: 'content' },
    });
    change('Focal point', 'custom');
    expect(holder.textContent).toContain('From left (%)');
    change('Media focal point x', '23.5');
    change('Media focal point y', '60');
    expect(control.value()).toMatchObject({ focalPoint: { x: 0.235, y: 0.6 } });
    change('Media rendition fit', 'fill');
    expect(field('Focal point').closest('[hidden]')).not.toBeNull();
    change('Media rendition fit', 'contain');
    expect(field('Focal point').closest('[hidden]')).toBeNull();
    click('Replace media');
    await settle();
    click('Cancel');
    expect(control.value()).toMatchObject({ assetId: FIRST_ASSET.id });
    click('Replace media');
    await settle();
    click('Select swakopmund.jpg (image)');
    expect(control.value()).toMatchObject({
      assetId: SECOND_ASSET.id,
      focalPoint: { x: 0.235, y: 0.6 },
      renditionIntent: { fit: 'contain' },
    });
    click('Clear media');
    expect(control.value()).toBeUndefined();
    expect(holder.querySelector('[aria-label="Choose media"]')).not.toBeNull();
    control.destroy();
    holder.remove();
  });

  it('preserves linked descriptions, crop, and preferred formats when changing image fit', async () => {
    const holder = root();
    holder.dataset.mediaFit = 'contain';
    const stored: MediaReference = {
      ...reference(FIRST_ASSET),
      accessibility: { mode: 'bound', altFieldPath: ['location', 'alt'] },
      cropIntent: { mode: 'aspect-ratio', width: 3, height: 2 },
      renditionIntent: { role: 'hero', preferredMediaTypes: ['image/webp'] },
    };
    const control = await new StudioAuthoringControlRegistry({
      media: { provider: new Provider() },
    }).mount('studio.control/media-reference', { holder, value: stored });
    await settle();
    expect(holder.textContent).toContain('linked content');
    expect(holder.querySelector('[aria-label="Media is decorative"]')).toBeNull();
    const fit = holder.querySelector<HTMLSelectElement>('[aria-label="Media rendition fit"]');
    if (!fit) throw new Error('Missing image fit.');
    expect(fit.selectedOptions[0]?.textContent).toContain('Show whole image');
    fit.value = 'cover';
    fit.dispatchEvent(new Event('change'));
    expect(control.value()).toEqual({
      ...stored,
      renditionIntent: { ...stored.renditionIntent, fit: 'cover' },
    });
    fit.value = '';
    fit.dispatchEvent(new Event('change'));
    expect(control.value()).toEqual(stored);
    control.destroy();
    holder.remove();
  });

  it('omits image-only settings for media sources that cannot render them', async () => {
    const holder = root();
    holder.setAttribute('data-media-source-only', '');
    const control = await new StudioAuthoringControlRegistry({
      media: { provider: new Provider() },
    }).mount('studio.control/media-reference', { holder, value: reference(FIRST_ASSET) });
    await settle();
    expect(holder.querySelector('[aria-label="Replace media"]')).not.toBeNull();
    expect(holder.querySelector('[aria-label="Media rendition fit"]')).toBeNull();
    expect(holder.querySelector('[aria-label="Focal point"]')).toBeNull();
    control.destroy();
    holder.remove();
  });

  it('shows framing for decorative cover backgrounds without caption or alt fields', async () => {
    const holder = root();
    holder.setAttribute('data-media-background', '');
    const control = await new StudioAuthoringControlRegistry({
      media: { provider: new Provider() },
    }).mount('studio.control/media-reference', { holder, value: reference(FIRST_ASSET) });
    await settle();
    expect(holder.querySelector('[aria-label="Media caption"]')).toBeNull();
    expect(holder.querySelector('[aria-label="Media alternative text"]')).toBeNull();
    expect(holder.querySelector('[aria-label="Media rendition fit"]')).not.toBeNull();
    expect(holder.querySelector('[aria-label="Focal point"]')).not.toBeNull();
    control.destroy();
    holder.remove();
  });

  it('keeps captions and framing with their own gallery items without extra asset requests', async () => {
    const holder = root();
    const provider = new Provider();
    const control = await new StudioAuthoringControlRegistry({ media: { provider } }).mount(
      'studio.control/media-collection',
      { holder, value: [reference(FIRST_ASSET), reference(SECOND_ASSET)] },
    );
    await settle();
    const focal = holder.querySelector<HTMLSelectElement>('[aria-label="Focal point 1"]');
    const caption = holder.querySelector<HTMLTextAreaElement>('[aria-label="Media 1 caption"]');
    if (focal === null || caption === null) throw new Error('Missing gallery controls.');
    focal.value = '0,100';
    focal.dispatchEvent(new Event('change'));
    caption.value = 'Evening';
    caption.dispatchEvent(new Event('input'));
    holder.querySelector<HTMLButtonElement>('[aria-label="Move media 1 down"]')?.click();
    expect(control.value()).toEqual([
      reference(SECOND_ASSET),
      {
        ...reference(FIRST_ASSET),
        focalPoint: { x: 0, y: 1 },
        accessibility: { ...reference(FIRST_ASSET).accessibility, caption: 'Evening' },
      },
    ]);
    expect(provider.lookups).toBe(0);
    expect(provider.queries).toHaveLength(1);
    control.destroy();
    holder.remove();
  });

  it('preserves orphan references and offers an explicit replacement path', async () => {
    const provider = new Provider();
    provider.missing = true;
    const holder = root();
    const stored = reference(FIRST_ASSET);
    const control = await new StudioAuthoringControlRegistry({ media: { provider } }).mount(
      'studio.control/media-reference',
      { holder, value: stored },
    );
    await settle();

    expect(holder.textContent).toContain('Select a replacement');
    expect(holder.querySelector('[aria-label="Replace media"]')).not.toBeNull();
    expect(control.value()).toEqual(stored);
    control.destroy();
    holder.remove();
  });

  it('adds, reorders, describes, and removes carousel media without library state', async () => {
    const provider = new Provider();
    const holder = root();
    const control = await new StudioAuthoringControlRegistry({ media: { provider } }).mount(
      'studio.control/media-collection',
      { holder, value: [reference(FIRST_ASSET), reference(SECOND_ASSET)] },
    );

    holder.querySelector<HTMLButtonElement>('[aria-label="Move media 1 down"]')?.click();
    expect(control.value()).toEqual([reference(SECOND_ASSET), reference(FIRST_ASSET)]);
    const alt = holder.querySelector<HTMLInputElement>('[aria-label="Media 1 alternative text"]');
    if (alt === null) throw new Error('Missing collection alternative-text control.');
    alt.value = 'Coastal city';
    alt.dispatchEvent(new Event('change', { bubbles: true }));
    expect((control.value() as readonly MediaReference[])[0]?.accessibility).toEqual({
      altText: 'Coastal city',
      mode: 'informative',
    });
    holder.querySelector<HTMLButtonElement>('[aria-label="Remove media 2"]')?.click();
    expect(control.value()).toHaveLength(1);
    control.destroy();
    holder.remove();
  });

  it('keeps every media affordance read-only for dynamic bindings', async () => {
    const holder = root();
    const control = await new StudioAuthoringControlRegistry({
      media: { provider: new Provider() },
    }).mount('studio.control/media-reference', {
      binding: {
        onError: 'error',
        onNull: 'empty',
        source: { id: 'product-image', kind: 'resource-reference', resourceType: 'app/product' },
        transforms: [],
      },
      holder,
      value: reference(FIRST_ASSET),
    });
    await settle();

    expect(control.readOnly).toBe(true);
    expect(
      [...holder.querySelectorAll<HTMLInputElement | HTMLButtonElement>('input,button')].every(
        (element) => element.disabled,
      ),
    ).toBe(true);
    control.destroy();
    holder.remove();
  });

  it('requires host-injected media custody services', async () => {
    const holder = root();
    await expect(
      new StudioAuthoringControlRegistry().mount('studio.control/media-reference', {
        holder,
        value: undefined,
      }),
    ).rejects.toThrow(/host-injected media services/u);
    holder.remove();
  });

  it('rejects asset bytes, URLs, and unknown media-reference members', async () => {
    const holder = root();
    await expect(
      new StudioAuthoringControlRegistry({ media: { provider: new Provider() } }).mount(
        'studio.control/media-reference',
        {
          holder,
          value: { ...reference(FIRST_ASSET), url: 'https://assets.invalid/media-1' },
        },
      ),
    ).rejects.toThrow(/unknown member url/u);
    holder.remove();
  });
});
