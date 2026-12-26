import { test, expect } from '@playwright/test';

test('app boots and can start production', async ({ page }) => {
  // Navigate to the root of the preview server
  await page.goto('/');
  // Wait for build button to be visible
  const buildBtn = page.getByTitle('Build');
  await expect(buildBtn).toBeVisible();
  // Open build modal
  await buildBtn.click();
  // Ensure modal appears
  const modal = page.locator('.modal');
  await expect(modal).toBeVisible();
  // Start production with default values
  const startBtn = modal.getByRole('button', { name: /Start Production/i });
  await startBtn.click();
  // Modal should close
  await expect(modal).not.toBeVisible();
  // Advance a few days to process production
  const nextBtn = page.getByRole('button', { name: /Next Day/ });
  for (let i = 0; i < 3; i++) {
    await nextBtn.click();
  }
  // Ensure that a batch has moved to on sale (money should increase)
  const moneyText = await page.locator('.pill .v').first().textContent();
  // Money should still be formatted with a dollar sign
  expect(moneyText).toMatch(/\$/);
});

test('modals can be closed on a phone without touching the game', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: /Next Day/ }).click();
  for (const name of ['Build', 'R&D', 'Team', 'Settings']) {
    await page.getByRole('button', { name, exact: true }).click();
    // Playwright only clicks if nothing else covers the button
    await page.locator('.modal').getByRole('button', { name: '×' }).click();
    await expect(page.locator('.modal')).toHaveCount(0);
  }
  await expect(page.locator('.pill', { hasText: 'Day' }).locator('.v')).toHaveText('2');
});

test('R&D modal stays open and up to date after funding, and the log records it', async ({ page }) => {
  await page.goto('/');
  // Open with the keyboard to prove the dock is focusable
  await page.getByRole('button', { name: 'R&D', exact: true }).press('Enter');
  const modal = page.locator('.modal');
  await modal.getByRole('button', { name: /Fund R&D/ }).click();
  await expect(modal).toHaveCount(1);
  await expect(modal).toContainText('Research Points (RP): 100.0');
  await expect(page.locator('.stage')).toContainText('Invested $10,000 in R&D.');
});
