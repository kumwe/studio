import { expect, test, type Locator } from '@playwright/test';
import { openPublicStudio } from '../support/public-studio.js';

async function coordinates(cells: Locator): Promise<number[]> {
  return cells.evaluateAll((elements) => elements.map((cell) => cell.getBoundingClientRect().x));
}

async function ratio(cells: Locator): Promise<number> {
  return cells.evaluateAll((elements) => {
    const [a, b] = elements;
    return a && b ? a.getBoundingClientRect().width / b.getBoundingClientRect().width : 0;
  });
}

test('a nested three-column row, fixed tracks and device order affect actual canvas geometry', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  const studio = await openPublicStudio(page);
  const palette = studio.locator('aside.library');
  const outline = studio.locator('aside.outline');
  const inspector = studio.locator('aside.inspector');
  const modal = studio.getByRole('dialog', { name: 'Choose a column layout' });
  const addColumns = palette.getByRole('button', { name: 'Add columns', exact: true });
  const top = studio.locator('.canvas-page [data-studio-layout=columns]').first();
  const cells = top.locator(':scope > [data-studio-block=stack]');
  const choose = async (preset: string): Promise<void> => {
    await modal.locator(`button[data-layout="${preset}"]`).click();
    await expect(modal).toHaveCount(0);
  };
  await addColumns.click();
  await expect(modal.locator('[data-layout]')).toHaveCount(28);
  await page.keyboard.press('Escape');
  await expect(addColumns).toBeFocused();
  await expect(top).toHaveCount(0);
  await addColumns.press('Enter');
  await choose('2:1');
  await expect(cells).toHaveCount(2);
  await expect.poll(() => ratio(cells)).toBeCloseTo(2, 2);
  const mapCells = outline.locator('ul.tree[data-columns="2"] > li');
  await expect.poll(() => ratio(mapCells)).toBeCloseTo(2, 1);
  await outline.getByRole('button', { name: 'Stack, column 1 of 2', exact: true }).click();
  await expect(inspector.getByRole('button', { name: 'Split into columns' })).toBeVisible();
  await inspector.getByRole('button', { name: 'Add row', exact: true }).click();
  await choose('1:1:1');
  const nested = cells.first().locator('[data-studio-layout=columns]');
  await expect(nested).toHaveCount(2);
  const lower = nested.last().locator(':scope > [data-studio-block=stack]');
  await expect(lower).toHaveCount(3);
  await expect(cells.last().locator('[data-studio-layout=columns]')).toHaveCount(0);
  await expect.poll(() => ratio(cells)).toBeCloseTo(2, 2);
  await expect.poll(() => ratio(lower)).toBeCloseTo(1, 2);
  await inspector.getByRole('button', { name: 'Change layout' }).last().click();
  await choose('1:-240:1');
  await expect(lower.nth(1)).toHaveCSS('width', '240px');
  await inspector.locator('.track-widths summary').last().click();
  const fixed = inspector.getByRole('spinbutton', { name: 'Column 2 width' });
  await fixed.fill('180');
  await fixed.press('Tab');
  await expect(lower.nth(1)).toHaveCSS('width', '180px');
  await studio.locator('.viewport-switcher [data-viewport-id=compact]').click();
  await expect.poll(async () => new Set(await coordinates(lower)).size).toBe(1);
  await inspector.locator('.track-order input').last().check();
  await expect(lower.first()).toHaveCSS('order', '-1');
  await expect(lower.last()).toHaveCSS('order', '-3');
  await studio.locator('.viewport-switcher [data-viewport-id=expanded]').click();
  await expect(lower.first()).toHaveCSS('order', '0');
  await expect(lower.nth(1)).toHaveCSS('width', '180px');
  expect(errors).toEqual([]);
});
