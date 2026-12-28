import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { catalog, pick } from '../../design/catalog';
import { newPhone } from '../../design/defaults';
import { figures } from '../../design/engineering';
import { contrastIn, FULL_SUN } from '../../design/engineering/glare';
import { TOO_NEW } from '../../design/engineering/problems/rules';
import type { PhoneDesign } from '../../design/types';
import { patch } from './panel';
import { PLACES, rangeIn } from './pictures/daylight';
import { detailOf, framing, levelOf, newStop, saidIn, SHORT, verdict } from './pictures/parts';
import { damageOf } from './pictures/wear';

const phone = newPhone();
const titles = (d: PhoneDesign) =>
  figures(d)
    .problems.filter((p) => p.level === 'stop')
    .map((p) => p.title);

describe('sample photographs', () => {
  it('are framed by the zoom of the lens', () => {
    expect(framing(1)).toMatchObject({ width: 100, x: 0 });
    expect(framing(0.5)).toMatchObject({ width: 200, x: 0 });
    expect(framing(10).width).toBe(10);
    // The keeper on the lighthouse is what a long lens finds.
    expect(Math.abs(framing(10).x - 14.5)).toBeLessThan(1);
  });
  it('hold more detail through better glass and with more pixels', () => {
    expect(detailOf(20, 12)).toBeLessThan(detailOf(60, 12));
    expect(detailOf(20, 5)).toBeLessThan(detailOf(20, 12));
    expect(detailOf(100, 200)).toBe(350);
  });
  it('tell the lenses of every decade apart', () => {
    const of = (id: string) => levelOf(pick(catalog.lenses, id).quality);
    const row = ['wide03', 'wide2', 'wide5', 'wide8', 'wide16', 'wide12', 'wide50'].map(of);
    row.slice(1).forEach((level, i) => expect(level - row[i]!).toBeGreaterThan(0.04));
  });
});

describe('a screen in the light', () => {
  const [cinema, , beach] = PLACES as [(typeof PLACES)[0], (typeof PLACES)[0], (typeof PLACES)[0]];
  const { wallpaper, wallpaperColour } = phone.display;
  const seen = (panel: string, nits: number, glass = 'tempered3') => ({
    wallpaper,
    wallpaperColour,
    glass,
    nits,
    panel: pick(catalog.panels, panel),
  });
  it('is harder to read in the sun, and easier through better glass', () => {
    const lit = (glass: string) => ({ nits: 1600, glass, panel: 'oled' });
    const plain = contrastIn(FULL_SUN, lit('tempered3'));
    expect(contrastIn(400, lit('tempered3'))).toBeGreaterThan(plain);
    expect(contrastIn(FULL_SUN, lit('clearCoat'))).toBeGreaterThan(plain);
  });
  it('is said to be as good outdoors by its score as by the beach', () => {
    for (const panel of catalog.panels) {
      const full = { panel: panel.id, brightness: panel.maxBrightness };
      const d = { ...patch('display', full)(phone), year: panel.year };
      const says = saidIn(beach, seen(panel.id, panel.maxBrightness, d.display.glass));
      const sum = figures(d)
        .scores.screen.reasons.map((r) => r.text)
        .join(' ');
      const words = {
        'Lost in glare': 'lost in full sun',
        'Hard to read': 'just be made out in full sun',
        Readable: 'can be read in full sun',
        'Easy to read': 'easy to read in full sun',
      }[says]!;
      expect(sum, panel.name).toContain(words);
    }
  });
  it('stands out more on a beach the brighter it is', () => {
    const span = (nits: number) => {
      const { black, white } = rangeIn(beach, seen('oled', nits));
      return white - black;
    };
    expect(span(300)).toBeLessThan(span(1000));
    expect(span(1000)).toBeLessThan(span(4000));
    expect(saidIn(beach, seen('oled', 300))).toBe('Lost in glare');
    expect(saidIn(beach, seen('oledClear', 6000, 'clearCoat'))).toBe('Easy to read');
  });
  it('is only truly black in the dark when every dot is its own light', () => {
    expect(saidIn(cinema, seen('oled', 800))).toBe('Black is black');
    expect(saidIn(cinema, seen('lcdBasic', 300))).toBe('It glows');
    expect(rangeIn(cinema, seen('lcdBasic', 300)).black).toBeGreaterThan(
      rangeIn(cinema, seen('oled', 300)).black,
    );
  });
});

describe('a year in a pocket', () => {
  it('breaks brittle glass most and leaves the toughest whole', () => {
    const of = (id: string) => damageOf(pick(catalog.glasses, id));
    expect(of('plainGlass')).toBeGreaterThan(of('tempered3'));
    expect(of('tempered3')).toBeGreaterThan(of('ceramicGlass'));
    expect(of('shatterproof')).toBe(0);
  });
});

describe('what stands in the way', () => {
  it('uses titles that engineering still gives', () => {
    const folder = 'src/design/engineering/problems/';
    const source = readdirSync(folder)
      .map((name) => readFileSync(folder + name, 'utf8'))
      .join('');
    for (const title of Object.keys(SHORT)) expect(source).toContain(`'${title}'`);
  });
  it('rules out a choice whose only remedy is another choice', () => {
    const stiff = patch('display', { panel: 'lcdFast' })(phone);
    const hide = patch('display', { cutout: 'under' });
    expect(verdict(stiff, hide, (d) => d.display.cutout)).toEqual({
      blocked: 'Needs a flexible OLED',
    });
    expect(verdict(phone, hide, (d) => d.display.cutout)).toEqual({});
  });
  it('only warns when something else can give way', () => {
    // A mini plug carries 5 W and no more, so nothing but its height is in question.
    const slow = patch('inside', { charge: 5 })(phone);
    const tall = verdict(slow, patch('details', { port: 'mini' }), (d) => d.details.port);
    const thin = patch('body', { thickness: 6 })(slow);
    const mini = verdict(thin, patch('details', { port: 'mini' }), (d) => d.details.port);
    expect(tall).toEqual({});
    expect(mini.blocked).toBeUndefined();
    expect(mini.tag).toBeDefined();
  });
  it('leaves out what the menus do not offer in the first place', () => {
    expect(titles({ ...phone, year: 2010 })).toContain(TOO_NEW);
    expect(newStop(phone, (d) => ({ ...d, year: 2010 }))?.title).not.toBe(TOO_NEW);
  });
});
