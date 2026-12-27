import { button, expect, goTo, openCompany, panel, rail, step, test } from './play';

test('the opening leads from a name to the first phone', async ({ page }) => {
  await page.goto('/');
  await openCompany(page, { founder: 'Ada Finch', name: 'Tin Harbour' });

  const year = page.getByRole('slider', { name: 'Year' });
  await year.press('End');
  const last = (await year.getAttribute('aria-valuemax'))!;
  await expect(year).toHaveAttribute('aria-valuenow', last);
  const top = page.getByRole('radio', { name: /^Top/ });
  await top.tap();
  await expect(top).toBeChecked();

  const take = button(page, 'Take it to the lab');
  await step(button(page, /who is it for/), take);
  const students = page.getByRole('radio', { name: /^Students/ });
  await students.tap();
  await expect(students).toBeChecked();
  await step(take, rail(page));

  await expect(page.getByRole('heading', { name: 'Model One' })).toBeVisible();
  await expect(button(page, new RegExp(`^${last}`))).toBeVisible();
  await goTo(page, 'Sign off');
  await expect(
    panel(page)
      .getByText(/students/i)
      .first(),
  ).toBeVisible();
  await button(page, 'Leave the lab').tap();
  await expect(page.getByRole('heading', { name: /Ada Finch$/ })).toBeVisible();
  await expect(button(page, /^Tin Harbour/)).toBeVisible();
});

test('the logo and the colour are chosen before the doors open', async ({ page }) => {
  await page.goto('/');
  await step(button(page, /^Continue as/), button(page, /^Call it/));
  await step(button(page, /^Call it/), button(page, 'Open for business'));
  for (const what of ['Logo', 'Company colour']) {
    const other = page.getByRole('radiogroup', { name: what }).getByRole('radio').nth(3);
    await other.tap();
    await expect(other).toBeChecked();
  }
  await step(button(page, 'Back'), button(page, /^Call it/));
  await step(button(page, 'Back'), button(page, /^Continue as/));
});
