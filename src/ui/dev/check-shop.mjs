/**
 * Looks for dev mode in a finished build, and fails when it finds any of it.
 *
 *   node src/ui/dev/check-shop.mjs            the build for the shops, in dist/
 *   node src/ui/dev/check-shop.mjs <folder>   a build somewhere else
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const marker = /MARKER = '([^']+)'/.exec(
  readFileSync(new URL('./marker.ts', import.meta.url), 'utf8'),
)?.[1];
if (!marker)
  throw new Error('There is no marker in src/ui/dev/marker.ts, so nothing can be looked for.');

/** The marker, what the styles are called, and a few of the words. */
const SIGNS = [marker, 'dev-panel', 'dev-key', 'Dev mode', 'Try it on a copy', '(Dev)'];
const folder = process.argv[2] ?? 'dist';
const files = readdirSync(folder, { recursive: true }).filter((f) =>
  /\.(js|css|html|map)$/.test(f),
);
if (!files.some((f) => f.endsWith('.html'))) throw new Error(`There is no build in ${folder}.`);

const found = files.flatMap((file) => {
  const text = readFileSync(join(folder, file), 'utf8');
  return SIGNS.filter((sign) => text.includes(sign)).map((sign) => `  “${sign}” in ${file}`);
});
if (found.length) {
  console.error(`Dev mode is in this build, so it must not go to the shops:\n${found.join('\n')}`);
  process.exitCode = 1;
} else console.log(`No dev mode in ${folder}: ${files.length} files looked through.`);
