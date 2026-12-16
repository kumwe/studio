import { expect, test, type Locator, type Page } from '@playwright/test';
import { openPublicStudio } from '../support/public-studio.js';

async function carry(page: Page, source: Locator, target: Locator, fraction = 0.5): Promise<void> {
  await source.locator('.map-handle').hover();
  const bounds = await target.boundingBox();
  if (!bounds) throw new Error('Missing map drop destination.');
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + fraction * bounds.height, {
    steps: 8,
  });
}

test('the structure map reorders and moves between live columns with one undo per drop', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 1200 });
  const studio = await openPublicStudio(page);
  const palette = studio.locator('aside.library');
  const outline = studio.locator('aside.outline');
  const undo = studio.getByRole('button', { name: 'Undo', exact: true });
  const add = outline.locator('button.add-blocks-toggle');
  const closeLibrary = async (): Promise<void> => {
    if ((await add.getAttribute('aria-expanded')) === 'true') await add.click();
  };
  await palette.locator('button.palette-columns[data-columns="2"]').click();
  await closeLibrary();
  const columns = outline.locator('ul.tree[data-columns="2"] > li');
  const first = columns.first();
  const second = columns.last();
  await expect(columns).toHaveCount(2);
  const left = await first.boundingBox();
  const right = await second.boundingBox();
  if (!left || !right) throw new Error('Missing column geometry.');
  expect(right.x).toBeGreaterThan(left.x);
  expect(right.y).toBe(left.y);

  await first.locator('button.map-add-empty').click();
  await palette.getByRole('button', { name: 'Heading', exact: true }).click();
  await closeLibrary();
  await first.locator('button.outline-add-after').click();
  await palette.getByRole('button', { name: 'Divider', exact: true }).click();
  await closeLibrary();

  const heading = outline.getByRole('button', { name: 'Heading', exact: true });
  const divider = outline.getByRole('button', { name: 'Divider', exact: true });
  const stacks = studio.locator('.canvas-page [data-studio-block="stack"]');
  const order = async (stack: Locator): Promise<(string | null)[]> =>
    stack
      .locator('[data-studio-block]')
      .evaluateAll((elements) =>
        elements.map((element) => element.getAttribute('data-studio-block')),
      );
  await expect.poll(() => order(stacks.first())).toEqual(['heading', 'divider']);
  await heading.hover();
  await expect(first.locator('.map-edit')).toBeVisible();
  await expect(first.locator('.map-after')).toBeVisible();

  await carry(page, heading, divider, 0.8);
  await expect(outline.locator('[data-drop="after"]')).toHaveCount(1);
  await page.mouse.up();
  await expect.poll(() => order(stacks.first())).toEqual(['divider', 'heading']);
  await expect(heading).toBeFocused();

  const emptyColumn = second.locator('button.map-add-empty');
  await carry(page, heading, emptyColumn);
  await expect(second.locator('[data-drop="inside"]')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(outline.locator('[data-drop]')).toHaveCount(0);
  await expect.poll(() => order(stacks.first())).toEqual(['divider', 'heading']);
  await carry(page, heading, emptyColumn);
  await page.mouse.up();
  await expect.poll(() => order(stacks.last())).toEqual(['heading']);
  await expect.poll(() => order(stacks.first())).toEqual(['divider']);
  await expect(heading).toBeFocused();
  await undo.click();
  await expect.poll(() => order(stacks.first())).toEqual(['divider', 'heading']);
  await undo.click();
  await expect.poll(() => order(stacks.first())).toEqual(['heading', 'divider']);

  // The same handle can also land over a measured canvas container.
  await carry(page, heading, studio.locator('.preview-canvas-add-zone > rect'));
  await expect(studio.locator('.preview-canvas-drop-indicator')).toBeVisible();
  await page.mouse.up();
  await expect.poll(() => order(stacks.last())).toEqual(['heading']);
  await expect.poll(() => order(stacks.first())).toEqual(['divider']);
  await undo.click();
  await expect.poll(() => order(stacks.first())).toEqual(['heading', 'divider']);
});
