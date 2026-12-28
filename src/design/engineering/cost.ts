import { catalog, type ChoiceGroup, priceIn, shortageOf } from '../catalog';
import type { Amount } from '../catalog/types';
import type { PhoneDesign } from '../types';
import { along, type Curve, round, total } from './maths';
import type { Facts } from './measure';
import { amount, choice, find } from './parts';
import type { Figures } from './types';
import { energy } from './typical';

/** What Selwick asks for each phone. The first year of support is in it. */
const LICENCE = 8;
/** It asks half for a phone with little memory, because such a phone gets the small version. */
const SMALL_LICENCE = 4;
/** Seals are glued, pressed and then tested in a tank, one phone at a time. */
const SEALING = { none: 0, splash: 0.5, ip67: 1.6, ip68: 2.2 };
/** What a screen saves that is pressed: the chip that feels a finger through glass. */
const TOUCH_CHIP: Curve = [
  [2007, 2.6],
  [2011, 1],
  [2016, 0.4],
];
/** Every further year of support that is promised on the box. */
const SUPPORT_YEAR = 1;

/** A lorry costs $1,600 for each pallet of 1.44 cubic metres, so a smaller box is cheaper to send. */
const FREIGHT = 1600 / 1.44e6;
/** Chargers and gifts lie under the phone and make the box deeper. In mm. */
const UNDERNEATH = { flat: 10, tall: 28 };

function freightOf({ body, camera, box }: PhoneDesign): number {
  const gap = 13 + box.room * 30;
  const tall = box.contents.some((id) => /^(charger|ear|stand|tote)/.test(id));
  const under = box.style === 'slim' ? 0 : tall ? UNDERNEATH.tall : UNDERNEATH.flat;
  const depth = body.thickness + camera.bump + 6 + under;
  return ((body.width + gap) * (body.height + gap) * depth * FREIGHT) / 1000;
}

/** What it costs to make one phone. Every price is the price in the year of the design. */
export function costOf(f: Facts): Figures['cost'] {
  const { d, year, usual, screen } = f;
  const { inside, details, display, box } = d;
  const pay = (group: ChoiceGroup, id: string) => priceIn(choice(group, id), year);
  const step = (list: Amount[], value: number) => priceIn(amount(list, value), year);
  /** Dollars for each watt-hour. */
  const cell = along(year, [2007, 1.356], [2010, 0.95], [2014, 0.55], [2020, 0.33], [2026, 0.27]);
  // Wide borders and flat glass are easy. Every tenth of a millimetre below 2 costs more.
  const borders = Math.max(0, 2 - Math.min(display.bezelSide, display.bezelBottom)) * 5;
  // So is a screen as bright as most. A stronger light needs better parts behind it.
  const light = Math.max(0, display.brightness / usual.brightness - 1) * 3;
  const logo = d.brand.place === 'none' ? 0 : pay('logoFinish', d.brand.finish);

  const lines: [label: string, amount: number][] = [
    ['Processor', priceIn(f.chip, year)],
    [
      'Screen',
      priceIn(f.panel, year) * (0.55 + 0.45 * Math.min(2, screen.diagonal / usual.diagonal)) +
        priceIn(f.resolution, year) +
        priceIn(f.glass, year) +
        step(catalog.refresh, display.refresh) +
        pay('cutout', display.cutout) +
        borders +
        light +
        display.curve * 6 -
        (f.glass.id === 'pressFilm' ? along(year, ...TOUCH_CHIP) : 0),
    ],
    ['Memory', step(catalog.ram, inside.ram)],
    ['Storage', step(catalog.storage, inside.storage)],
    [
      'Camera',
      total(f.lenses.map((l) => priceIn(l, year))) +
        priceIn(f.selfie, year) +
        pay('arrangement', d.camera.arrangement) +
        pay('housing', d.camera.housing) +
        pay('flash', d.camera.flash),
    ],
    [
      'Battery',
      energy(f.battery) * cell +
        step(catalog.charge, inside.charge) +
        step(catalog.wireless, inside.wireless) +
        pay('port', details.port),
    ],
    [
      'Body, buttons and antenna',
      priceIn(f.frame, year) +
        priceIn(f.back, year) +
        priceIn(f.modem, year) +
        pay('profile', d.body.profile) +
        pay('finish', d.frame.finish) +
        pay('finish', d.back.finish) +
        pay('pattern', d.back.pattern) +
        pay('frontButton', d.front.button) +
        pay('sideKey', details.sideKey) +
        pay('grille', details.grille) +
        d.body.backCurve * 2 +
        (details.simTray ? 0.35 : 0) +
        (details.cardSlot ? 0.9 : 0) +
        (details.openBack ? 0.6 : 0),
    ],
    [
      'Speaker',
      pay('speakers', inside.speakers) +
        pay('haptics', inside.haptics) +
        (details.headphone ? 0.8 : 0),
    ],
    [
      'Unlocking and other extras',
      pay('unlock', inside.unlock) +
        (inside.nfc ? 0.9 : 0) +
        (inside.infrared ? 0.4 : 0) +
        (inside.fmRadio ? 0.5 : 0) +
        (details.stylus ? 5.5 : 0),
    ],
    [
      inside.water === 'none' ? 'Cooling' : 'Cooling and water seals',
      priceIn(f.cooling, year) + pay('water', inside.water),
    ],
    ['Selwick system licence', inside.ram <= usual.ram / 2 ? SMALL_LICENCE : LICENCE],
    ['Longer support', (f.support - 1) * SUPPORT_YEAR],
    [
      'Box, charger and manual',
      priceIn(find.stock(box.stock), year) +
        pay('boxStyle', box.style) +
        pay('boxArt', box.art) +
        pay('boxPattern', box.pattern) +
        pay('boxPrint', box.print) +
        pay('tray', box.tray) +
        pay('seal', box.seal) +
        (box.ribbon ? 0.15 : 0) +
        total(box.contents.map((id) => priceIn(find.boxItem(id), year))) +
        freightOf(d),
    ],
    [
      'Assembly and factory test',
      along(year, [2007, 10.2], [2026, 9.4]) +
        f.lenses.length * 0.75 +
        SEALING[inside.water] +
        logo,
    ],
  ];
  const notes: Record<string, string | undefined> = {
    Memory: shortageOf('memory', year)?.why,
    Storage: shortageOf('storage', year)?.why,
  };
  const rounded = lines
    .map(([label, n]) => {
      const note = notes[label];
      return { label, amount: round(n, 2), ...(note ? { note } : {}) };
    })
    .filter((l) => l.amount > 0);
  return { total: round(total(rounded.map((l) => l.amount)), 2), lines: rounded };
}
