import {
  StudioMediaFieldController,
  type MediaProvider,
  type MediaUploadTransport,
  type StudioMediaFieldState,
} from '@kumwe/studio-media';
import type { MediaAsset, MediaReference } from '@kumwe/studio-protocol';
import { validateMediaReference } from '@kumwe/studio-media';
import type {
  StudioAuthoringControlHandle,
  StudioAuthoringControlOptions,
} from './authoring-controls.js';

export interface StudioMediaAuthoringServices {
  provider: MediaProvider;
  /** Allocate one isolated upload lifecycle per mounted media control. */
  uploadTransportFactory?: () => MediaUploadTransport;
  /** Advanced direct-composition seam retained for host-neutral controls. */
  uploadTransport?: MediaUploadTransport;
  /** Explicitly disable byte intake when the host exposes browse-only media. */
  uploadsEnabled?: boolean;
}

export function mountStudioMediaReferenceControl(
  options: StudioAuthoringControlOptions,
  services: StudioMediaAuthoringServices,
): StudioAuthoringControlHandle<MediaReference | undefined> {
  return new StudioMediaReferenceControl(options, services);
}

export function mountStudioMediaCollectionControl(
  options: StudioAuthoringControlOptions,
  services: StudioMediaAuthoringServices,
): StudioAuthoringControlHandle<readonly MediaReference[]> {
  return new StudioMediaCollectionControl(options, services);
}

class StudioMediaReferenceControl implements StudioAuthoringControlHandle<
  MediaReference | undefined
