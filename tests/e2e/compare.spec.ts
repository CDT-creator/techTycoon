import { button, expect, test, toTheLab } from './play';

test('a phone is compared with a rival of its year', async ({ page }) => {
  await toTheLab(page);
  await button(page, 'Leave the lab').tap();
  await button(page, 'Compare').tap();
  const picker = page.getByRole('region', { name: 'Choose phones' });
  await expect(picker.getByRole('heading', { name: 'Which phones?' })).toBeVisible();
  await expect(picker.getByRole('status')).toHaveText('Choose one more');
  await expect(button(page, 'Choose one more')).toBeDisabled();

  const shelf = picker.locator('section', {
    has: page.getByRole('heading', { name: 'On sale in 2007' }),
  });
  await shelf.getByRole('button').first().tap();
  await picker.getByRole('button', { name: 'Compare', exact: true }).tap();
  await expect(
    page.getByRole('heading', { name: /^Compare .* and Model One|^Compare Model One and / }),
  ).toBeVisible();
});
