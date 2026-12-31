import type { Locator, Page } from '@playwright/test';
import { button, expect, type Finger, goTo, middleOf, panel, step, test, toTheLab } from './play';

/** At four times the speed a day takes half a second. Here it passes in a blink, and nothing else is hurried. */
const hurry = (page: Page) =>
  page.addInitScript(() => {
    const wait = window.setTimeout.bind(window);
    const quick = (run: TimerHandler, after?: number, ...rest: unknown[]) =>
      wait(run, after === 500 ? 12 : after, ...rest);
    window.setTimeout = quick as typeof window.setTimeout;
  });

const garage = (page: Page) => page.locator('.garage');
const side = (page: Page) => page.locator('.stop-side');
const answers = (page: Page) => side(page).getByRole('radiogroup').getByRole('radio');
const figure = (page: Page, id: string) => page.locator(`.stop-figures [data-figure="${id}"] b`);
/** The date of the launch on the road at the left. */
const launchDay = (page: Page) =>
  page.getByRole('list', { name: 'The way to the shops' }).getByRole('listitem').last();
const title = (page: Page, name: string | RegExp) => side(page).getByRole('heading', { name });

/** Lets the days pass until the next question waits, and goes to it. */
async function toTheNextStop(page: Page) {
  const onward = page.locator('.garage-main');
  const fast = page.getByRole('radio', { name: '4x' });
  await expect(async () => {
    if (await side(page).isVisible()) return;
    const next = await onward.getAttribute('data-next', { timeout: 1000 });
    if (next === 'answer') await onward.tap({ timeout: 1000 });
    else if (next === 'look') {
      // Something new in the shops, or a paper to look at first.
      await onward.tap({ timeout: 1000 });
      await button(page, /garage|^Go back$|^Back$/i)
        .first()
        .tap({ timeout: 1000 });
    } else if (!(await fast.isChecked())) await fast.tap({ timeout: 1000 });
    await expect(side(page)).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 60_000, intervals: [150] });
}

/** Past the film, as somebody who has no patience would go. */
async function pastTheFilm(page: Page) {
  await expect(async () => {
    const on = button(page, 'Go on');
    if (await on.isVisible()) await on.tap({ timeout: 1000 });
    await expect(on).toBeHidden({ timeout: 500 });
  }).toPass();
}

/** Rests a finger on an answer, sees what that shows, and lifts it again without having chosen anything. */
async function rest(finger: Finger, on: Locator, sees: () => Promise<void>) {
  await finger.press(await middleOf(on));
  await sees();
  await finger.lift();
  await expect(on).toHaveAttribute('aria-checked', 'false');
}

test('a phone goes through the workshop: a tight place, the lab, and the first ones off the line', async ({
  page,
  finger,
}) => {
  test.setTimeout(240_000);
  await hurry(page);
  await toTheLab(page);
  await goTo(page, 'Sign off');
  await panel(page).getByRole('tab', { name: 'Sign' }).tap();
  await button(page, 'Write my name').tap();
  await button(page, 'Lock the design').tap();
  await step(button(page, 'Start development'), garage(page));

  await test.step('the prototype has three ways out, and resting on one only shows it', async () => {
    await toTheNextStop(page);
    await pastTheFilm(page);
    await expect(title(page, 'It works. Almost.')).toBeVisible();
    await expect(answers(page)).toHaveCount(3);
    const [thick, day] = [figure(page, 'thickness'), launchDay(page)];
    const [drawn, planned] = [await thick.textContent(), await day.textContent()];
    const thicker = answers(page).filter({ hasText: 'A body of' });
    await rest(finger, thicker, async () => {
      await expect(thick).not.toHaveText(drawn!);
      await expect(day).toContainText('+6 days');
    });
    await expect(thick).toHaveText(drawn!);
    await expect(day).toHaveText(planned!);
    // A tap keeps it there, and the button at the foot builds it.
    await thicker.tap();
    await expect(thicker).toHaveAttribute('aria-checked', 'true');
    await expect(day).toContainText('+6 days');
    await button(page, 'Build it this way').tap();
    await expect(garage(page)).toBeVisible();
  });

  await test.step('the lab measures, names bugs, and asks when it is ready', async () => {
    await toTheNextStop(page);
    await expect(title(page, 'Is it what was drawn?')).toBeVisible();
    await pastTheFilm(page);
    const lines = page.getByRole('list', { name: 'Measured in the lab' }).getByRole('listitem');
    await expect(lines).toHaveCount(5);
    await lines.filter({ hasText: 'Weight' }).getByRole('button').tap();
    await expect(lines.filter({ hasText: 'Weight' })).toContainText('drawn as');

    await button(page, 'And what is wrong with it?').tap();
    await expect(title(page, /bugs? ha(s|ve) a name/)).toBeVisible();
    const tag = page.locator('.bug-tag').nth(1);
    await tag.tap();
    await expect(tag).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.bug-card h3')).toHaveText((await tag.textContent())!);

    await button(page, 'Is that all?').tap();
    await expect(title(page, 'Find out for yourself')).toBeVisible();
    await button(page, 'Back a page').tap();
    await expect(title(page, /a name/)).toBeVisible();
    await button(page, 'Is that all?').tap();
    // Its button stands where the last one stood, and a quick second tap there is let by.
    const bugs = figure(page, 'bugs');
    await step(button(page, 'When is it ready?'), bugs);
    const planned = await bugs.textContent();
    await rest(finger, answers(page).filter({ hasText: 'Another round' }), async () => {
      await expect(bugs).not.toHaveText(planned!);
      await expect(launchDay(page)).toContainText('+8 days');
    });
    // A figure says where it comes from, and gives the question back.
    await figure(page, 'score').tap();
    await expect(
      page.getByRole('heading', { name: 'What makes it wide, in points' }),
    ).toBeVisible();
    await button(page, 'Close').tap();
    await answers(page).filter({ hasText: 'On plan' }).tap();
    await button(page, 'Mend what has a name, and on').tap();
    await expect(garage(page)).toBeVisible();
  });

  await test.step('the first ones off the line are good, or there are answers', async () => {
    await toTheNextStop(page);
    await expect(page.getByRole('region', { name: 'Paid today' })).toContainText('$120,000');
    await pastTheFilm(page);
    if (await title(page, 'Something is off').isVisible()) {
      await answers(page).filter({ hasText: 'Set the line up again' }).tap();
      await expect(launchDay(page)).toContainText('+6 days');
      await button(page, 'Set it up again').tap();
    } else await button(page, 'On to the price').tap();
    await expect(garage(page)).toBeVisible();
  });
});
