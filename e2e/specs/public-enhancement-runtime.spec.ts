import { readFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import type {
  RendererWebVector,
  StudioWebRenderContext,
  StudioWebRenderResult,
} from '../../packages/renderer-web/src/index.js';
import type { BlueprintDocument } from '../../packages/protocol/src/index.js';

const repositoryRoot = resolve(import.meta.dirname, '../..');
interface RendererWebModule {
  renderStudioWeb: (
    document: Pick<BlueprintDocument, 'roots'>,
    context?: Readonly<StudioWebRenderContext>,
  ) => Promise<StudioWebRenderResult>;
}
const rendererModuleUrl = pathToFileURL(
  resolve(repositoryRoot, 'packages/renderer-web/dist/index.js'),
).href;
const rendererModule: unknown = await import(rendererModuleUrl);
if (!isRendererWebModule(rendererModule)) {
  throw new Error('The built renderer package does not expose renderStudioWeb.');
}
const { renderStudioWeb } = rendererModule;
const vector = JSON.parse(
  await readFile(
    resolve(repositoryRoot, 'schemas/conformance/renderer-web/interactive-behaviors.json'),
    'utf8',
  ),
) as RendererWebVector;
const manifest = JSON.parse(
  await readFile(
    resolve(repositoryRoot, 'packages/studio-lit/dist/browser/studio-assets.json'),
    'utf8',
  ),
) as {
  assets: { integrity: string; path: string; role: string }[];
  enhancementRuntime: { contentSecurityPolicy: string; entryPoint: string };
};
const runtimeAssetCandidate = manifest.assets.find(({ role }) => role === 'enhancement-runtime');
if (runtimeAssetCandidate === undefined) {
  throw new Error('The built manifest does not contain a public enhancement runtime.');
}
if (
  runtimeAssetCandidate.path !== manifest.enhancementRuntime.entryPoint ||
  !/^assets\/studio-enhancements-[a-f0-9]{16}\.min\.js$/u.test(runtimeAssetCandidate.path)
) {
  throw new Error('The built manifest does not locate exactly one public enhancement runtime.');
}
const runtimeAsset = runtimeAssetCandidate;
const enhancementAssetName = basename(runtimeAsset.path);
const enhancementAssetPath = resolve(
  repositoryRoot,
  'packages/renderer-web/dist/browser/assets',
  enhancementAssetName,
);
const runtimePolicy =
  "default-src 'none'; script-src 'self'; require-trusted-types-for 'script'; trusted-types 'none'";
if (manifest.enhancementRuntime.contentSecurityPolicy !== runtimePolicy) {
  throw new Error('The built enhancement runtime does not carry the frozen CSP contract.');
}
const policy = `${runtimePolicy}; img-src 'self'`;
const rendered = await renderInteractiveVector(vector);
if (
  rendered.enhancements.map(({ kind }) => kind).join('\n') !==
  ['tabs', 'dialog', 'popover', 'notice', 'slideshow', 'lightbox', 'countdown', 'navigation'].join(
    '\n',
  )
) {
  throw new Error(
    'The interactive renderer vector no longer fixes its eight interactive families.',
  );
}

interface RecordedViolation {
  blockedURI: string;
  directive: string;
}

function isRendererWebModule(value: unknown): value is RendererWebModule {
  return (
    typeof value === 'object' &&
    value !== null &&
    'renderStudioWeb' in value &&
    typeof value.renderStudioWeb === 'function'
  );
}

declare global {
  interface Window {
    __publicEnhancementViolations?: RecordedViolation[];
  }
}

test('the one prebuilt public runtime activates actual renderer output under strict CSP', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.addInitScript(() => {
    window.__publicEnhancementViolations = [];
    document.addEventListener('securitypolicyviolation', (event) => {
      window.__publicEnhancementViolations?.push({
        blockedURI: event.blockedURI,
        directive: event.effectiveDirective,
      });
    });
    Element.prototype.scrollIntoView = function scrollIntoView(): void {
      this.setAttribute('data-scroll-into-view', 'true');
    };
  });
  await routePublicPage(page);

  const response = await page.goto('http://127.0.0.1:4173/public-enhancements.html');

  expect(response?.headers()['content-security-policy']).toBe(policy);
  await expect(page.locator(`script[src="/assets/${enhancementAssetName}"]`)).toHaveCount(2);
  await expect(page.locator('[data-studio-lightbox-dialog]')).toHaveCount(1);
  await expect(page.locator('[data-studio-tab-list]')).not.toHaveAttribute('hidden', '');
  await page.locator('[data-studio-tab="0"]').click();
  await expect(page.locator('[data-studio-tab="0"]')).toHaveAttribute('aria-selected', 'true');

  await page.locator('[data-studio-dialog-trigger]').click();
  await expect(page.locator('[data-studio-dialog]')).toHaveAttribute('open', '');
  await page.locator('[data-studio-dialog-close]').click();
  await expect(page.locator('[data-studio-dialog]')).not.toHaveAttribute('open', '');

  await page.locator('[data-studio-popover-trigger]').hover();
  await expect(page.locator('[data-studio-popover]')).toHaveAttribute('open', '');
  await page.getByRole('heading', { name: 'Published page' }).click();
  await expect(page.locator('[data-studio-popover]')).not.toHaveAttribute('open', '');

  await page.locator('[data-studio-notice-dismiss]').click();
  await expect(page.locator('[data-studio-notice]')).toBeHidden();

  await page.locator('[data-studio-slide-next]').click();
  await expect(page.locator('[data-studio-slide="0"]')).toHaveAttribute(
    'data-scroll-into-view',
    'true',
  );

  await page.locator('[data-studio-lightbox-open]').click();
  await expect(page.locator('[data-studio-lightbox-dialog]')).toHaveAttribute('open', '');
  await page.locator('[data-studio-lightbox-dialog] button', { hasText: 'Close' }).click();
  await expect(page.locator('[data-studio-lightbox-dialog]')).not.toHaveAttribute('open', '');

  await expect(page.locator('[data-studio-countdown-value]')).toHaveText(/^\d+:/u);

  await page.locator('[data-studio-navigation-toggle]').click();
  await expect(page.locator('[data-studio-navigation-children]')).not.toHaveAttribute('hidden', '');
  await page.locator('[data-studio-navigation-item]').first().press('Escape');
  await expect(page.locator('[data-studio-navigation-children]')).toHaveAttribute('hidden', '');

  expect(pageErrors).toEqual([]);
  expect(await page.evaluate(() => window.__publicEnhancementViolations)).toEqual([]);
});

