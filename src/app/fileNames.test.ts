import { readdirSync } from 'node:fs';
import { expect, it } from 'vitest';

/** Windows and macOS do not tell "Going.tsx" from "going.ts" when `./Going` is asked for. */
it('has no two modules in a folder whose names differ only in capitals or in ts and tsx', () => {
  const modules = readdirSync('src', { recursive: true, encoding: 'utf8' })
    .filter((f) => /\.tsx?$/.test(f) && !f.includes('.test.'))
    .map((f) => f.toLowerCase().replace(/\.tsx?$/, ''));
  expect(modules.filter((f, i) => modules.indexOf(f) !== i)).toEqual([]);
});
