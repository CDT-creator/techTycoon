import {
  button,
  expect,
  firstPlace,
  goTo,
  openCompany,
  openDoors,
  panel,
  rail,
  step,
  test,
} from './play';

test('the opening leads from a name over the first morning to the first phone', async ({
  page,
}) => {
  await page.goto('/');
  await openDoors(page, { founder: 'Ada Finch', name: 'Tin Harbour' });
  // The garage on 1 January 2007, with the money, a clock that stands still and one thing to do.
  await expect(page.getByRole('heading', { name: /Ada Finch$/ })).toBeVisible();
  await expect(button(page, /^Tin Harbour/)).toBeVisible();
  await expect(button(page, /^\$2,500,000/)).toBeVisible();
  await expect(button(page, /1 Jan 2007$/)).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Pause' })).toBeChecked();

  await step(button(page, 'Start with Your first phone'), button(page, /who is it for/));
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
  await goTo(page, 'Sign off');
  await expect(
    panel(page)
      .getByText(/students/i)
      .first(),
  ).toBeVisible();
  await button(page, 'Leave the lab').tap();
  await expect(button(page, 'Carry on with Model One')).toBeVisible();
});

test('a company can open in any year, and is told what it finds there', async ({ page }) => {
  await page.goto('/');
  await openCompany(page, { year: 'last' });
  await expect(page.locator('.start-era')).toContainText('2026');
  await expect(page.locator('.start-era')).toContainText('1 January');
});

test('behind the small door a phone of any year can be drawn, and it waits on the shelf', async ({
  page,
}) => {
  await page.goto('/');
  await openCompany(page);
  await expect(page.getByRole('slider', { name: 'Year' })).toBeHidden();
  const year = page.getByRole('slider', { name: 'Year' });
  await step(button(page, /The door to other years/), year);
  await expect(page.getByRole('heading', { name: 'A concept phone' })).toBeVisible();
  await year.press('End');
  const last = (await year.getAttribute('aria-valuemax'))!;
  await expect(year).toHaveAttribute('aria-valuenow', last);
  const take = button(page, 'Take it to the lab');
  await step(button(page, /who is it for/), take);
  await step(take, rail(page));
  await expect(button(page, new RegExp(`^${last}`))).toBeVisible();

  await goTo(page, 'Sign off', 'Sign');
  await button(page, 'Write my name').tap();
  await button(page, 'Lock the design').tap();
  await expect(page.getByRole('heading', { name: 'Model One is a concept' })).toBeVisible();
  await button(page, 'Put it on the shelf').tap();
  await expect(page.getByText(/^waits for “/)).toBeVisible();
  // Nothing nags: the way on is a phone that can be built.
  await expect(button(page, 'Start on A new phone')).toBeVisible();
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
  await expect(firstPlace(page)).toBeHidden();
});
