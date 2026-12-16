import { expect, test, type Locator, type Page } from '@playwright/test';
import { openPublicStudio } from '../support/public-studio.js';

async function carry(page: Page, source: Locator, target: Locator, fraction = 0.5): Promise<void> {
  await source.hover();
  await source.locator('.map-handle').hover();
  const bounds = await target.boundingBox();
  if (!bounds) throw new Error('Missing map drop destination.');
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + fraction * bounds.height, {
    steps: 8,
  });
}

test('one click on an unselected heading opens its text field and Back restores the row', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  const studio = await openPublicStudio(page);
  const library = studio.locator('aside.library');
  const heading = studio
    .locator('aside.outline')
    .getByRole('button', { name: 'Heading', exact: true });
  await library.getByRole('button', { name: 'Heading', exact: true }).click();
  await library.getByRole('button', { name: 'Divider', exact: true }).click();
  await expect(heading).toHaveAttribute('aria-pressed', 'false');

  await heading.click();
  const inspector = studio.locator('aside.inspector');
  const title = inspector.locator('[data-scalar-key="port:text"] input');
  await expect(title).toBeFocused();
  await title.fill('Made in Windhoek');
  await expect(
    studio.locator('.canvas-page').getByRole('heading', { name: 'Made in Windhoek' }),
  ).toBeVisible();
  await inspector.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(heading).toHaveAttribute('aria-pressed', 'true');
  await expect(heading).toBeFocused();
});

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
  await page.mouse.move(0, 0);
  const grips = outline.locator('.map-handle:visible');
  await expect(grips).toHaveCount(0);
  await expect(heading).toHaveCSS('border-top-width', '1px');
  await expect(heading).not.toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
  const beforeHover = await heading.boundingBox();
  const idleColor = await heading.evaluate((row) => getComputedStyle(row).borderTopColor);
  await heading.hover();
  await expect(heading).not.toHaveCSS('border-top-color', idleColor);
  await expect(grips).toHaveCount(1);
  await expect(heading.locator('.map-handle')).toBeVisible();
  expect(await heading.boundingBox()).toEqual(beforeHover);
  const actions = first.locator('.map-actions');
  await expect(actions).toBeVisible();
  await expect(first.locator('.map-after')).toBeVisible();
  await actions.click();
  await expect(heading).toHaveAttribute('aria-pressed', 'true');
  await expect(first.locator('.outline-controls')).toBeVisible();

  await carry(page, heading, divider, 0.8);
  await expect(outline.locator('[data-drop="after"]')).toHaveCount(1);
  await page.mouse.up();
  await expect(studio.locator('.workspace')).toHaveAttribute('data-panel-view', 'structure');
  await expect.poll(() => order(stacks.first())).toEqual(['divider', 'heading']);
  await expect(heading).toBeFocused();

  const emptyColumn = second.locator('button.map-add-empty');
  await carry(page, heading, emptyColumn);
  await expect(second.locator('[data-drop="inside"]')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(studio.locator('.workspace')).toHaveAttribute('data-panel-view', 'structure');
  await expect(outline.locator('[data-drop]')).toHaveCount(0);
  await expect.poll(() => order(stacks.first())).toEqual(['divider', 'heading']);
  await carry(page, heading, emptyColumn);
  await page.mouse.up();
  await expect(studio.locator('.workspace')).toHaveAttribute('data-panel-view', 'structure');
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
  await expect(studio.locator('.workspace')).toHaveAttribute('data-panel-view', 'structure');
  await expect.poll(() => order(stacks.last())).toEqual(['heading']);
  await expect.poll(() => order(stacks.first())).toEqual(['divider']);
  await undo.click();
  await expect.poll(() => order(stacks.first())).toEqual(['heading', 'divider']);
});

test.describe('touch outline', () => {
  test.use({ hasTouch: true });

  test('one tap edits the block and Back reveals the grip for touch reordering', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 960 });
    const studio = await openPublicStudio(page);
    const library = studio.locator('aside.library');
    const outline = studio.locator('aside.outline');
    await library.getByRole('button', { name: 'Heading', exact: true }).tap();
    await library.getByRole('button', { name: 'Divider', exact: true }).tap();
    const heading = outline.getByRole('button', { name: 'Heading', exact: true });
    const handle = heading.locator('.map-handle');
    await expect(handle).toBeHidden();
    await expect(handle).toHaveCSS('pointer-events', 'none');
    await heading.tap();
    const inspector = studio.locator('aside.inspector');
    await expect(inspector.locator('[data-scalar-key="port:text"] input')).toBeFocused();
    await inspector.getByRole('button', { name: 'Back', exact: true }).tap();
    await expect(heading).toBeFocused();
    await expect(heading).toHaveAttribute('aria-pressed', 'true');
    await expect(handle).toBeVisible();
    await expect(handle).toHaveCSS('pointer-events', 'auto');
    await expect(outline.locator('.map-handle:visible')).toHaveCount(1);
  });
});
