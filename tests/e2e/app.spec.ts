import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { savedAt } from './company';
import { button, expect, firstPlace, openDoors, step, test } from './play';

/**
 * The game as the Android app for the shops packs it, in a browser that plays the phone: it has a bridge that writes down
 * what it is asked for, and a back button. What the phone then does is up to `DevicePlugin.java`.
 */
test.use({ viewport: { width: 947, height: 332 } });
// One after another, because the app is built once for both.
test.describe.configure({ mode: 'serial' });

const BUILT = 'node_modules/.app-check';
const HOME = 'http://app.test/';
const TYPES: Record<string, string> = { html: 'text/html', js: 'text/javascript', css: 'text/css' };

test.beforeAll(() => {
  const args = [
    'build',
    '--mode',
    'app',
    '--outDir',
    BUILT,
    '--emptyOutDir',
    '--logLevel',
    'error',
  ];
  execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', ...args], { stdio: 'pipe' });
});

interface Phone {
  asked: [method: string, what: Record<string, unknown>][];
  back(): void;
}
declare global {
  interface Window {
    phone: Phone;
  }
}

/** Opens the app on a phone that remembers what the game wants of it. */
async function openApp(page: Page, kept: [string, string][] = []) {
  await page.route(`${HOME}**`, (route) => {
    const path = new URL(route.request().url()).pathname.slice(1) || 'index.html';
    const file = join(BUILT, path);
    if (!existsSync(file)) return route.fulfill({ status: 404 });
    const type = TYPES[path.split('.').at(-1)!];
    return route.fulfill({ body: readFileSync(file), ...(type && { contentType: type }) });
  });
  await page.addInitScript((records) => {
    for (const [key, text] of records) localStorage.setItem(key, text);
    const asked: Phone['asked'] = [];
    let heard: (() => void) | null = null;
    const methods = ['hold', 'feel', 'ready', 'leave'].map((name) => ({ name, rtype: 'promise' }));
    window.phone = { asked, back: () => heard?.() };
    Object.assign(window, {
      androidBridge: {},
      Capacitor: {
        PluginHeaders: [
          {
            name: 'Device',
            methods: [...methods, { name: 'addListener' }, { name: 'removeListener' }],
          },
        ],
        nativePromise(_plugin: string, method: string, what: Record<string, unknown>) {
          asked.push([method, what]);
          return Promise.resolve({});
        },
        nativeCallback(_plugin: string, _method: string, _what: unknown, told: () => void) {
          heard = told;
          return Promise.resolve('1');
        },
      },
    });
  }, kept);
  await page.goto(HOME);
}
const asked = (page: Page, method: string) =>
  page.evaluate((m) => window.phone.asked.filter(([name]) => name === m).map(([, w]) => w), method);

test('the app opens, says so, and Back closes one thing after another', async ({ page }) => {
  await openApp(page);
  await expect.poll(() => asked(page, 'ready')).toHaveLength(1);
  await openDoors(page);
  await step(firstPlace(page), page.getByRole('heading', { name: 'A new phone' }));
  await page.evaluate(() => window.phone.back());
  await expect(page.getByRole('heading', { name: 'A new phone' })).toBeHidden();
  expect(await asked(page, 'leave')).toHaveLength(0);
  await page.evaluate(() => window.phone.back());
  await expect.poll(() => asked(page, 'leave')).toHaveLength(1);
  await expect(firstPlace(page)).toBeVisible();
  // Something chosen is felt, and not only heard.
  expect(await asked(page, 'feel')).not.toHaveLength(0);
});

test('the app turns its picture for the phone in the hand, and lets it go for a game', async ({
  page,
}) => {
  await openApp(page, savedAt('lab', { seed: 5 }));
  await page.locator('.garage-main').tap();
  const way = button(page, /try it yourself/i);
  await expect(async () => {
    if (!(await way.isVisible()))
      await page.locator('.stop-foot button').last().tap({ timeout: 1000 });
    await expect(way).toBeVisible({ timeout: 1000 });
  }).toPass();
  await step(way, button(page, 'Pick it up'));
  const last = async () => (await asked(page, 'hold')).at(-1);
  await step(button(page, 'Pick it up'), page.getByRole('img', { name: /^The screen of/ }));
  await expect.poll(last).toEqual({ way: 'upright' });
  await expect(page.getByText(/^Turn your phone/)).toBeHidden();
  await button(page, 'Back to the bench').tap();
  await expect.poll(last).toEqual({ way: 'sideways' });
  await button(page, /^Play a game/).tap();
  await step(button(page, 'Play Buttonhole'), page.getByRole('img', { name: /^The screen of/ }));
  await expect.poll(last).toEqual({ way: 'free' });
  // It went there at once, and did not stand upright for a moment.
  expect((await asked(page, 'hold')).slice(-2)).toEqual([{ way: 'sideways' }, { way: 'free' }]);
});