test('actual server-rendered fallbacks remain complete with JavaScript disabled', async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await routePublicPage(page);
  try {
    await page.goto('http://127.0.0.1:4173/public-enhancements.html');

    await expect(page.locator('[data-studio-tab-list]')).toHaveAttribute('hidden', '');
    await expect(page.locator('[data-studio-tab-panel]')).toBeVisible();
    await expect(page.locator('[data-studio-notice]')).toBeVisible();
    await expect(page.locator('[data-studio-slide]')).toBeVisible();
    await expect(page.locator('[data-studio-lightbox-open] img')).toBeVisible();
    await expect(page.locator('[data-studio-navigation-children]')).not.toHaveAttribute(
      'hidden',
      '',
    );
    await expect(page.locator('[data-studio-countdown-value]')).toHaveText(
      '2099-01-01T00:00:00.000Z',
    );
    await page.locator('[data-studio-dialog-trigger]').click();
    await expect(page.locator('[data-studio-dialog]')).toHaveAttribute('open', '');
    await page.locator('[data-studio-popover-trigger]').click();
    await expect(page.locator('[data-studio-popover]')).toHaveAttribute('open', '');
  } finally {
    await context.close();
  }
});

async function renderInteractiveVector(input: RendererWebVector): Promise<StudioWebRenderResult> {
  const bindings = new Map(
    input.bindings.map(({ nodeId, port, value }) => [`${nodeId}\u0000${port}`, value]),
  );
  const media = new Map(
    input.media.map((item) => [item.assetId, { ...item, src: '/public-enhancement-slide.gif' }]),
  );
  return await renderStudioWeb(
    { roots: input.roots },
    {
      resolveBinding: (node, port) => bindings.get(`${node.id}\u0000${port}`),
      resolveMedia: (reference) => {
        const result = media.get(reference.assetId);
        if (result === undefined) throw new Error(`Missing vector media ${reference.assetId}.`);
        return result;
      },
    },
  );
}

async function routePublicPage(page: Page): Promise<void> {
  await page.route('**/public-enhancements.html', async (route) => {
    await route.fulfill({
      body: publicDocument(),
      contentType: 'text/html; charset=utf-8',
      headers: { 'Content-Security-Policy': policy },
    });
  });
  await page.route(`**/assets/${enhancementAssetName}`, async (route) => {
    await route.fulfill({
      path: enhancementAssetPath,
      contentType: 'text/javascript; charset=utf-8',
    });
  });
  await page.route('**/public-enhancement-slide.gif', async (route) => {
    await route.fulfill({
      body: Buffer.from('R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=', 'base64'),
      contentType: 'image/gif',
    });
  });
}

function publicDocument(): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Public enhancement runtime</title><script src="/assets/${enhancementAssetName}" integrity="${runtimeAsset.integrity}" crossorigin="anonymous" defer></script><script src="/assets/${enhancementAssetName}" integrity="${runtimeAsset.integrity}" crossorigin="anonymous" defer></script></head>
<body><h1>Published page</h1>${rendered.html}</body></html>`;
}

test('the public runtime interpolates reversible scroll tracks under the manifest CSP', async ({
  page,
}) => {
  const scrollVector = JSON.parse(
    await readFile(
      resolve(repositoryRoot, 'schemas/conformance/renderer-web/presentation-capabilities.json'),
      'utf8',
    ),
  ) as RendererWebVector;
  const output = await renderInteractiveVector(scrollVector);
  expect(output.enhancements.some((job) => job.kind === 'parallax')).toBe(true);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (entry) => {
    if (entry.type() === 'error') errors.push(entry.text());
  });
  await routePublicPage(page);
  const text = '<p>Page content</p>'.repeat(40);
  await page.route('**/published-scroll.html', (route) =>
    route.fulfill({
      body: publicDocument().replace(rendered.html, text + output.html + text),
      contentType: 'text/html; charset=utf-8',
      headers: { 'Content-Security-Policy': policy },
    }),
  );
  await page.goto('http://127.0.0.1:4173/published-scroll.html');
  const heading = page.locator('[data-studio-parallax]');
  await expect(heading).toHaveCSS('opacity', '0');
  await heading.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const opacity = () => heading.evaluate((el) => Number(getComputedStyle(el).opacity));
  await expect.poll(opacity).toBeGreaterThan(0.8);
  const middle = await opacity();
  const transform = await heading.evaluate((el) => getComputedStyle(el).transform);
  expect(transform).not.toBe('none');
  await page.evaluate(() => window.scrollBy(0, 220));
  await expect.poll(opacity).toBeLessThan(middle - 0.25);
  await page.evaluate(() => window.scrollBy(0, -220));
  await expect.poll(opacity).toBeCloseTo(middle, 3);
  await expect(heading).toHaveCSS('transform', transform);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(heading).toHaveCSS('opacity', '1');
  await expect(heading).toHaveCSS('transform', 'none');
  expect(errors).toEqual([]);
});
