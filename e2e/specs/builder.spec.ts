import { expect, test } from '@playwright/test';
import { openPublicStudio } from '../support/public-studio.js';

test('the grouped chooser and the dock share a search and an explicit destination', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  const studio = await openPublicStudio(page);
  const workspace = studio.locator('.workspace');
  const library = studio.getByRole('complementary', { name: 'Block palette' });
  const search = library.getByLabel('Search blocks and patterns');
  const destination = library.locator('.library-destination');
  const outline = studio.getByRole('complementary', { name: 'Outline', exact: true });
  const blocks = studio.locator('.canvas-page [data-studio-block]');

  await expect(workspace).toHaveAttribute('data-chooser', 'docked');
  await library.getByRole('button', { name: 'Heading', exact: true }).click();
  await outline.getByRole('button', { name: 'Add block before' }).press('Enter');
  await expect(workspace).toHaveAttribute('data-chooser', 'expanded');
  await expect(search).toBeFocused();
  await expect(destination).toHaveText('Adding to the page, position 1 of 2');
  await expect(library.locator('.chooser-group h3')).toHaveText([
    'Essentials',
    'Content',
    'Media',
    'Layout',
    'Collections',
  ]);
  await search.fill('divider');
  await expect(library.locator('.palette button')).toHaveAccessibleName('Divider');
  await library.getByRole('button', { name: 'Dock in sidebar' }).press('Enter');
  await expect(workspace).toHaveAttribute('data-chooser', 'docked');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('divider');
  await expect(destination).toHaveText('Adding to the page, position 1 of 2');
  await library.getByRole('button', { name: 'Divider', exact: true }).press('Enter');
  await expect(blocks).toHaveCount(2);
  await expect(blocks.first()).toHaveAttribute('data-studio-block', 'divider');
  await expect(blocks.last()).toHaveAttribute('data-studio-block', 'heading');
  await expect(destination).toHaveCount(0);

  await outline.getByRole('button', { name: 'Add block after' }).click();
  await expect(search).toHaveValue('');
  await search.press('Escape');
  await expect(workspace).toHaveAttribute('data-chooser', 'docked');
  await expect(search).toBeFocused();
  await expect(destination).toHaveCount(0);
  await expect(blocks).toHaveCount(2);
});

test('selection tools edit the page and toggling the sidebar preserves the current edit', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const studio = await openPublicStudio(page);
  const tools = studio.locator('.canvas-tools');
  const inspector = studio.locator('aside.inspector');
  const canvas = studio.locator('.local-canvas-host');
  const title = inspector.locator('[data-scalar-key="port:text"] input');
  const headings = canvas.getByRole('heading', { name: 'Our services', exact: true });
  await studio
    .locator('aside.library')
    .getByRole('button', { name: 'Heading', exact: true })
    .click();
  await tools.getByRole('button', { name: /Edit/ }).click();
  await expect(title).toBeFocused();
  await title.fill('Our services');
  await expect(headings).toHaveCount(1);

  await studio.getByRole('button', { name: 'Hide sidebar' }).click();
  await expect(inspector).toBeHidden();
  await expect(headings).toBeVisible();
  await studio.getByRole('button', { name: 'Show sidebar' }).click();
  await expect(title).toBeVisible();
  await expect(title).toHaveValue('Our services');

  await tools.getByRole('button', { name: 'Duplicate' }).click();
  await expect(headings).toHaveCount(2);
  await tools.getByRole('button', { name: 'Delete' }).click();
  await expect(headings).toHaveCount(1);
  await studio.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(headings).toHaveCount(2);
  await studio.locator('.preview-canvas-region').first().click();
  await tools.getByRole('button', { name: 'Add after' }).click();
  await expect(studio.locator('.library-destination')).toHaveText(
    'Adding to the page, position 2 of 3',
  );
  await studio
    .locator('aside.library')
    .getByRole('button', { name: 'Divider', exact: true })
    .click();
  await expect(canvas.locator('[data-studio-block]').nth(1)).toHaveAttribute(
    'data-studio-block',
    'divider',
  );
  expect(errors).toEqual([]);
});

test('standalone rich text formats the real selection and pastes plain text under strict CSP', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1560, height: 960 });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const studio = await openPublicStudio(page);
  const inspector = studio.locator('aside.inspector');
  const preview = studio.locator('.canvas-page [data-studio-block="rich-text"]');
  await studio.locator('.palette-block[data-block-type="studio.core/rich-text"]').click();
  await studio.locator('aside.outline .outline-edit').first().click();
  const paragraph = inspector.getByRole('textbox', { name: 'Paragraph', exact: true });
  await paragraph.fill('Welcome');
  await expect(preview).toHaveText('Welcome');
  await paragraph.press('ControlOrMeta+a');
  await inspector.getByRole('button', { name: 'Bold selected text' }).click();
  await expect(preview.locator('strong')).toHaveText('Welcome');

  await paragraph.press('ControlOrMeta+a');
  await paragraph.evaluate((field) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', 'New words');
    clipboardData.setData('text/html', '<i>Formatted words</i>');
    field.dispatchEvent(
      new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData }),
    );
  });
  await expect(preview).toHaveText('New words');
  await expect(preview.locator('i, em')).toHaveCount(0);
  await studio.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(preview.locator('strong')).toHaveText('Welcome');
  expect(errors).toEqual([]);
});
