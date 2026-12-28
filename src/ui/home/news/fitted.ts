import { catalog } from '../../../design/catalog';
import type { Panel } from '../../../design/catalog/types';
import { isOut } from '../../../design/days';
import type { PhoneDesign } from '../../../design/types';
import type { Focus } from '../../../three/phone/model';
import { mend } from '../../design/mend';
import { onShow } from '../years';

type Change = (d: PhoneDesign) => PhoneDesign;
/** The parts of a design that are objects of their own. */
type Part = 'inside' | 'display' | 'front' | 'camera' | 'details' | 'back' | 'brand' | 'box';

const put =
  (part: Part, field: string, number = false) =>
  (id: string): Change =>
  (d) => ({ ...d, [part]: { ...d[part], [field]: number ? Number(id) : id } });

/** How anything new goes into a phone, by its shelf in the catalogue, and where to look for it. */
const FITS: Record<string, [look: Focus, change: (id: string) => Change]> = {
  chips: ['chip', put('inside', 'chip')],
  ram: ['memory', put('inside', 'ram', true)],
  storage: ['memory', put('inside', 'storage', true)],
  modems: ['radio', put('inside', 'modem')],
  coolings: ['cooling', put('inside', 'cooling')],
  charge: ['bottom', put('inside', 'charge', true)],
  wireless: ['back', put('inside', 'wireless', true)],
  unlock: ['reader', put('inside', 'unlock')],
  speakers: ['bottom', put('inside', 'speakers')],
  haptics: ['whole', put('inside', 'haptics')],
  water: ['whole', put('inside', 'water')],
  panels: ['screen', put('display', 'panel')],
  resolutions: ['front', put('display', 'resolution')],
  refresh: ['front', put('display', 'refresh', true)],
  glasses: ['front', put('display', 'glass')],
  wallpaper: ['screen', put('display', 'wallpaper')],
  selfies: ['top', put('front', 'selfie')],
  flash: ['camera', put('camera', 'flash')],
  pattern: ['back', put('back', 'pattern')],
  grille: ['bottom', put('details', 'grille')],
  logoFinish: ['logo', put('brand', 'finish')],
  boxStyle: ['whole', put('box', 'style')],
};

export interface Fitted {
  design: PhoneDesign;
  /** The same phone without it. It already has the screen that the new thing needs, which is no news. */
  before: PhoneDesign;
  look: Focus;
}

/**
 * A phone with something new in it, mended where the new thing does not go with the old ones. Null for what is
 * no part of a phone, such as a rival, and for what cannot be built into this one.
 */
export function fitted(design: PhoneDesign, key: string): Fitted | null {
  const [shelf = '', id = ''] = key.split('/');
  const base = prepared(design, shelf, id);
  const shown = onShow(key);
  if (shown) {
    const { part } = shown;
    const look = part === 'material' ? 'back' : part;
    return withIt(shown.use(base), base, look);
  }
  const fits = FITS[shelf];
  return fits ? withIt(fits[1](id)(base), base, fits[0]) : null;
}

const withIt = (design: PhoneDesign, before: PhoneDesign, look: Focus): Fitted | null => {
  const mended = mend(design);
  return mended && { design: mended, before, look };
};

/** What some new things ask of the screen they come with, which is no news then. */
const NEEDS: Record<string, (panel: Panel, id: string) => boolean> = {
  refresh: ({ maxRefresh }, id) => maxRefresh >= Number(id),
  profile: ({ flexible }, id) => flexible || id !== 'waterfall',
};
/** The phone with a screen that goes with something new, if its own does not and there is one. */
function prepared(design: PhoneDesign, shelf: string, id: string): PhoneDesign {
  const goes = NEEDS[shelf];
  const out = catalog.panels.filter((p) => isOut(p, design));
  const own = out.find((p) => p.id === design.display.panel);
  if (!goes || (own && goes(own, id))) return design;
  const panel = out.findLast((p) => goes(p, id));
  return panel ? put('display', 'panel')(panel.id)(design) : design;
}
