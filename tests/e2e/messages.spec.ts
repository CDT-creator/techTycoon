import type { Locator } from '@playwright/test';
import { button, expect, openCompany, test, toTheLab } from './play';

async function apart(one: Locator, other: Locator) {
  const [a, b] = [(await one.boundingBox())!, (await other.boundingBox())!];
  const across = a.x < b.x + b.width && b.x < a.x + a.width;
  const down = a.y < b.y + b.height && b.y < a.y + a.height;
  return !(across && down);
}

test('a message stands clear of the main button, and its own button works', async ({ page }) => {
  await page.goto('/');
  await openCompany(page, { name: 'Tin Harbour' });
  await button(page, 'Back home').tap();
  await button(page, /Tin Harbour.*Your companies/).tap();
  const saves = page.getByRole('dialog', { name: 'Your companies' });
  await saves.getByRole('button', { name: /Slot 2/ }).tap();
  await saves.getByRole('button', { name: 'New company' }).tap();

  const said = page.getByRole('status').filter({ hasText: 'Tin Harbour is saved in slot 1' });
  await expect(said).toBeVisible();
  // The message itself. What is around it lets fingers through.
  const message = said.getByRole('button', { name: 'Close this message' }).locator('..');
  expect(await apart(message, button(page, /^Continue as/))).toBe(true);
  await said.getByRole('button', { name: 'Go back' }).tap();
  await expect(button(page, /Tin Harbour.*Your companies/)).toBeVisible();
});

test('a message and an open dialog can both be used', async ({ page }) => {
  await toTheLab(page);
  await button(page, 'More').tap();
  const more = page.getByRole('dialog', { name: 'Model One' });
  await more.getByRole('button', { name: /^Make a copy/ }).tap();
  const close = button(page, 'Close this message');
  await expect(close).toBeVisible();
  await button(page, 'More').tap();
  const copy = page.getByRole('dialog', { name: 'Model Two' });
  await expect(copy).toBeVisible();
  await expect.poll(() => apart(close.locator('..'), copy)).toBe(true);
  await close.tap();
  await expect(close).toBeHidden();
  await expect(copy).toBeVisible();
});
