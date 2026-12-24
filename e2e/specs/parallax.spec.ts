import { expect, test } from '@playwright/test';
import { openPublicStudio } from '../support/public-studio.js';

test('parallax is edited in place, follows the visible pane both ways and keeps handles aligned', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 600 });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (entry) => {
    if (entry.type() === 'error') errors.push(entry.text());
  });
  const studio = await openPublicStudio(page);
  await studio.getByRole('button', { name: 'Fullscreen', exact: true }).click();
  const hero = studio.locator('button.pattern-apply[data-pattern-id="studio.pattern/hero"]');
  for (let i = 0; i < 6; i++) await hero.click();
  const heading = studio.locator('.canvas-page [data-studio-block=heading]').nth(2);
  const id = await heading.getAttribute('data-studio-node');
  const handle = studio.locator(`.preview-canvas-region[data-node-id="${id}"]`).first();
  await handle.click();
  const sidebar = studio.locator('aside.inspector');
  await sidebar.locator('.inspector-settings > summary').click();
  await sidebar
    .locator('[data-scalar-key="property:design.animation"] select')
    .selectOption('parallax');
  await sidebar.locator('.parallax-editor summary').click();
  await expect(sidebar.locator('.motion-replay')).toHaveCount(0);
  const pane = studio.locator('main.canvas');
  const top = await pane.evaluate(
    (node) => node.getBoundingClientRect().top + node.clientHeight / 2,
  );
  const before = await heading.boundingBox();
  if (!before) throw new Error('Missing heading geometry');
  await pane.evaluate((node, delta) => node.scrollBy(0, delta), before.y - top);
  const initial = await pane.evaluate((node) => node.scrollTop);
  const track = (name: string) => sidebar.locator(`[data-track="${name}"]`);
  await track('opacity').getByRole('checkbox').check();
  const opacity = () => heading.evaluate((node) => Number(getComputedStyle(node).opacity));
  await expect.poll(opacity).toBeLessThan(0.8);
  const first = await opacity();
  expect(first).toBeGreaterThan(0.2);
  await pane.evaluate((node) => node.scrollBy(0, 90));
  await expect.poll(opacity).toBeGreaterThan(first + 0.05);
  await pane.evaluate((node, value) => node.scrollTo(0, value), initial);
  await expect.poll(opacity).toBeCloseTo(first, 2);
  const value = track('opacity').locator('input[type=range]').first();
  await value.press('Home');
  await value.press('ArrowRight');
  await expect.poll(opacity).toBeGreaterThan(first);
  await expect(track('opacity').locator('input[type=number]').first()).toHaveValue('1');
  await track('opacity').locator('.add-stop').click();
  await expect(track('opacity').locator('.scroll-stop')).toHaveCount(3);
  await sidebar.locator('[name=parallax-opacity-1-position]').fill('65');
  await sidebar.locator('[name=parallax-opacity-1-value]').fill('20');
  await expect.poll(opacity).toBeLessThan(0.21);
  await track('blur').getByRole('checkbox').check();
  await expect(heading).toHaveCSS('filter', /blur\(/u);
  await track('x').getByRole('checkbox').check();
  await sidebar.locator('[name=parallax-x-0-value]').fill('120');
  await expect
    .poll(async () => {
      const rect = await handle.boundingBox(),
        block = await heading.boundingBox();
      return rect && block
        ? Math.abs(rect.x + rect.width / 2 - block.x - block.width / 2) +
            Math.abs(rect.y + rect.height / 2 - block.y - block.height / 2)
        : Infinity;
    })
    .toBeLessThan(2);
  await sidebar.locator('[name=parallax-breakpoint]').fill('900');
  await studio.locator('.viewport-switcher [data-viewport-id=compact]').click();
  await expect(heading).toHaveCSS('filter', 'none');
  await studio.locator('.viewport-switcher [data-viewport-id=expanded]').click();
  await expect(heading).toHaveCSS('filter', /blur\(/u);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(heading).toHaveCSS('filter', 'none');
  await expect(heading).toHaveCSS('opacity', '1');
  await expect(heading).toHaveCSS('transform', 'none');
  expect(errors).toEqual([]);
});
