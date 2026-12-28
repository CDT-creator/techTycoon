import type { Page } from '@playwright/test';
import { button, expect, firstPlace, openCompany, openDoors, startPhone, step, test } from './play';

// The Back button of an Android phone. It never leaves the game while there is a step to go back.

/** The game gets ready for the next Back a moment after it has answered the last one. */
async function goBack(page: Page) {
  await page.waitForTimeout(100);
  await page.goBack();
}

test('in the opening it goes back one step at a time', async ({ page }) => {
  await page.goto('/');
  await step(button(page, /^Continue as/), button(page, /^Call it/));
  await step(button(page, /^Call it/), button(page, 'Open for business'));
  await goBack(page);
  await expect(button(page, /^Call it/)).toBeVisible();
  await goBack(page);
  await expect(button(page, /^Continue as/)).toBeVisible();
});

test('from the other years it leads through the door again, and from there to the garage', async ({
  page,
}) => {
  await page.goto('/');
  await openCompany(page);
  const concept = page.getByRole('heading', { name: 'A concept phone' });
  await step(button(page, /The door to other years/), concept);
  await step(button(page, /who is it for/), button(page, 'Take it to the lab'));
  await goBack(page);
  await expect(concept).toBeVisible();
  await goBack(page);
  await expect(page.getByRole('heading', { name: 'A new phone' })).toBeVisible();
  await goBack(page);
  await expect(firstPlace(page)).toBeVisible();
});

test('a second company that is not founded leads back to the first', async ({ page }) => {
  await page.goto('/');
  await openDoors(page, { name: 'Tin Harbour' });
  const sign = button(page, /Tin Harbour.*Your companies/);
  await sign.tap();
  const saves = page.getByRole('dialog', { name: 'Your companies' });
  await saves.getByRole('button', { name: /Slot 2/ }).tap();
  await saves.getByRole('button', { name: 'New company' }).tap();
  await expect(button(page, /^Continue as/)).toBeVisible();
  await goBack(page);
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
  await goBack(page);
  await expect(sum).toBeHidden();
  await goBack(page);
  await button(page, 'Its box').tap();

  const section = (name: string) => page.getByRole('tab', { name, exact: true });
  await expect(section('Looks')).toHaveAttribute('aria-selected', 'true');
  await section('Paper').tap();
  await section('Seal').tap();
  await goBack(page);
  await expect(section('Paper')).toHaveAttribute('aria-selected', 'true');
  await goBack(page);
  await expect(section('Looks')).toHaveAttribute('aria-selected', 'true');
  await goBack(page);
  await expect(button(page, 'Its box')).toBeVisible();
});
