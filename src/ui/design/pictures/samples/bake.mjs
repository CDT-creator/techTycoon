/**
 * Photographs every frame and back material for the materials bench, with the game's own
 * lights and surfaces, and puts the pictures in this folder. Run it after a material has
 * been added or changed, with the game running:
 *
 *   npx vite --port 5173
 *   node src/ui/design/pictures/samples/bake.mjs http://localhost:5173
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const site = process.argv[2] ?? 'http://localhost:5173';
const here = dirname(fileURLToPath(import.meta.url));
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage();
// An empty page of the same site, so the modules load without the game around them.
await page.route('**/bake.html', (r) => r.fulfill({ contentType: 'text/html', body: '<p>' }));
await page.goto(`${site}/bake.html`);

const pictures = await page.evaluate(async () => {
  const [{ catalog }, { showColour }, { samplePhoto }] = await Promise.all([
    import('/src/design/catalog/index.ts'),
    import('/src/ui/design/paint.ts'),
    import('/src/ui/design/pictures/samples.ts'),
  ]);
  const all = [
    ...catalog.backs.map((m) => ['back', m]),
    ...catalog.frames.map((m) => ['frame', m]),
  ];
  return Promise.all(
    all.map(async ([part, m]) => ({
      name: `${part}-${m.id}`,
      url: await samplePhoto(part, m.id, m.finishes[0], showColour(m)),
    })),
  );
});
for (const { name, url } of pictures)
  writeFileSync(join(here, `${name}.webp`), Buffer.from(url.split(',')[1], 'base64'));
await browser.close();
console.log(`${pictures.length} pictures`);
