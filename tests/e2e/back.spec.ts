import { button, expect, openCompany, startPhone, step, test } from './play';

// The Back button of an Android phone. It never leaves the game while there is a step to go back.

test('in the opening it goes back one step at a time', async ({ page }) => {
  await page.goto('/');
  await step(button(page, /^Continue as/), button(page, /^Call it/));
  await step(button(page, /^Call it/), button(page, 'Open for business'));
  await page.goBack();
  await expect(button(page, /^Call it/)).toBeVisible();
  await page.goBack();
  await expect(button(page, /^Continue as/)).toBeVisible();
});

test('from the choice of a new phone it leads to the garage', async ({ page }) => {
  await page.goto('/');
  await openCompany(page);
  await step(button(page, /who is it for/), button(page, 'Take it to the lab'));
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'A new phone' })).toBeVisible();
  await page.goBack();
  await expect(button(page, /Your first phone goes here/)).toBeVisible();
});

test('a second company that is not founded leads back to the first', async ({ page }) => {
  await page.goto('/');
  await openCompany(page, { name: 'Tin Harbour' });
  await button(page, 'Back home').tap();
  const sign = button(page, /Tin Harbour.*Your companies/);
  await sign.tap();
  const saves = page.getByRole('dialog', { name: 'Your companies' });
  await saves.getByRole('button', { name: /Slot 2/ }).tap();
  await saves.getByRole('button', { name: 'New company' }).tap();
  await expect(button(page, /^Continue as/)).toBeVisible();
  await page.goBack();
  await expect(sign).toBeVisible();
});

test('in the lab it closes a sum before it leaves, and in the box it retraces the sections', async ({
  page,
}) => {
  await page.goto('/');
  await openCompany(page);
  await startPhone(page);
  await button(page, /hours/).first().tap();
  const sum = page.getByRole('complementary');
  await expect(sum).toBeVisible();
  await page.goBack();
  await expect(sum).toBeHidden();
  await page.goBack();
  await button(page, 'Its box').tap();

  const section = (name: string) => page.getByRole('tab', { name, exact: true });
  await expect(section('Looks')).toHaveAttribute('aria-selected', 'true');
  await section('Paper').tap();
  await section('Seal').tap();
  await page.goBack();
  await expect(section('Paper')).toHaveAttribute('aria-selected', 'true');
  await page.goBack();
  await expect(section('Looks')).toHaveAttribute('aria-selected', 'true');
  await page.goBack();
  await expect(button(page, 'Its box')).toBeVisible();
});
