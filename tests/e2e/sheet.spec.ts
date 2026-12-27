import type { Page } from '@playwright/test';
import { button, expect, goTo, middleOf, panel, test, toTheLab } from './play';

/** Opens the pre-flight sheet at the line to sign on. */
async function toTheLine(page: Page) {
  await goTo(page, 'Sign off');
  await panel(page).getByRole('tab', { name: 'Sign' }).tap();
}
const lock = (page: Page) => button(page, 'Lock the design');
const signedOff = (page: Page) => page.getByRole('heading', { name: 'Model One is signed off' });

test('the sheet is read, signed with a finger and opened again', async ({ page, finger }) => {
  await toTheLab(page);
  await goTo(page, 'Sign off');
  for (const part of await panel(page).getByRole('tab').all()) await part.tap();
  await expect(lock(page)).toBeDisabled();

  const line = await middleOf(panel(page).getByRole('img', { name: /^Sign here/ }));
  await finger.drag({ x: line.x - 60, y: line.y + 10 }, { x: 120, y: -20 });
  await lock(page).tap();
  await expect(signedOff(page)).toBeVisible();

  await button(page, 'Reopen the design').tap();
  await expect(signedOff(page)).toBeHidden();
  await expect(lock(page)).toBeDisabled();
});

test('changing a signed design opens it again', async ({ page, finger }) => {
  await toTheLab(page);
  await toTheLine(page);
  await button(page, 'Write my name').tap();
  await lock(page).tap();
  await expect(signedOff(page)).toBeVisible();

  await goTo(page, 'Battery', 'Battery');
  const dial = panel(page).getByRole('slider', { name: 'Battery' });
  await finger.drag(await middleOf(dial), { x: -40 });
  await expect(page.getByText('Model One is open again')).toBeVisible();
  await toTheLine(page);
  await expect(lock(page)).toBeDisabled();
});

test('a phone that cannot be built is not signed until it is mended', async ({ page }) => {
  await toTheLab(page);
  await goTo(page, 'Shape', 'Thickness');
  await button(page, /^Thickness.*Type a number/).tap();
  const field = panel(page).getByRole('textbox', { name: 'Thickness' });
  await field.fill('5');
  await field.press('Enter');
  await toTheLine(page);
  await expect(page.getByRole('heading', { name: 'It cannot be signed yet' })).toBeVisible();
  await expect(lock(page)).toBeHidden();
  await button(page, 'Let the engineers fix it').tap();
  await expect(lock(page)).toBeVisible();
});