> {
  readonly #controller: StudioMediaFieldController;
  readonly #holder: HTMLElement;
  readonly #onChange: StudioAuthoringControlOptions['onChange'];
  readonly #unsubscribe: () => void;
  readonly #uploadsEnabled: boolean;
  public readonly readOnly: boolean;
  #error: string | undefined;
  #lastValid: MediaReference | undefined;
  readonly #mode: 'single' | 'collection' | number;
  #browsing: boolean;
  #editing = false;

  public constructor(
    options: StudioAuthoringControlOptions,
    services: StudioMediaAuthoringServices,
    // A numbered gallery item shares the picker but owns its own usage settings.
    mode: 'single' | 'collection' | number = 'single',
  ) {
    this.#holder = group(options.holder, 'Media picker');
    this.#mode = mode;
    this.#onChange = options.onChange;
    this.#uploadsEnabled = services.uploadsEnabled !== false;
    this.#lastValid = optionalReference(options.value);
    const uploadTransport =
      typeof mode === 'number'
        ? undefined
        : (services.uploadTransportFactory?.() ?? services.uploadTransport);
    this.#controller = new StudioMediaFieldController({
      ...(options.binding === undefined ? {} : { binding: options.binding }),
      ...(options.mediaTypes === undefined ? {} : { mediaTypes: [...options.mediaTypes] }),
      onChange: (state) => this.#acceptChange(state),
      provider: services.provider,
      ...(options.readOnly === undefined ? {} : { readOnly: options.readOnly }),
      ...(uploadTransport === undefined ? {} : { uploadTransport }),
      usage: options.usage ?? this.#lastValid?.usage ?? 'studio.media/content',
      ...(this.#lastValid === undefined ? {} : { value: this.#lastValid }),
    });
    this.readOnly = this.#controller.state.readOnly;
    this.#browsing =
      !this.readOnly &&
      this.#lastValid === undefined &&
      !options.holder.hasAttribute('data-optional-media');
    this.#unsubscribe = this.#controller.subscribe(() => {
      if (!this.#editing) this.#render();
    });
    // Collection members never browse or start independent requests.
    if (typeof mode === 'number') return;
    this.#holder.addEventListener('dragover', (event) => {
      if (!this.readOnly && this.#uploadsEnabled) event.preventDefault();
    });
    this.#holder.addEventListener('drop', (event) => {
      if (this.readOnly || !this.#uploadsEnabled || event.dataTransfer === null) return;
      event.preventDefault();
      void this.#run(() => this.#controller.drop(event.dataTransfer?.files ?? []));
    });
    this.#holder.addEventListener('paste', (event) => {
      if (this.readOnly || !this.#uploadsEnabled || event.clipboardData === null) return;
      void this.#run(() => this.#controller.paste(event.clipboardData?.items ?? []));
    });
    if (this.#browsing) void this.#run(() => this.#controller.open());
    else if (this.#lastValid !== undefined) void this.#run(() => this.#controller.resolve());
  }

  public destroy(): void {
    this.#unsubscribe();
    this.#controller.dispose();
    this.#holder.remove();
  }

  public focus(): void {
    this.#holder.querySelector<HTMLElement>('input:enabled,button:enabled')?.focus();
  }

  public value(): MediaReference | undefined {
    return this.#lastValid === undefined ? undefined : structuredClone(this.#lastValid);
  }

  #acceptChange(state: StudioMediaFieldState): void {
    let valid = !state.diagnostics.some((diagnostic) => diagnostic.severity === 'error');
    if (valid && state.value !== undefined) {
      try {
        this.#lastValid = canonicalReference(state.value);
      } catch {
        valid = false;
      }
    } else if (valid) {
      this.#lastValid = undefined;
    }
    this.#browsing = this.#mode === 'collection';
    this.#onChange?.({ valid, value: this.value() });
  }

  // Retain the input DOM and selection during synchronous value notifications.
  #edit(change: () => void): void {
    this.#editing = true;
    try {
      change();
    } finally {
      this.#editing = false;
    }
  }

  #render(): void {
    const state = this.#controller.state;
    const focused = this.#holder.matches(':focus-within');
    this.#holder.replaceChildren(this.#browsing ? this.#browser(state) : this.#selection(state));
    const status = document.createElement('p');
    status.setAttribute('role', state.status === 'error' ? 'alert' : 'status');
    status.setAttribute('aria-live', 'polite');
    status.textContent = this.#statusText(state);
    if (status.textContent) this.#holder.append(status);
    if (state.upload?.state === 'failed') {
      this.#holder.append(
        button(
          'Retry media upload',
          () => {
            void this.#run(() => this.#controller.retryUpload());
          },
          this.readOnly,
        ),
      );
    }
    if (
      state.upload !== undefined &&
      !['cancelled', 'complete', 'failed'].includes(state.upload.state)
    ) {
      this.#holder.append(button('Cancel media upload', () => this.#controller.cancelUpload()));
    }

    if (focused) this.focus();
  }

  #selection(state: StudioMediaFieldState): HTMLElement {
    const usage = document.createElement('section');
    usage.setAttribute('aria-label', 'Selected media usage');
    const value = state.value;
    if (typeof this.#mode === 'number' && value !== undefined) {
      this.#renderUsage(usage, value);
      return usage;
    }
    const actions = document.createElement('div');
    actions.className = 'media-actions';
    actions.append(
      button(
        value === undefined ? 'Choose media' : 'Replace media',
        () => {
          this.#browsing = true;
          void this.#run(() => this.#controller.open());
          this.focus();
        },
        this.readOnly,
      ),
    );
    if (value !== undefined) {
      const selected = document.createElement('p');
      selected.textContent = state.asset?.filename ?? value.assetId;
      if (state.asset?.state === 'ready' && state.asset.id === value.assetId)
        selected.dataset.mediaAsset = value.assetId;
      usage.append(selected);
      actions.append(button('Clear media', () => this.#controller.clear(), this.readOnly));
    }
    usage.append(actions);
    if (
      value !== undefined &&
      !this.#holder.parentElement?.hasAttribute('data-media-source-only')
    ) {
      this.#renderUsage(usage, value);
    }
    return usage;
  }

  #browser(state: StudioMediaFieldState): HTMLElement {
    const browser = document.createElement('section');
    browser.setAttribute('aria-label', 'Media library');
    const search = input(
      'Search media',
      this.#holder.querySelector<HTMLInputElement>('[aria-label="Search media"]')?.value ?? '',
      this.readOnly,
    );
    const actions = document.createElement('div');
    actions.className = 'media-actions';
    const searchButton = button(
      'Search media library',
      () => {
        void this.#run(() => this.#controller.search(search.value));
      },
      this.readOnly,
    );
    searchButton.textContent = 'Search';
    search.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.isComposing) {
        event.preventDefault();
        searchButton.click();
      }
    });
    actions.append(searchButton);
    browser.append(field('Search media', search), actions);
    if (this.#mode !== 'collection' && state.status !== 'uploading') {
      actions.append(
        button('Cancel', () => {
          this.#browsing = false;
          this.#error = undefined;
          if (state.value !== undefined && state.asset === undefined)
            void this.#run(() => this.#controller.resolve());
          else this.#render();
        }),
      );
    }
    for (const asset of state.library.assets) {
      browser.append(
        button(
          `Select ${mediaAssetLabel(asset)}`,
          () => this.#controller.select(asset),
          this.readOnly,
        ),
      );
    }
    if (state.library.nextCursor !== undefined) {
      browser.append(
        button(
          'Load more media',
          () => {
            void this.#run(() => this.#controller.loadNext());
          },
          this.readOnly,
        ),
      );
    }

    const upload = document.createElement('input');
    upload.type = 'file';
    upload.setAttribute('aria-label', 'Upload media');
    upload.disabled = this.readOnly || !this.#uploadsEnabled;
    if (state.library.query?.mediaTypes !== undefined) {
      upload.accept = state.library.query.mediaTypes.join(',');
    }
    upload.addEventListener('change', () => {
      if (!this.#uploadsEnabled) return;
      const file = upload.files?.[0];
      if (file !== undefined) void this.#run(() => this.#controller.upload(file));
    });
    upload.hidden = !this.#uploadsEnabled;
    browser.append(upload.hidden ? upload : field('Upload media', upload));
    return browser;
  }

  #renderUsage(holder: HTMLElement, value: MediaReference): void {
    const background = this.#holder.parentElement?.hasAttribute('data-media-background');
    const name = typeof this.#mode === 'number' ? `Media ${this.#mode}` : 'Media';
    const accessibility = value.accessibility;
    const display = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent =
      !background && accessibility.mode === 'informative'
        ? 'Caption and display'
        : 'Display settings';
    display.open = this.#holder.querySelector('details')?.open ?? false;
    display.append(summary);
    if (!background && accessibility.mode === 'bound') {
      holder.append('Alternative text comes from linked content.');
    } else if (!background) {
      if (accessibility.mode === 'informative') {
        const alt = input(
          name + ' alternative text',
          accessibility.altText,
          this.readOnly,
          'textarea',
        );
        alt.rows = 3;
        alt.maxLength = 5_000;
        alt.required = true;
        alt.placeholder = 'Describe the image for screen readers';
        alt.addEventListener(typeof this.#mode === 'number' ? 'change' : 'input', () =>
          this.#edit(() => this.#controller.setAltText(alt.value)),
        );
        holder.append(field('Alternative text', alt));
        const caption = input(
          name + ' caption',
          accessibility.caption ?? '',
          this.readOnly,
          'textarea',
        );
        caption.maxLength = 20_000;
        caption.addEventListener('input', () =>
          this.#edit(() => this.#controller.setCaption(caption.value)),
        );
        display.append(field('Caption', caption));
      }

      const decorative = input(name + ' is decorative', '', this.readOnly);
      decorative.type = 'checkbox';
      decorative.checked = accessibility.mode === 'decorative';
      decorative.addEventListener('change', () => {
        this.#controller.setDecorative(decorative.checked);
        this.#holder.querySelector<HTMLInputElement>('input[type=checkbox]')?.focus();
      });
      holder.append(field('Decorative image (skip in screen readers)', decorative));
    }

    const role = input(
      name + ' rendition role',
      value.renditionIntent?.role ?? 'content',
      this.readOnly,
    );
    role.maxLength = 100;
    role.pattern = '[a-z][a-z0-9]*(?:[._\\-][a-z0-9]+)*';
    const inherited = this.#holder.parentElement?.dataset.mediaFit;
    const defaultFit = inherited ? fitLabels[inherited] : undefined;
    const fit = select(
      name + ' rendition fit',
      {
        '': defaultFit === undefined ? 'Automatic' : 'Block default · ' + defaultFit,
        ...fitLabels,
      },
      value.renditionIntent?.fit ?? '',
      this.readOnly,
    );
    const focal = this.#focalPoint(value);
    const update = (): void => {
      focal.hidden = (fit.value || inherited) === 'fill';
    };
    const setRendition = (): void => {
      update();
      if (!role.reportValidity()) return;
      const intent: NonNullable<MediaReference['renditionIntent']> = {
        ...value.renditionIntent,
        role: role.value.trim() || 'content',
      };
      if (fit.value === '') delete intent.fit;
      else intent.fit = fit.value as 'contain' | 'cover' | 'fill' | 'scale-down';
      this.#edit(() => this.#controller.setRenditionIntent(intent));
    };
    update();
    role.addEventListener('change', setRendition);
    fit.addEventListener('change', setRendition);
    const delivery = document.createElement('details');
    const title = document.createElement('summary');
    title.textContent = 'Image delivery';
    delivery.append(
      title,
      field('Media role', role),
      'Your site can use this name to choose an image size.',
    );
    display.append(field('Image fit', fit), focal, delivery);
    holder.append(display);
  }

  #focalPoint(value: MediaReference): HTMLElement {
    const group = document.createElement('div');
    const x = numberInput('Media focal point x', value.focalPoint?.x ?? 0.5, this.readOnly);
    const y = numberInput('Media focal point y', value.focalPoint?.y ?? 0.5, this.readOnly);
    const points = {
      '50,50': 'Center',
      '0,0': 'Top left',
      '50,0': 'Top center',
      '100,0': 'Top right',
      '0,50': 'Center left',
      '100,50': 'Center right',
      '0,100': 'Bottom left',
      '50,100': 'Bottom center',
      '100,100': 'Bottom right',
      custom: 'Custom',
    };
    const key = x.value + ',' + y.value;
    const preset = select(
      typeof this.#mode === 'number' ? `Focal point ${this.#mode}` : 'Focal point',
      points,
      key in points ? key : 'custom',
      this.readOnly,
    );
    const custom = document.createElement('div');
    custom.className = 'media-focal';
    custom.hidden = preset.value !== 'custom';
    custom.append(field('From left (%)', x), field('From top (%)', y));
    const setFocal = (): void => {
      if (!x.reportValidity() || !y.reportValidity()) return;
      this.#edit(() =>
        this.#controller.setFocalPoint({ x: x.valueAsNumber / 100, y: y.valueAsNumber / 100 }),
      );
    };
    x.addEventListener('change', setFocal);
    y.addEventListener('change', setFocal);
    preset.addEventListener('change', () => {
      custom.hidden = preset.value !== 'custom';
      if (!custom.hidden) return;
      const [left, top] = preset.value.split(',');
      if (left === undefined || top === undefined) return;
      x.value = left;
      y.value = top;
      setFocal();
    });
    const hint = document.createElement('small');
    hint.textContent = 'Choose the area to keep visible when the image is cropped.';
    group.append(field('Focal point', preset), hint, custom);
    return group;
  }
  async #run(action: () => Promise<unknown>): Promise<void> {
    try {
      this.#error = undefined;
      await action();
    } catch (error) {
      this.#error = error instanceof Error ? error.message : 'Media operation failed.';
      this.#render();
    }
  }

  #statusText(state: StudioMediaFieldState): string {
    if (this.#error !== undefined) return this.#error;
    if (state.upload !== undefined && state.status === 'uploading') {
      const { totalBytes, transferredBytes } = state.upload.progress;
      return `Uploading media: ${transferredBytes} of ${totalBytes} bytes.`;
    }
    switch (state.status) {
      case 'browsing':
        return this.#browsing && state.library.status === 'ready' && !state.library.assets.length
          ? 'No media found.'
          : '';
      case 'empty':
      case 'ready':
        return '';
      case 'error':
        return 'The media operation needs attention.';
      case 'orphaned':
        return 'The stored media reference is missing. Select a replacement.';
      case 'uploading':
        return 'Media is processing.';
    }
  }
}

