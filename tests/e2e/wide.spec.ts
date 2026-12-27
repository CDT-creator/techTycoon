import { stations } from '../../src/design/stations';
import { expect, goTo, panel, test, toTheLab } from './play';

// A window on a computer, where the panel is wide enough to tempt lines onto one row.
test.use({ viewport: { width: 1280, height: 720 }, isMobile: false });

test('on a wide screen every bench shows its whole name', async ({ page }) => {
  await toTheLab(page);
  for (const { name, short } of stations) {
    await goTo(page, short);
    const heading = panel(page).getByRole('heading', { name, level: 2 });
    await expect(heading).toBeVisible();
    const spare = await heading.evaluate((el) => el.clientWidth - el.scrollWidth);
    expect(spare, `${name} is cut short`).toBeGreaterThanOrEqual(0);
  }
});
