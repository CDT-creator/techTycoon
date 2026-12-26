import type { BoxDesign, BoxStyle, PhoneDesign } from '../../../design/types';
import { LID_OFF } from '../../../three/box/model';
import type { Shot } from './booth';
import { acrossTray, onLogo, onSeal, overLogo, trayEdge } from './views';

/** How far each construction is opened to show how it works. */
const AJAR: Record<BoxStyle, number> = {
  lid: 0.36,
  sleeve: 0.34,
  drawer: 0.37,
  magnetic: 0.3,
  tube: 0.24,
  slim: 0.36,
};

/** The box with nothing said and nothing in it, for pictures those would only slow down. */
const bare = { message: '', sideText: '', contents: [], room: 0.3 } satisfies Partial<BoxDesign>;
/** The same without its print, for pictures of the inside and the seals. */
const blank = {
  ...bare,
  art: 'blank',
  pattern: 'none',
  print: 'flat',
} satisfies Partial<BoxDesign>;

function shot(
  d: PhoneDesign,
  over: Partial<BoxDesign>,
  open: number,
  view: Shot['view'],
  more: Pick<Shot, 'size' | 'lamp'> = {},
): Shot {
  const box: BoxDesign = { ...d.box, ...over };
  return { key: JSON.stringify([box, open, d.name]), design: { ...d, box }, open, view, ...more };
}
const SQUARE = { size: { w: 360, h: 360 } };

export const styleShot = (d: PhoneDesign, style: BoxStyle): Shot =>
  shot(
    d,
    { ...bare, style, seal: 'none', tray: 'card' },
    AJAR[style],
    (_, m) => {
      const view = m.viewOf('whole');
      return { ...view, distance: view.distance * 1.12 };
    },
    SQUARE,
  );

/** Roomy, so that there is plenty of tray to look at. */
const tray = { ...blank, style: 'lid', stock: 'coated', seal: 'none', room: 1 } as const;

export const trayShot = (d: PhoneDesign, id: BoxDesign['tray']): Shot =>
  shot(d, { ...tray, tray: id, ribbon: false }, LID_OFF, trayEdge, { lamp: acrossTray });
export const ribbonShot = (d: PhoneDesign, ribbon: boolean): Shot =>
  shot(d, { ...tray, ribbon }, LID_OFF, trayEdge, { lamp: acrossTray });

export const sealShot = (d: PhoneDesign, seal: BoxDesign['seal']): Shot =>
  shot(d, { ...bare, seal, tray: 'card' }, 0, (dressed) => onSeal(dressed, seal));

/** Close enough to the logo to see whether it is ink, foil, gloss or a raised shape. */
export const printShot = (d: PhoneDesign, print: BoxDesign['print']): Shot =>
  shot(d, { ...bare, style: 'lid', seal: 'none', art: 'logo', print }, 0, onLogo, {
    lamp: overLogo,
  });

export const lookShot = (d: PhoneDesign, dress: Partial<BoxDesign>): Shot =>
  shot(d, { ...bare, ...dress }, 0, (_, m) => m.viewOf('whole'), SQUARE);
