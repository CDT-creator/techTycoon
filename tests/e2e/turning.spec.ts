import type { Page } from '@playwright/test';
import { button, expect, openCompany, startPhone, test } from './play';

/** Ways to hold a phone, the way it was started in at the end, and a change to a narrower one. */
const TURNS = [
  { width: 400, height: 860 },
  { width: 860, height: 400 },
  { width: 740, height: 340 },
  { width: 400, height: 860 },
  { width: 900, height: 400 },
] as const;

const asked = (page: Page) => page.getByRole('heading', { name: 'Turn your phone sideways' });

/**
 * Turns the phone about on the present screen. A browser that finds the game wider than the
 * glass zooms out to show all of it, and then everything is small until the next reload.
 */
async function turnAbout(page: Page) {
  for (const size of TURNS) {
    await page.setViewportSize(size);
    await expect
      .poll(() =>
        page.evaluate(() => {
          const { width, height } = document.querySelector('.app')!.getBoundingClientRect();
          return { zoom: visualViewport!.scale, width, height };
        }),
      )
      .toEqual({ zoom: 1, ...size });
    await expect(asked(page)).toBeVisible({ visible: size.width < size.height });
  }
}

test('turning the phone keeps every screen at its size', async ({ page }) => {
  await page.goto('/');
  await turnAbout(page);
  await openCompany(page);
  await turnAbout(page);
  await startPhone(page);
  await turnAbout(page);
  await button(page, 'Leave the lab').tap();
  await turnAbout(page);
  for (const place of ['Its page', 'Its box', 'Settings']) {
    await button(page, place).tap();
    await expect(button(page, place)).toBeHidden();
    await turnAbout(page);
    await button(page, /^(Go back|Back)$/)
      .first()
      .tap();
  }
});
