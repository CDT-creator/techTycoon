import { catalog, priceIn } from '../../../design/catalog';
import type { Amount } from '../../../design/catalog/types';
import { template } from '../../../design/templates';
import type { Hex, PhoneDesign } from '../../../design/types';
import { mend } from '../../design/mend';

const ZINC: Hex = '#888d94';
const PALE: Hex = '#c9ccd0';

interface Dated {
  year: number;
  cost: number;
}
/** What costs least of everything that was on sale. */
function least<T extends Dated>(list: readonly T[], year: number): T {
  const out = list.filter((o) => o.year <= year);
  return out.reduce((a, b) => (priceIn(b, year) < priceIn(a, year) ? b : a), out[0] ?? list[0]!);
}
const step = (list: readonly Amount[], year: number) => least(list, year).value;

const kept = new Map<number, PhoneDesign>();

/**
 * A phone with nothing decided: a grey body of the usual size, with the cheapest of
 * every part that can still be built. Worked out once for each year, so copy it before
 * keeping it as a phone.
 */
export function plainPhone(year: number): PhoneDesign {
  const known = kept.get(year);
  if (known) return known;
  const plain = strip(template(year, 'entry'));
  const phone = mend(plain) ?? plain;
  kept.set(year, phone);
  return phone;
}

function strip(d: PhoneDesign): PhoneDesign {
  const { year } = d;
  const lens = least(
    catalog.lenses.filter((l) => l.type === 'wide'),
    year,
  );
  return {
    ...d,
    id: `plain-${year}`,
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
      panel: least(catalog.panels, year).id,
      resolution: least(catalog.resolutions, year).id,
      glass: least(catalog.glasses, year).id,
      refresh: step(catalog.refresh, year),
      cutout: 'none',
      curve: 0,
      wallpaper: 'plain',
      wallpaperColour: ZINC,
    },
    front: { ...d.front, colour: ZINC, selfie: least(catalog.selfies, year).id },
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
      chip: least(catalog.chips, year).id,
      modem: least(catalog.modems, year).id,
      cooling: least(catalog.coolings, year).id,
      ram: step(catalog.ram, year),
      storage: step(catalog.storage, year),
      charge: step(catalog.charge, year),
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