class StudioMediaCollectionControl implements StudioAuthoringControlHandle<
  readonly MediaReference[]
> {
  readonly #holder: HTMLElement;
  readonly #list: HTMLElement;
  readonly #onChange: StudioAuthoringControlOptions['onChange'];
  readonly #picker: StudioAuthoringControlHandle<MediaReference | undefined>;
  readonly #items: StudioMediaReferenceControl[] = [];
  readonly #services: StudioMediaAuthoringServices;
  public readonly readOnly: boolean;
  #lastValid: MediaReference[];

  public constructor(
    options: StudioAuthoringControlOptions,
    services: StudioMediaAuthoringServices,
  ) {
    this.#services = services;
    this.#holder = group(options.holder, 'Media collection editor');
    this.#list = document.createElement('ol');
    this.#list.setAttribute('aria-label', 'Selected media order');
    this.#onChange = options.onChange;
    this.#lastValid = referenceCollection(options.value);
    this.readOnly = readOnly(options);
    const pickerHolder = document.createElement('div');
    this.#picker = new StudioMediaReferenceControl(
      {
        ...(options.binding === undefined ? {} : { binding: options.binding }),
        holder: pickerHolder,
        ...(options.mediaTypes === undefined ? {} : { mediaTypes: options.mediaTypes }),
        onChange: (change) => {
          if (change.valid && change.value !== undefined) {
            this.#append(canonicalReference(change.value));
          }
        },
        readOnly: this.readOnly,
        usage: options.usage ?? 'studio.media/collection',
        value: undefined,
      },
      services,
      'collection',
    );
    this.#holder.append(pickerHolder, this.#list);
    this.#render();
  }

  public destroy(): void {
    this.#picker.destroy();
    this.#clearItems();
    this.#holder.remove();
  }

  public focus(): void {
    this.#picker.focus();
  }

  public value(): readonly MediaReference[] {
    return structuredClone(this.#lastValid);
  }

  #append(value: MediaReference): void {
    if (this.readOnly || this.#lastValid.length >= 100) return;
    if (this.#lastValid.some((item) => item.assetId === value.assetId)) return;
    this.#commit([...this.#lastValid, canonicalReference(value)]);
  }

  #commit(value: readonly MediaReference[]): void {
    try {
      this.#lastValid = referenceCollection(value);
      this.#onChange?.({ valid: true, value: this.value() });
      this.#render();
    } catch {
      this.#onChange?.({ valid: false, value: this.value() });
    }
  }

  #move(index: number, delta: -1 | 1): void {
    const target = index + delta;
    if (this.readOnly || target < 0 || target >= this.#lastValid.length) return;
    const next = [...this.#lastValid];
    const current = next[index];
    const other = next[target];
    if (current === undefined || other === undefined) return;
    next[index] = other;
    next[target] = current;
    this.#commit(next);
  }

  #clearItems(): void {
    for (const control of this.#items.splice(0)) control.destroy();
  }

  #render(): void {
    this.#clearItems();
    this.#list.replaceChildren();
    for (const [index, reference] of this.#lastValid.entries()) {
      const item = document.createElement('li');
      const label = document.createElement('p');
      label.textContent = `${index + 1}. ${reference.assetId}`;
      item.append(label);
      this.#items.push(
        new StudioMediaReferenceControl(
          {
            holder: item,
            readOnly: this.readOnly,
            value: reference,
            onChange: ({ valid, value }) => {
              if (valid) this.#lastValid[index] = canonicalReference(value);
              this.#onChange?.({ valid, value: this.value() });
            },
          },
          this.#services,
          index + 1,
        ),
      );
      item.append(
        button(
          `Move media ${index + 1} up`,
          () => this.#move(index, -1),
          this.readOnly || index === 0,
        ),
        button(
          `Move media ${index + 1} down`,
          () => this.#move(index, 1),
          this.readOnly || index === this.#lastValid.length - 1,
        ),
        button(
          `Remove media ${index + 1}`,
          () => this.#commit(this.#lastValid.filter((_, itemIndex) => itemIndex !== index)),
          this.readOnly,
        ),
      );
      this.#list.append(item);
    }
  }
}

