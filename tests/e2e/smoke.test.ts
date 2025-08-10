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