import { arriving, type When } from '../days';
import { newPhone } from '../defaults';
import type { PhoneDesign } from '../types';

/** Changes to a design: whole values at the top, parts of each group below it. */
type Over = {
  [K in keyof PhoneDesign]?: PhoneDesign[K] extends object
    ? Partial<PhoneDesign[K]>
    : PhoneDesign[K];
};

/** What every phone was like before big screens, so each early design only says what is special. */
export const early: Over = {
  body: { radius: 10, profile: 'round', backCurve: 0.2 },
  display: {
    panel: 'lcdBright',
    resolution: 'hvga',
    refresh: 60,
    brightness: 420,
    glass: 'tempered1',
    cutout: 'none',
    bezelSide: 4.5,
    bezelTop: 15,
    bezelBottom: 17,
  },
  front: { selfie: 'none' },
  camera: { arrangement: 'single', housing: 'none', place: 'centre', bump: 0, flash: 'none' },
  details: { port: 'micro', headphone: true, sideKey: 'none', antennaLines: false },
  inside: {
    cooling: 'none',
    charge: 5,
    wireless: 0,
    unlock: 'pin',
    speakers: 'mono',
    haptics: 'basic',
    water: 'none',
    nfc: false,
  },
  box: { contents: ['cable', 'charger', 'earphones', 'guide'] },
};

/**
 * Builds a design from the usual parts, then one or more layers of changes. With a day it is drawn
 * from the shelves of that day, which for the phone of a rival is the day it came into the shops.
 */
export function phone(id: string, when: When, ...layers: Over[]): PhoneDesign {
  const { year, on: day } = arriving(when);
  const made = Date.parse(`${year}-${day ?? '09-01'}`);
  const base = newPhone({ id, year, ...(day && { day }), createdAt: made, updatedAt: made });
  const design = layers.reduce<PhoneDesign>((d, over) => {
    const groups = Object.entries(over).map(([key, value]) => [
      key,
      typeof value === 'object' ? { ...(d[key as keyof PhoneDesign] as object), ...value } : value,
    ]);
    return { ...d, ...Object.fromEntries(groups) } as PhoneDesign;
  }, base);
  return matched(design, layers);
}

/** Keys and rings take the colour of the frame, and the camera that of the back, unless they say otherwise. */
function matched(d: PhoneDesign, layers: Over[]): PhoneDesign {
  const chosen = <K extends 'camera' | 'details' | 'box'>(group: K, key: keyof PhoneDesign[K]) =>
    layers.some((over) => over[group] && key in over[group]!);
  return {
    ...d,
    camera: {
      ...d.camera,
      colour: chosen('camera', 'colour') ? d.camera.colour : d.back.colour,
      ring: chosen('camera', 'ring') ? d.camera.ring : d.frame.colour,
    },
    details: {
      ...d.details,
      keyColour: chosen('details', 'keyColour') ? d.details.keyColour : d.frame.colour,
    },
    box: { ...d.box, trayColour: chosen('box', 'trayColour') ? d.box.trayColour : d.box.colour },
  };
}
