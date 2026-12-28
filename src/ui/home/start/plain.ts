import { catalog, priceIn } from '../../../design/catalog';
import type { Amount } from '../../../design/catalog/types';
import type { Priced } from '../../../design/catalog/prices';
import { isOut, type Shelves } from '../../../design/days';
import { template } from '../../../design/templates';
import type { Hex, PhoneDesign } from '../../../design/types';
import { mend } from '../../design/mend';

const ZINC: Hex = '#888d94';
const PALE: Hex = '#c9ccd0';

/** What costs least of everything that was on sale. */
function least<T extends Priced>(list: readonly T[], shelves: Shelves): T {
  const { year } = shelves;
  const out = list.filter((o) => isOut(o, shelves));
  return out.reduce((a, b) => (priceIn(b, year) < priceIn(a, year) ? b : a), out[0] ?? list[0]!);
}
const step = (list: readonly Amount[], shelves: Shelves) => least(list, shelves).value;

const kept = new WeakMap<PhoneDesign, PhoneDesign>();

/**
 * A phone with nothing decided: a grey body of the usual size, with the cheapest of
 * every part that can be bought by then. Worked out once, so copy it before keeping it as
 * a phone.
 */
export function plainPhone({ year, day }: Shelves): PhoneDesign {
  // The entry phone stays the same until something new comes, and so does this one.
  const entry = template(year, 'entry', day);
  const known = kept.get(entry);
  if (known) return known;
  const plain = strip(entry);
  const phone = mend(plain) ?? plain;
  kept.set(entry, phone);
  return phone;
}

function strip(d: PhoneDesign): PhoneDesign {
  const lens = least(
    catalog.lenses.filter((l) => l.type === 'wide'),
    d,
  );
  return {
    ...d,
    id: d.id.replace('template-entry', 'plain'),
    name: 'Blank',
    tagline: '',
    aim: 'everyday',
    backdrop: '#c5ccd3',
    body: { ...d.body, profile: 'flat', backCurve: 0 },
    frame: { material: 'polycarbonate', finish: 'matte', colour: ZINC },
    back: {
      ...d.back,
      material: 'polycarbonate',
      finish: 'matte',
      colour: ZINC,
      pattern: 'solid',
    },
    display: {
      ...d.display,
      panel: least(catalog.panels, d).id,
      resolution: least(catalog.resolutions, d).id,
      glass: least(catalog.glasses, d).id,
      refresh: step(catalog.refresh, d),
      cutout: 'none',
      curve: 0,
      wallpaper: 'plain',
      wallpaperColour: ZINC,
    },
    front: { ...d.front, colour: ZINC, selfie: least(catalog.selfies, d).id },
    camera: {
      ...d.camera,
      lenses: [lens.id],
      arrangement: 'single',
      housing: 'none',
      bump: 0,
      scale: 1,
      colour: ZINC,
      ring: PALE,
      flash: 'none',
    },
    details: {
      ...d.details,
      headphone: false,
      sideKey: 'none',
      keyColour: PALE,
      antennaLines: false,
      stylus: false,
    },
    inside: {
      ...d.inside,
      chip: least(catalog.chips, d).id,
      modem: least(catalog.modems, d).id,
      cooling: least(catalog.coolings, d).id,
      ram: step(catalog.ram, d),
      storage: step(catalog.storage, d),
      charge: step(catalog.charge, d),
      wireless: 0,
      unlock: 'pin',
      speakers: 'mono',
      haptics: 'none',
      water: 'none',
      nfc: false,
      infrared: false,
    },
    brand: { ...d.brand, place: 'none', wordmark: false, smallPrint: '' },
    box: { ...d.box, colour: PALE, accent: ZINC, inside: PALE, art: 'blank', pattern: 'none' },
  };
}
