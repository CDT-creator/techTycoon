import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

/** Without what Vitest says of itself, or Vite would build for a test. */
const { NODE_ENV: _mode, VITEST: _here, ...env } = process.env;
const node = (...args: string[]) =>
  execFileSync(process.execPath, args, { env, encoding: 'utf8', stdio: 'pipe' });
const VITE = 'node_modules/vite/bin/vite.js';

/** Builds the game into a folder nobody looks at, and says whether the check lets it pass. */
function passes(folder: string, ...mode: string[]): boolean {
  const out = `node_modules/.dev-check/${folder}`;
  node(VITE, 'build', ...mode, '--outDir', out, '--emptyOutDir', '--logLevel', 'error');
  try {
    node('src/ui/dev/check-shop.mjs', out);
    return true;
  } catch {
    return false;
  }
}

describe('a build', () => {
  it('for the shops has no trace of dev mode', () => expect(passes('shop')).toBe(true), 60_000);
  it(
    'of the app for the shops has none either',
    () => expect(passes('app', '--mode', 'app')).toBe(true),
    60_000,
  );
  it(
    'for the maker has it, so the check does see it',
    () => expect(passes('single', '--mode', 'single')).toBe(false),
    60_000,
  );
});