function optionalReference(value: unknown): MediaReference | undefined {
  if (value === undefined || value === null) return undefined;
  return canonicalReference(value);
}

function referenceCollection(value: unknown): MediaReference[] {
  if (!Array.isArray(value) || value.length > 100) {
    throw new RangeError('Media collection must contain at most 100 references.');
  }
  return value.map(canonicalReference);
}

function canonicalReference(value: unknown): MediaReference {
  const record = exactObject(
    value,
    [
      'accessibility',
      'assetId',
      'assetRevision',
      'contractVersion',
      'cropIntent',
      'focalPoint',
      'kind',
      'renditionIntent',
      'usage',
    ],
    'Media reference',
  );
  if (record.contractVersion !== '0.1-draft' || record.kind !== 'media-reference') {
    throw new TypeError('Media reference has an unsupported contract or kind.');
  }
  const assetId = boundedName(record.assetId, /^[A-Za-z0-9][A-Za-z0-9._:/-]*$/u, 240, 'asset id');
  const usage = boundedName(
    record.usage,
    /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*\/[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/u,
    160,
    'usage',
  ) as `${string}/${string}`;
  const candidate: MediaReference = {
    accessibility: parseAccessibility(record.accessibility),
    assetId,
    contractVersion: '0.1-draft',
    kind: 'media-reference',
    usage,
  };
  if (record.assetRevision !== undefined) {
    candidate.assetRevision = boundedName(record.assetRevision, /^.{1,200}$/u, 200, 'revision');
  }
  if (record.focalPoint !== undefined) candidate.focalPoint = parseFocalPoint(record.focalPoint);
  if (record.cropIntent !== undefined) candidate.cropIntent = parseCropIntent(record.cropIntent);
  if (record.renditionIntent !== undefined) {
    candidate.renditionIntent = parseRenditionIntent(record.renditionIntent);
  }
  const diagnostics = validateMediaReference(candidate);
  if (diagnostics.some((diagnostic) => diagnostic.severity === 'error')) {
    throw new TypeError('Media value must be a canonical Studio media reference.');
  }
  return candidate;
}

function parseAccessibility(value: unknown): MediaReference['accessibility'] {
  const record = exactObject(
    value,
    ['altFieldPath', 'altText', 'caption', 'captionFieldPath', 'mode'],
    'Media accessibility',
  );
  switch (record.mode) {
    case 'decorative':
      exactKeys(record, ['mode'], 'Decorative media accessibility');
      return { mode: 'decorative' };
    case 'informative': {
      exactKeys(record, ['altText', 'caption', 'mode'], 'Informative media accessibility');
      const altText = boundedText(record.altText, 1, 5_000, 'Media alternative text');
      const caption =
        record.caption === undefined
          ? undefined
          : boundedText(record.caption, 0, 20_000, 'Media caption');
      return { altText, ...(caption === undefined ? {} : { caption }), mode: 'informative' };
    }
    case 'bound': {
      exactKeys(record, ['altFieldPath', 'captionFieldPath', 'mode'], 'Bound media accessibility');
      const altFieldPath = localPath(record.altFieldPath, 'Alternative-text field path');
      const captionFieldPath =
        record.captionFieldPath === undefined
          ? undefined
          : localPath(record.captionFieldPath, 'Caption field path');
      return {
        altFieldPath,
        ...(captionFieldPath === undefined ? {} : { captionFieldPath }),
        mode: 'bound',
      };
    }
    default:
      throw new TypeError('Media accessibility mode is invalid.');
  }
}

function parseFocalPoint(value: unknown): { x: number; y: number } {
  const record = exactObject(value, ['x', 'y'], 'Media focal point');
  return { x: unit(record.x, 'Focal x'), y: unit(record.y, 'Focal y') };
}

function parseCropIntent(value: unknown): NonNullable<MediaReference['cropIntent']> {
  const record = exactObject(value, ['height', 'mode', 'width', 'x', 'y'], 'Media crop intent');
  if (record.mode === 'aspect-ratio') {
    exactKeys(record, ['height', 'mode', 'width'], 'Aspect-ratio crop');
    return {
      height: boundedInteger(record.height, 1, 10_000, 'Crop height'),
      mode: 'aspect-ratio',
      width: boundedInteger(record.width, 1, 10_000, 'Crop width'),
    };
  }
  if (record.mode === 'rectangle') {
    exactKeys(record, ['height', 'mode', 'width', 'x', 'y'], 'Rectangle crop');
    const width = unit(record.width, 'Crop width');
    const height = unit(record.height, 'Crop height');
    if (width === 0 || height === 0) throw new RangeError('Crop dimensions must be positive.');
    return {
      height,
      mode: 'rectangle',
      width,
      x: unit(record.x, 'Crop x'),
      y: unit(record.y, 'Crop y'),
    };
  }
  throw new TypeError('Media crop mode is invalid.');
}

function parseRenditionIntent(value: unknown): NonNullable<MediaReference['renditionIntent']> {
  const record = exactObject(
    value,
    ['fit', 'preferredMediaTypes', 'role'],
    'Media rendition intent',
  );
  const role = boundedName(
    record.role,
    /^[a-z][a-z0-9]*(?:[._-][a-z0-9]+)*$/u,
    100,
    'rendition role',
  );
  const fit = record.fit;
  if (
    fit !== undefined &&
    fit !== 'contain' &&
    fit !== 'cover' &&
    fit !== 'fill' &&
    fit !== 'scale-down'
  ) {
    throw new TypeError('Media rendition fit is invalid.');
  }
  let preferredMediaTypes: string[] | undefined;
  if (record.preferredMediaTypes !== undefined) {
    if (!Array.isArray(record.preferredMediaTypes) || record.preferredMediaTypes.length > 10) {
      throw new RangeError('Preferred media types exceed their item limit.');
    }
    preferredMediaTypes = record.preferredMediaTypes.map((item) =>
      boundedName(item, /^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/u, 200, 'preferred media type'),
    );
    if (new Set(preferredMediaTypes).size !== preferredMediaTypes.length) {
      throw new TypeError('Preferred media types must be unique.');
    }
  }
  return {
    ...(fit === undefined ? {} : { fit }),
    ...(preferredMediaTypes === undefined ? {} : { preferredMediaTypes }),
    role,
  };
}

function localPath(value: unknown, name: string): string[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > 32) {
    throw new RangeError(`${name} must have 1 through 32 segments.`);
  }
  return value.map((segment) =>
    boundedName(segment, /^[a-z][a-z0-9]*(?:[._-][a-z0-9]+)*$/u, 100, `${name} segment`),
  );
}

