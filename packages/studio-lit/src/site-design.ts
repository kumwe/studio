import {
  STUDIO_SITE_STYLE_MAX_BYTES,
  STUDIO_SITE_STYLE_MAX_DEPTH,
  canonicalStringify,
  parseStudioSiteStyle,
  parseJsonRejectingDuplicateMembers,
} from '@kumwe/studio-core';
import type { JsonValue, StudioSiteStyle, StudioFont } from '@kumwe/studio-protocol';

export interface StudioSiteBaseColors {
  heading: string;
  body: string;
}

export interface StudioSitePage {
  readonly id: string;
  readonly label: string;
}

export interface StudioSiteOptions {
  readonly style?: StudioSiteStyle;
  readonly baseFont?: StudioFont;
  readonly baseColors?: StudioSiteBaseColors;
  /** A host owns navigation, including unsaved-page checks. */
  readonly pages?: readonly StudioSitePage[];
  readonly openPage?: (id: string) => void;
  /** The host must authorize, check its revision and return the accepted design. */
  readonly save?: (draft: StudioSiteStyle) => Promise<StudioSiteStyle>;
  /** A local-only workspace can offer separate profile downloads. */
  readonly download?: (json: string) => void;
}

function encode(style: StudioSiteStyle): string {
  return canonicalStringify(style as unknown as JsonValue, {
    maximumDepth: STUDIO_SITE_STYLE_MAX_DEPTH,
  });
}

/** One website draft. Share explicitly between editors for the same site only.
 * It never receives page state or writes to a Blueprint session. */
export class StudioSiteDesign extends EventTarget {
  readonly #options: StudioSiteOptions;
  #style: StudioSiteStyle;
  #baseline: string;
  #baseFont: StudioFont | undefined;
  #baseColors: StudioSiteBaseColors | undefined;
  #undo: StudioSiteStyle[] = [];
  #redo: StudioSiteStyle[] = [];
  #pages: readonly StudioSitePage[];
  #status: 'idle' | 'saving' | 'failed' | 'saved' = 'idle';

  public constructor(options: StudioSiteOptions = {}) {
    super();
    this.#options = options;
    this.baseFont = options.baseFont;
    this.baseColors = options.baseColors;
    this.#style = parseStudioSiteStyle(options.style ?? {});
    this.#baseline = encode(this.#style);
    this.#pages = options.pages ?? [];
  }

  public get baseColors(): StudioSiteBaseColors | undefined {
    return this.#baseColors;
  }
  public set baseColors(colors: StudioSiteBaseColors | undefined) {
    if (colors) parseStudioSiteStyle({ background: colors.heading, link: colors.body });
    this.#baseColors = colors && Object.freeze({ ...colors });
    this.#notify();
  }
  public get baseFont(): StudioFont | undefined {
    return this.#baseFont;
  }
  public set baseFont(font: StudioFont | undefined) {
    if (font) parseStudioSiteStyle({ typography: { body: { default: { font } } } });
    this.#baseFont = font;
    this.#notify();
  }
  public get style(): StudioSiteStyle {
    return structuredClone(this.#style);
  }
  public get canUndo(): boolean {
    return this.#undo.length > 0;
  }
  public get canRedo(): boolean {
    return this.#redo.length > 0;
  }
  public get dirty(): boolean {
    return encode(this.#style) !== this.#baseline;
  }
  public get status(): 'idle' | 'saving' | 'failed' | 'saved' {
    return this.#status;
  }
  public get hosted(): boolean {
    return !!this.#options.save;
  }
  public get downloadable(): boolean {
    return !!this.#options.download;
  }
  public get pages(): readonly StudioSitePage[] {
    return this.#options.openPage ? this.#pages : [];
  }
  public set pages(pages: readonly StudioSitePage[]) {
    this.#pages = structuredClone(pages);
    this.#notify();
  }

  public openPage(id: string): void {
    if (this.pages.some((page) => page.id === id)) this.#options.openPage?.(id);
  }

  /** Hydrate an accepted profile. History never crosses a site replacement. */
  public replace(style: StudioSiteStyle): void {
    if (this.#status === 'saving') throw new Error('Site save in progress.');
    this.#style = parseStudioSiteStyle(style);
    this.#baseline = encode(this.#style);
    this.#undo = [];
    this.#redo = [];
    this.#status = 'idle';
    this.#notify();
  }

  public edit(style: StudioSiteStyle): void {
    const next = parseStudioSiteStyle(style);
    if (encode(next) === encode(this.#style) || this.#status === 'saving') return;
    this.#redo = [];
    this.#apply(this.#undo, next);
  }

  public importJson(json: string): void {
    if (json.length > STUDIO_SITE_STYLE_MAX_BYTES)
      throw new RangeError('Site design is too large.');
    this.edit(
      parseStudioSiteStyle(parseJsonRejectingDuplicateMembers(json, STUDIO_SITE_STYLE_MAX_DEPTH)),
    );
  }

  public download(): void {
    this.#options.download?.(encode(this.#style));
  }
  public undo(): void {
    if (this.#status !== 'saving') this.#apply(this.#redo, this.#undo.pop());
  }
  public redo(): void {
    if (this.#status !== 'saving') this.#apply(this.#undo, this.#redo.pop());
  }

  #apply(stack: StudioSiteStyle[], next: StudioSiteStyle | undefined): void {
    if (!next) return;
    stack.push(this.#style);
    if (stack.length > 50) stack.shift();
    this.#style = next;
    this.#status = 'idle';
    this.#notify();
    this.dispatchEvent(new Event('change'));
  }

  #notify(): void {
    this.dispatchEvent(new Event('update'));
  }

  public async save(): Promise<void> {
    if (!this.#options.save || this.#status === 'saving' || !this.dirty) return;
    this.#status = 'saving';
    this.#notify();
    try {
      this.#style = parseStudioSiteStyle(await this.#options.save(this.style));
      this.#baseline = encode(this.#style);
      this.#status = 'saved';
    } catch {
      this.#status = 'failed';
    }
    this.#notify();
  }
}
