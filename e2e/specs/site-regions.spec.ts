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
  await studio.locator('.site-panel [data-site-open=footerStyle]').click();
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
