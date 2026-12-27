/**
 * Photographs every frame and back material in grey, with the game's own lights and
 * surfaces, and puts the pictures in this folder. The menus lay them over any colour. Run
 * it after a material has been added or changed, with the game running:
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
  const [{ catalog }, { samplePhoto }] = await Promise.all([
    import('/src/design/catalog/index.ts'),
    import('/src/ui/design/pictures/samples.ts'),
  ]);
  const all = [
    ...catalog.backs.map((m) => ['back', m]),
    ...catalog.frames.map((m) => ['frame', m]),
  ];
  // The game packs its photographs tightly. That would show once the shading is deepened.
  const pack = HTMLCanvasElement.prototype.toDataURL;
  HTMLCanvasElement.prototype.toDataURL = function () {
    return pack.call(this, 'image/png');
  };
  return Promise.all(
    all.map(async ([part, m]) => ({
      name: `${part}-${m.id}`,
      url: await levelled(
        await samplePhoto(part, m.id, m.finishes[0], '#808080'),
        // The only one that has colours of its own in the light.
        m.id === 'glassShifting',
      ),
    })),
  );

  /**
   * Sets a picture in the middle of the scale, because middle grey leaves the colour under
   * it as it is. Soft shading is deepened, or gloss and matte would be the same on black.
   */
  async function levelled(url, coloured) {
    const picture = new Image();
    picture.src = url;
    await picture.decode();
    const { width, height } = picture;
    const c = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d');
    c.drawImage(picture, 0, 0);
    const image = c.getImageData(0, 0, width, height);
    const { data } = image;
    const at = [...Array(width * height).keys()].map((i) => i * 4);
    const light = (i) => (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / 255;
    // Not the dark screen inside a frame, nor the empty corner outside it.
    const seen = at.filter((i) => data[i + 3] > 200 && light(i) > 0.12).map(light);
    const middle = seen.sort((a, b) => a - b)[seen.length >> 1] * 2;
    const spread = Math.sqrt(
      seen.reduce((sum, l) => sum + (l / middle - 0.5) ** 2, 0) / seen.length,
    );
    const depth = Math.min(2.6, Math.max(1, 0.12 / spread));
    for (const i of at) {
      const grey = light(i);
      for (const k of [i, i + 1, i + 2]) {
        const level = coloured ? data[k] / 255 : grey;
        data[k] = (0.5 + (level / middle - 0.5) * depth) * 255;
      }
    }
    c.putImageData(image, 0, 0);
    return pack.call(c.canvas, 'image/webp', 0.88);
  }
});
for (const { name, url } of pictures)
  writeFileSync(join(here, `${name}.webp`), Buffer.from(url.split(',')[1], 'base64'));
await browser.close();
console.log(`${pictures.length} pictures`);
