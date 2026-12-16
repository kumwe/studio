import { expect, test, type Locator } from '@playwright/test';
import { openPublicStudio } from '../support/public-studio.js';

// Inspect the actual animation in the same browser task as the navigation.
// Waiting for a frame on a busy runner can miss a complete transition.
async function activate(button: Locator, panel: string) {
  return button.evaluate(async (target, name) => {
    const root = target.getRootNode() as ShadowRoot;
    (target as HTMLButtonElement).click();
    await Promise.resolve();
    const view = root.querySelector('aside.' + name);
    if (!view) throw new Error('Missing sidebar panel');
    const content = view.querySelector(name === 'outline' ? '.tree' : '.inspector-default');
    if (!content || view.getAnimations().length) throw new Error('Expected a stationary panel');
    return content.getAnimations().map(({ effect }) => {
      if (!(effect instanceof KeyframeEffect)) throw new Error('Missing keyframes');
      return [effect.getTiming().duration, effect.getKeyframes()[0]?.transform];
    });
  }, panel);
}

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`moving into and out of a long outline respects motion preference (${reducedMotion})`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await page.setViewportSize({ width: 1480, height: 820 });
    const studio = await openPublicStudio(page);
    const library = studio.locator('aside.library');
    const outline = studio.locator('aside.outline');
    const inspector = studio.locator('aside.inspector');
    const insert = library.getByRole('button', { name: 'Heading', exact: true });
    for (let i = 0; i < 12; i++) await insert.click();
    const heading = outline.locator('.outline-entry').nth(6);
    const offset = () =>
      heading.evaluate(
        (row) =>
          row.getBoundingClientRect().top -
          (row.closest('aside')?.getBoundingClientRect().top ?? 0),
      );
    await heading.evaluate((row) => row.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const before = await offset();
    expect(await outline.evaluate((panel) => panel.scrollTop)).toBeGreaterThan(0);
    expect(await activate(heading, 'inspector')).toEqual(
      reducedMotion === 'reduce' ? [] : [[200, 'translateX(12px)']],
    );
    await expect(inspector.locator('[data-scalar-key="port:text"] input')).toBeFocused();
    expect(await activate(inspector.locator('.panel-back'), 'outline')).toEqual(
      reducedMotion === 'reduce' ? [] : [[200, 'translateX(-12px)']],
    );
    await expect(heading).toBeFocused();
    await expect.poll(offset).toBeCloseTo(before, 0);
  });
}

test('the Animation selector applies to the heading and survives reopening', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 920 });
  const studio = await openPublicStudio(page);
  await studio
    .locator('aside.library')
    .getByRole('button', { name: 'Heading', exact: true })
    .click();
  const row = studio.locator('aside.outline .outline-entry');
  const inspector = studio.locator('aside.inspector');
  const settings = inspector.locator('.inspector-settings > summary');
  const animation = inspector.getByRole('combobox', { name: 'Animation', exact: true });
  const rendered = studio.locator('.canvas-page [data-studio-block="heading"]');
  await row.click();
  await settings.click();
  await expect(animation).toHaveValue('none');
  await animation.selectOption('fade');
  await expect(rendered).toHaveAttribute('data-studio-animation', 'fade');
  await inspector.locator('.panel-back').click();
  await row.click();
  await settings.click();
  await expect(animation).toHaveValue('fade');
  await animation.selectOption('none');
  await expect(rendered).toHaveAttribute('data-studio-animation', 'none');
});
