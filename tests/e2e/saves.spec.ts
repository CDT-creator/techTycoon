import {
  button,
  expect,
  goTo,
  middleOf,
  openCompany,
  panel,
  startPhone,
  test,
  toTheLab,
} from './play';

test('a phone is still there after a reload', async ({ page, finger }) => {
  await toTheLab(page);
  await goTo(page, 'Battery', 'Battery');
  const dial = panel(page).getByRole('slider', { name: 'Battery' });
  await finger.drag(await middleOf(dial), { x: 60 });
  await expect(button(page, 'Undo')).toBeEnabled();
  const battery = await dial.getAttribute('aria-valuenow');

  await button(page, 'Leave the lab').tap();
  await expect(button(page, /Carry on with Model One/)).toBeVisible();
  await page.reload();
  await button(page, /Carry on with Model One/).tap();
  await goTo(page, 'Battery', 'Battery');
  await expect(dial).toHaveAttribute('aria-valuenow', battery!);
});

test('two companies live in two slots', async ({ page }) => {
  await page.goto('/');
  await openCompany(page, { name: 'Tin Harbour' });
  await startPhone(page);
  await button(page, 'Leave the lab').tap();

  const sign = (company: string) => button(page, new RegExp(`${company}.*Your companies`));
  await sign('Tin Harbour').tap();
  const saves = page.getByRole('dialog', { name: 'Your companies' });
  await saves.getByRole('button', { name: /Slot 2/ }).tap();
  await saves.getByRole('button', { name: 'New company' }).tap();
  await openCompany(page, { name: 'Second Wind' });
  await button(page, 'Back home').tap();
  await expect(sign('Second Wind')).toBeVisible();
  await expect(button(page, /Your first phone goes here/)).toBeVisible();

  await page.reload();
  await sign('Second Wind').tap();
  await saves.getByRole('button', { name: /Tin Harbour/ }).tap();
  await saves.getByRole('button', { name: 'Play this one' }).tap();
  await expect(sign('Tin Harbour')).toBeVisible();
  await expect(button(page, /Carry on with Model One/)).toBeVisible();
});

test('the page, the box, the comparison and the settings open from home and lead back', async ({
  page,
}) => {
  await toTheLab(page);
  await button(page, 'Leave the lab').tap();
  for (const place of ['Its page', 'Its box', 'Compare', 'Settings']) {
    await button(page, place).tap();
    await expect(button(page, place)).toBeHidden();
    // The first one: there is also a button for the back of the phone.
    await button(page, /^(Go back|Back)$/)
      .first()
      .tap();
    await expect(button(page, place)).toBeVisible();
  }
  // The phone's own Back button does the same.
  await button(page, 'Its page').tap();
  await expect(button(page, 'Its page')).toBeHidden();
  await page.goBack();
  await expect(button(page, 'Its page')).toBeVisible();
});
