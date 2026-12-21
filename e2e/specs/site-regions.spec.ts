import { expect, test } from '@playwright/test';
import { openPublicStudio } from '../support/public-studio.js';

test('a shared footer has its own canvas, selection and undo history', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  const studio = await openPublicStudio(page);
  const project = () =>
    page
      .locator('kumwe-studio-standalone')
      .evaluate((element) =>
        (element as HTMLElement & { exportProjectJson(): string }).exportProjectJson(),
      );
  const addHeading = (container: typeof studio) =>
    container
      .locator('aside.library')
      .getByRole('button', { name: 'Heading', exact: true })
      .click();
  await addHeading(studio);
  const before = await project();
  await studio.locator('.site-launch [data-site-open=website]').click();
  await studio.locator('.site-panel [data-site-open=layout]').click();
  const build = studio.locator('[data-build-region=footer]');
  await build.click();
  const region = studio.locator('kumwe-studio[data-site-region=footer]');
  const start = region.getByRole('button', { name: 'Start with 3 columns' });
  await start.click();
  const columns = region.locator('.canvas-page [data-studio-layout=columns]');
  await expect(columns).toBeVisible();
  const toolbar = region.locator('.canvas-toolbar .toolbar');
  await toolbar.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(start).toBeVisible();
  await toolbar.getByRole('button', { name: 'Redo', exact: true }).click();
  await expect(columns).toBeVisible();
  await toolbar.getByRole('button', { name: 'Undo', exact: true }).click();
  await region.locator('.add-blocks-toggle').click();
  await addHeading(region);
  await region.getByRole('button', { name: 'Edit Heading', exact: true }).click();
  const title = region.locator('aside.inspector [data-scalar-key="port:text"] input');
  await title.fill('Windhoek office');
  await title.press('Tab');
  const done = studio.locator('[data-region-done]');
  await done.click();
  await expect(build).toBeFocused();
  const shared = studio.locator('.canvas-page footer [data-studio-region-node]').first();
  await expect(shared).toHaveText('Windhoek office');
  await expect(studio.locator('.canvas-page [data-studio-node]')).toHaveCount(1);
  await expect(project()).resolves.toBe(before);
  await shared.click();
  await expect(region).toBeVisible();
  await expect(region.locator('.canvas-page [data-studio-node]').first()).toHaveText(
    'Windhoek office',
  );
  await done.click();
  await expect(project()).resolves.toBe(before);
  await studio
    .locator('.canvas-toolbar')
    .getByRole('button', { name: 'Undo', exact: true })
    .click();
  await expect(studio.getByRole('button', { name: 'Start with Hero' })).toBeVisible();
  await expect(shared).toBeVisible();
});

test('layout opens an editable shared starter directly and keeps block history through appearance changes', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  const studio = await openPublicStudio(page);
  const shell = page.locator('kumwe-studio-standalone');
  const snapshot = () =>
    shell.evaluate((el) =>
      (el as HTMLElement & { exportProjectJson(): string }).exportProjectJson(),
    );
  const before = await snapshot();
  await studio.locator('.site-launch [data-site-open=website]').click();
  const home = studio.locator('.site-home');
  await expect(studio.locator('.site-head h2')).toBeFocused();
  await expect(home.locator('button strong')).toHaveText([
    'Layout',
    'Style',
    'Menus',
    'Pages',
    'Templates',
    'Settings',
  ]);
  const layout = home.getByRole('button', { name: 'Layout', exact: true });
  await expect(layout).toHaveAccessibleDescription('Header, footer and width');
  await expect(
    home.getByRole('button', { name: 'Style', exact: true }),
  ).toHaveAccessibleDescription('Fonts, colors and effects');
  await layout.press('Enter');
  for (const area of ['footer', 'header']) {
    const launch = studio.locator('[data-build-region=' + area + ']');
    await launch.click();
    const region = studio.locator('kumwe-studio[data-site-region=' + area + ']');
    await expect(region.locator('.site-launch button')).toHaveText(['Appearance', 'Menus']);
    const starter = region.locator('[data-region-starter]');
    await expect(region.locator('.preview-stage')).toBeHidden();
    await expect(starter).toBeInViewport();
    if (area === 'footer') {
      await region.locator('[data-site-open=menus]').click();
      const form = region.locator('.site-panel form');
      await form.locator('input[name=label]').fill('Support');
      await form.locator('input[name=url]').fill('/help');
      await form.locator('button[type=submit]').click();
      await expect(region.locator('footer nav a[href="/help"]').first()).toBeVisible();
      await region.locator('.site-head .panel-back').click();
    }
    await starter.click();
    const canvas = region.locator('.canvas-page ' + area);
    await expect(canvas.locator('a[href="/"]')).toHaveText('Home');
    await expect(canvas).toContainText('Site name');
    await region.getByRole('button', { name: 'Appearance', exact: true }).click();
    await expect(region.locator('.site-shared')).toHaveCount(0);
    const padding = region.locator('.site-panel input[name=padding]');
    await padding.fill('37');
    await padding.press('Tab');
    await expect(canvas).toHaveCSS('padding-top', '37px');
    await region.locator('.site-head .panel-back').click();
    await expect(region.locator('.site-launch button').first()).toBeFocused();
    const toolbar = region.locator('.canvas-toolbar .toolbar');
    await toolbar.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(starter).toBeVisible();
    await toolbar.getByRole('button', { name: 'Redo', exact: true }).click();
    await expect(canvas).toHaveCSS('padding-top', '37px');
    await studio.locator('[data-region-done]').click();
    await expect(launch).toBeFocused();
    await expect(
      studio.locator('.canvas-page ' + area + ' [data-studio-region-node]').first(),
    ).toContainText('Site name');
    await expect(snapshot()).resolves.toBe(before);
  }
});
