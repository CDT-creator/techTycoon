import type { Page } from '@playwright/test';
import { button, expect, goTo, step, test, toTheLab } from './play';

const key = (page: Page, name: string) => page.getByRole('radio', { name, exact: true });
const date = (page: Page) => page.locator('.garage-date b');
const main = (page: Page) => page.locator('.garage-main');

/** From an empty game to a signed phone in development, with the days going by. */
async function development(page: Page) {
  await toTheLab(page);
  await goTo(page, 'Sign off', 'Sign');
  await button(page, 'Write my name').tap();
  await step(button(page, 'Lock the design'), button(page, 'Start development'));
  await step(button(page, 'Start development'), main(page));
  await expect(main(page)).toContainText('Prototype');
}

test('a signed phone goes into development, and the days pass until the prototype asks', async ({
  page,
}) => {
  await development(page);
  await expect(key(page, '1x')).toBeChecked();
  await key(page, '4x').tap();
  await expect(page.getByText('The prototype is here')).toBeVisible({ timeout: 15_000 });
  // The clock stands, and there is one thing to do.
  await expect(date(page)).toHaveText('11 Jan 2007');
  await page.waitForTimeout(900);
  await expect(date(page)).toHaveText('11 Jan 2007');
  await main(page).tap();
  await expect(page.getByRole('heading', { name: 'It works' })).toBeVisible();
});

test('the clock stands still while something lies over the garage, and after leaving it', async ({
  page,
}) => {
  await development(page);
  await key(page, 'Pause').tap();
  const day = await date(page).textContent();
  await page.waitForTimeout(2300);
  await expect(date(page)).toHaveText(day!);

  await key(page, '1x').tap();
  await button(page, /in the bank$/).tap();
  const money = page.getByRole('dialog', { name: 'Money' });
  await expect(money).toContainText('Money to begin with');
  const held = await date(page).textContent();
  await page.waitForTimeout(2300);
  await expect(date(page)).toHaveText(held!);
  await money.getByRole('button', { name: 'Close' }).tap();
  await expect(key(page, '1x')).toBeChecked();

  await button(page, 'Settings').tap();
  await button(page, 'Back').tap();
  await expect(key(page, 'Pause')).toBeChecked();
});

test('the job sheet has the way to the shops, and gives a project up when it is asked twice', async ({
  page,
}) => {
  await development(page);
  await key(page, 'Pause').tap();
  await button(page, 'Job sheet').tap();
  const sheet = page.getByRole('dialog', { name: 'Model One' });
  await expect(sheet.getByRole('listitem')).toHaveCount(6);
  await sheet.getByRole('button', { name: 'Shelve the project' }).tap();
  await sheet.getByRole('button', { name: 'Yes, shelve it' }).tap();
  await expect(sheet).toBeHidden();
  const build = page.getByRole('dialog', { name: 'Build Model One?' });
  await step(button(page, 'Model One is signed Start development'), build);
  await expect(build).toContainText('60 days');
});

test('the date opens the calendar, and the calendar the news of the year', async ({ page }) => {
  await development(page);
  await key(page, 'Pause').tap();
  await button(page, /Jan 2007$/).tap();
  const calendar = page.getByRole('dialog', { name: /January 2007$/ });
  await expect(calendar).toContainText('Launch day');
  await calendar.getByRole('button', { name: 'New this year' }).tap();
  await expect(page.getByRole('heading', { name: 'New in 2007' })).toBeVisible();
  await button(page, 'Back to the garage').tap();
  await expect(main(page)).toBeVisible();
});