function exactObject(
  value: unknown,
  keys: readonly string[],
  name: string,
): Record<string, unknown> {
  if (
    typeof value !== 'object' ||
    value === null ||
    Array.isArray(value) ||
    Object.getPrototypeOf(value) !== Object.prototype
  ) {
    throw new TypeError(`${name} must be a plain JSON object.`);
  }
  const record = value as Record<string, unknown>;
  exactKeys(record, keys, name);
  return record;
}

function exactKeys(record: Record<string, unknown>, keys: readonly string[], name: string): void {
  const allowed = new Set(keys);
  const unknown = Object.keys(record).find((key) => !allowed.has(key));
  if (unknown !== undefined) throw new TypeError(`${name} contains unknown member ${unknown}.`);
}

function boundedName(value: unknown, pattern: RegExp, maximum: number, name: string): string {
  if (
    typeof value !== 'string' ||
    value.length > maximum ||
    ['__proto__', 'constructor', 'prototype'].includes(value) ||
    !pattern.test(value)
  ) {
    throw new TypeError(`Media ${name} is invalid.`);
  }
  return value;
}

function boundedText(value: unknown, minimum: number, maximum: number, name: string): string {
  if (typeof value !== 'string' || value.length < minimum || value.length > maximum) {
    throw new RangeError(`${name} must contain ${minimum} through ${maximum} characters.`);
  }
  return value;
}

function boundedInteger(value: unknown, minimum: number, maximum: number, name: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < minimum || value > maximum) {
    throw new RangeError(`${name} must be an integer from ${minimum} through ${maximum}.`);
  }
  return value;
}

function unit(value: unknown, name: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1) {
    throw new RangeError(`${name} must be a finite number from 0 through 1.`);
  }
  return value;
}

function readOnly(options: StudioAuthoringControlOptions): boolean {
  return (
    options.readOnly === true ||
    (options.binding !== undefined && options.binding.source.kind !== 'static-value')
  );
}

function group(holder: HTMLElement, label: string): HTMLElement {
  const element = document.createElement('section');
  element.className = 'studio-authoring-control studio-media-control';
  element.setAttribute('aria-label', label);
  holder.append(element);
  return element;
}

const fitLabels: Record<string, string> = {
  contain: 'Show whole image',
  cover: 'Crop to fill',
  fill: 'Stretch to fill',
  'scale-down': 'Shrink only',
};

function field(title: string, control: HTMLElement): HTMLLabelElement {
  const label = document.createElement('label');
  if (control instanceof HTMLInputElement && control.type === 'checkbox')
    label.append(control, title);
  else label.append(title, control);
  return label;
}

function input(label: string, value: string, disabled: boolean): HTMLInputElement;
function input(
  label: string,
  value: string,
  disabled: boolean,
  tag: 'textarea',
): HTMLTextAreaElement;
function input(
  label: string,
  value: string,
  disabled: boolean,
  tag: 'input' | 'textarea' = 'input',
): HTMLInputElement | HTMLTextAreaElement {
  const element = document.createElement(tag);
  element.value = value;
  element.disabled = disabled;
  element.setAttribute('aria-label', label);
  return element;
}

function numberInput(label: string, value: number, disabled: boolean): HTMLInputElement {
  const element = input(label, String(Number((value * 100).toFixed(8))), disabled);
  element.type = 'number';
  element.min = '0';
  element.max = '100';
  element.step = 'any';
  element.required = true;
  return element;
}

function select(
  label: string,
  values: Readonly<Record<string, string>>,
  selected: string,
  disabled: boolean,
): HTMLSelectElement {
  const element = document.createElement('select');
  element.disabled = disabled;
  element.setAttribute('aria-label', label);
  for (const [value, title] of Object.entries(values)) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = title;
    option.selected = value === selected;
    element.append(option);
  }
  return element;
}

function button(label: string, action: () => void, disabled = false): HTMLButtonElement {
  const element = document.createElement('button');
  element.type = 'button';
  element.textContent = label;
  element.disabled = disabled;
  element.setAttribute('aria-label', label);
  element.addEventListener('click', action);
  return element;
}

function mediaAssetLabel(asset: Readonly<MediaAsset>): string {
  return `${asset.filename} (${asset.mediaKind})`;
}
