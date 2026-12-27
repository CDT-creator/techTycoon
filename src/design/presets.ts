import { newPhone } from './defaults';
import type { Company, PhoneDesign } from './types';

/** Changes to a design: whole values at the top, parts of each group below it. */
type Over = {
  [K in keyof PhoneDesign]?: PhoneDesign[K] extends object
    ? Partial<PhoneDesign[K]>
    : PhoneDesign[K];
};

/** What every phone was like before big screens, so each early design only says what is special. */
const early: Over = {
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

/** Builds a design from the usual parts, then one or more layers of changes. */
function phone(id: string, year: number, ...layers: Over[]): PhoneDesign {
  const made = Date.UTC(year, 8, 1);
  const base = newPhone({ id, year, createdAt: made, updatedAt: made });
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

/** Designs to start from, oldest first. The tagline says what each one is like. */
// prettier-ignore
export const starters: PhoneDesign[] = [
  phone('starter-lantern', 2007, early, {
    name: 'Lantern',
    aim: 'everyday',
    software: { support: 1 },
    tagline: 'One lit button and a brushed metal back.',
    backdrop: '#ffc229',
    body: { width: 61, height: 115, thickness: 11.4, radius: 8, profile: 'flat', backCurve: 0 },
    frame: { material: 'aluminium', finish: 'brushed', colour: '#50565e' },
    back: { material: 'aluminium', finish: 'brushed', colour: '#414449' },
    display: { bezelSide: 4.8, bezelTop: 18, bezelBottom: 20, wallpaper: 'halo', wallpaperColour: '#ffb02e' },
    front: { button: 'round', colour: '#0c0c0e' },
    camera: { lenses: ['wide2'], place: 'centre', ring: '#ffb02e', scale: 0.9 },
    details: { port: 'mini', sideKey: 'mute', grille: 'slots', keyColour: '#ffb02e', antennaLines: true },
    inside: { chip: 'anvil1', ram: 0.125, storage: 8, battery: 1450, modem: '2g' },
    brand: { place: 'lower', finish: 'print', colour: '#ffb02e', size: 1 },
    box: {
      style: 'lid', stock: 'coated', colour: '#17181a', accent: '#ffc229', inside: '#ffc229',
      art: 'device', print: 'flat', room: 0.35, tray: 'card', ribbon: false,
      message: 'Touch it.', contents: ['cable', 'charger', 'earphones', 'cloth', 'guide'],
    },
  }),
  phone('starter-postmark', 2008, early, {
    name: 'Postmark',
    aim: 'business',
    software: { support: 2 },
    tagline: 'Real call keys and a soft, warm back.',
    backdrop: '#f0bfa9',
    body: { width: 57, height: 113, thickness: 13.2, radius: 9, profile: 'bevel' },
    frame: { material: 'magnesium', finish: 'satin', colour: '#50565e' },
    back: { material: 'softTouch', finish: 'matte', colour: '#521620' },
    display: {
      panel: 'lcdDaylight', resolution: 'hvga', brightness: 340, bezelSide: 4.2, bezelTop: 13, bezelBottom: 28,
      wallpaper: 'paper', wallpaperColour: '#c8505a',
    },
    front: { button: 'keys', colour: '#2a0f14' },
    camera: { lenses: ['wide3'], housing: 'circle', bump: 0.8, colour: '#17181a', ring: '#888d94' },
    details: { port: 'micro', grille: 'mesh', sideKey: 'camera', keyColour: '#888d94', antennaLines: true },
    inside: { chip: 'tern20', ram: 0.25, storage: 4, battery: 1700, modem: '3g' },
    brand: { place: 'lower', finish: 'foil', colour: '#dfa791', size: 0.9 },
    box: {
      style: 'sleeve', stock: 'linen', colour: '#521620', accent: '#dfa791', inside: '#f0bfa9',
      art: 'wordmark', print: 'foil', room: 0.3, tray: 'card', trayColour: '#e6e3dc', ribbon: false,
      seal: 'none', message: 'Write soon.', contents: ['cable', 'charger', 'earphones', 'guide', 'letter'],
    },
  }),
  phone('starter-marble', 2009, early, {
    name: 'Marble',
    aim: 'everyday',
    software: { support: 1 },
    tagline: 'Round, white and steered by a trackball.',
    backdrop: '#1fb3b0',
    body: { width: 57, height: 117, thickness: 13, radius: 16, backCurve: 0.5 },
    frame: { material: 'polycarbonate', finish: 'gloss', colour: '#f4f2ee' },
    back: { material: 'plasticGloss', finish: 'gloss', colour: '#f4f2ee' },
    display: {
      bezelSide: 4.2, bezelTop: 14, bezelBottom: 22, wallpaper: 'lagoon', wallpaperColour: '#1fb3b0',
    },
    front: { button: 'trackball', colour: '#f4f2ee' },
    camera: { lenses: ['wide3'], housing: 'circle', bump: 0.6, colour: '#d5dade', ring: '#ff5a2c' },
    details: { port: 'mini', grille: 'dots', keyColour: '#ff5a2c' },
    inside: { chip: 'tern20', ram: 0.25, storage: 4, battery: 1800, modem: '3g' },
    brand: { place: 'centre', finish: 'print', colour: '#ff5a2c', size: 1 },
    box: {
      style: 'lid', stock: 'gloss', colour: '#f4f2ee', accent: '#ff5a2c', inside: '#1fb3b0',
      art: 'logo', pattern: 'dots', print: 'spotGloss', room: 0.25, tray: 'card', ribbon: false,
      message: 'Have a roll around.', contents: ['cable', 'charger', 'earphones', 'guide', 'stickers'],
    },
  }),
  phone('starter-sherbet', 2012, early, {
    name: 'Sherbet',
    aim: 'students',
    software: { support: 1 },
    tagline: 'Bright plastic that bounces.',
    backdrop: '#f78fb0',
    body: { width: 67, height: 130, thickness: 10, radius: 13, backCurve: 0.55 },
    frame: { material: 'polycarbonate', finish: 'satin', colour: '#f7e04a' },
    back: { material: 'polycarbonate', finish: 'satin', colour: '#f7e04a' },
    display: {
      panel: 'ips', resolution: 'hd', brightness: 480, glass: 'tempered2',
      bezelSide: 3.4, bezelTop: 11, bezelBottom: 14, wallpaper: 'bloom', wallpaperColour: '#ff5f9a',
    },
    front: { button: 'touch', selfie: 'selfie2', colour: '#0c0c0e' },
    camera: { lenses: ['wide8'], housing: 'squircle', bump: 0.6, flash: 'single', colour: '#17181a', ring: '#ae1c50' },
    details: { grille: 'dots', sideKey: 'camera', keyColour: '#ae1c50' },
    inside: { chip: 'tern40', ram: 1, storage: 16, battery: 2200, modem: '3gFast' },
    brand: { place: 'centre', finish: 'print', colour: '#ae1c50', size: 0.9 },
    box: {
      style: 'sleeve', stock: 'gloss', colour: '#ae1c50', accent: '#f7e04a', inside: '#f7e04a',
      art: 'device', pattern: 'blocks', room: 0.2, tray: 'card', trayColour: '#f7e04a', ribbon: false,
      message: 'Go outside.', contents: ['cable', 'charger', 'earphones', 'stickers', 'guide'],
    },
  }),
  phone('starter-marginalia', 2013, early, {
    name: 'Marginalia',
    aim: 'business',
    software: { support: 2 },
    tagline: 'A large screen, a pen and a leather back.',
    backdrop: '#d9bd90',
    body: { width: 77, height: 149, thickness: 9, radius: 8, profile: 'chamfer', backCurve: 0.1 },
    frame: { material: 'magnesium', finish: 'satin', colour: '#d6d8db' },
    back: { material: 'leather', finish: 'matte', colour: '#182c52' },
    display: {
      panel: 'oledVivid', resolution: 'fhd', brightness: 350, glass: 'tempered2',
      bezelSide: 3, bezelTop: 11, bezelBottom: 14, wallpaper: 'ink', wallpaperColour: '#3f63b8',
    },
    front: { button: 'pill', selfie: 'selfie2', colour: '#101a30' },
    camera: { lenses: ['wide13'], housing: 'squircle', bump: 0.9, flash: 'single', colour: '#17181a' },
    details: { stylus: true, grille: 'slots', antennaLines: true },
    inside: {
      chip: 'flare3', ram: 3, storage: 32, battery: 3350, cooling: 'graphite', charge: 10, modem: '4g',
      nfc: true,
    },
    brand: { place: 'lower', finish: 'foil', colour: '#e4d2b3', size: 0.9 },
    box: {
      style: 'magnetic', stock: 'linen', colour: '#182c52', accent: '#e4d2b3', inside: '#d9bd90',
      art: 'wordmark', print: 'foil', room: 0.4, tray: 'card', trayColour: '#eee2cd',
      message: 'Write in the margins.', contents: ['cable', 'charger', 'earphones', 'guide', 'letter'],
    },
  }),
  phone('starter-ingot', 2014, early, {
    name: 'Ingot',
    aim: 'everyday',
    software: { support: 2 },
    tagline: 'Aluminium from edge to edge.',
    backdrop: '#15254b',
    body: { width: 70, height: 145, thickness: 9.2, radius: 12, profile: 'chamfer', backCurve: 0.45 },
    frame: { material: 'aluminium', finish: 'polished', colour: '#e4d2b3' },
    back: { material: 'aluminium', finish: 'brushed', colour: '#e4d2b3' },
    display: {
      panel: 'ipsThin', resolution: 'fhd', brightness: 550, glass: 'tempered2',
      bezelSide: 2.8, bezelTop: 13.5, bezelBottom: 13.5, wallpaper: 'peaks', wallpaperColour: '#d59b52',
    },
    front: { selfie: 'selfie5' },
    camera: { lenses: ['wide16'], bump: 0.4, flash: 'dual', ring: '#7b5a3b' },
    details: { grille: 'dots', antennaLines: true },
    inside: {
      chip: 'vela3', ram: 2, storage: 32, battery: 3100, cooling: 'graphite', charge: 15, modem: '4g',
      speakers: 'stereo', nfc: true,
    },
    brand: { place: 'centre', finish: 'engraved', colour: '#7b5a3b', size: 0.9 },
    box: {
      style: 'lid', stock: 'uncoated', colour: '#e4d2b3', accent: '#15254b', inside: '#15254b',
      art: 'device', print: 'foil', room: 0.35, tray: 'card', trayColour: '#e6e3dc',
      message: 'Cut from one piece.', contents: ['cable', 'chargerFast', 'earphones', 'simPin', 'guide'],
    },
  }),
  phone('starter-joinery', 2015, early, {
    name: 'Joinery',
    aim: 'everyday',
    software: { support: 2 },
    tagline: 'A walnut back, and no two the same.',
    backdrop: '#a9bd8e',
    body: { width: 71, height: 143, thickness: 9.4, radius: 11, profile: 'round', backCurve: 0.3 },
    frame: { material: 'aluminium', finish: 'satin', colour: '#2b2c30' },
    back: { material: 'walnut', finish: 'satin', colour: '#614230' },
    display: {
      panel: 'lcdLowPower', resolution: 'fhd', brightness: 500, glass: 'tempered2',
      bezelSide: 2.6, bezelTop: 11, bezelBottom: 11, wallpaper: 'dunes', wallpaperColour: '#7f9a55',
    },
    front: { selfie: 'selfie5' },
    camera: { lenses: ['wide13'], housing: 'circle', bump: 0.8, flash: 'dual', colour: '#2b2c30', ring: '#bf9640' },
    details: { port: 'reversible', grille: 'dots', antennaLines: true, keyColour: '#bf9640' },
    inside: {
      chip: 'tern50', ram: 3, storage: 32, battery: 3250, cooling: 'graphite', charge: 15, modem: '4g',
      nfc: true, unlock: 'rear',
    },
    brand: { place: 'lower', finish: 'engraved', colour: '#33231d', size: 1 },
    box: {
      style: 'drawer', stock: 'kraft', colour: '#f4f2ee', accent: '#33231d', inside: '#a9bd8e',
      art: 'logo', print: 'emboss', room: 0.3, tray: 'pulp', trayColour: '#d9c7a4', seal: 'band',
      message: 'Oil it once a year.', contents: ['cable', 'chargerFast', 'cloth', 'guide', 'letter'],
    },
  }),
  phone('starter-tideline', 2017, early, {
    name: 'Tideline',
    aim: 'creators',
    software: { support: 2 },
    tagline: 'Glass that runs over both sides.',
    backdrop: '#c5ccd3',
    body: { width: 71, height: 150, thickness: 8.4, radius: 11, profile: 'waterfall', backCurve: 0.9 },
    frame: { material: 'aluminiumHard', finish: 'polished', colour: '#647f93' },
    back: {
      material: 'glass', finish: 'gloss', colour: '#12414b', colour2: '#88d3c5', pattern: 'gradient',
      patternStrength: 0.9,
    },
    display: {
      panel: 'oledCurved', resolution: 'qhd', brightness: 600, glass: 'tempered3', curve: 0.8,
      bezelSide: 1.5, bezelTop: 7, bezelBottom: 7, wallpaper: 'lagoon', wallpaperColour: '#2f9c9a',
    },
    front: { selfie: 'selfie8' },
    camera: {
      lenses: ['wide12', 'tele13'], arrangement: 'row', housing: 'pill', bump: 1, flash: 'dual', scale: 0.9,
      colour: '#0c2a31',
    },
    details: { port: 'reversible', grille: 'dots', antennaLines: true },
    inside: {
      chip: 'anvil6', ram: 4, storage: 64, battery: 3400, cooling: 'graphiteStack', charge: 18, wireless: 10,
      modem: '4gPlus', unlock: 'rear', haptics: 'precise', water: 'ip68', nfc: true,
    },
    brand: { place: 'lower', finish: 'mirror', colour: '#d5dade', size: 1 },
    box: {
      style: 'lid', stock: 'softTouch', colour: '#12414b', accent: '#88d3c5', inside: '#88d3c5',
      art: 'device', pattern: 'waves', print: 'spotGloss', room: 0.35, tray: 'card', trayColour: '#0f343c',
      message: 'Mind the edge.', contents: ['cable', 'chargerFast', 'earphones', 'simPin', 'guide'],
    },
  }),
  phone('starter-nightjar', 2019, {
    name: 'Nightjar',
    aim: 'students',
    software: { support: 2 },
    tagline: 'Dark glass with moving colour.',
    backdrop: '#bba8ee',
    body: { width: 74, height: 158, thickness: 8.3, radius: 12, profile: 'round', backCurve: 0.6 },
    frame: { material: 'aluminium', finish: 'gloss', colour: '#522882' },
    back: {
      material: 'glass', finish: 'gloss', colour: '#2d1932', colour2: '#17a5a3', pattern: 'aurora',
      patternStrength: 0.9,
    },
    display: {
      panel: 'oledRigid', resolution: 'fhd', refresh: 60, brightness: 600, glass: 'tempered3',
      cutout: 'teardrop', bezelSide: 2, bezelTop: 2.4, bezelBottom: 4.4, wallpaper: 'orbit',
      wallpaperColour: '#6b4fd4',
    },
    front: { selfie: 'selfie32' },
    camera: {
      lenses: ['wide48', 'ultra8', 'depthTime'], arrangement: 'column', housing: 'pill', bump: 1.2, scale: 0.9,
      flash: 'dual', colour: '#17101c', ring: '#a591de',
    },
    details: { headphone: true, sideKey: 'none', grille: 'dots' },
    inside: {
      chip: 'tern70', ram: 6, storage: 128, battery: 4300, cooling: 'graphite', charge: 25, wireless: 0,
      modem: '4gPlus', unlock: 'rear', speakers: 'mono', haptics: 'basic', water: 'splash',
    },
    brand: { place: 'lower', finish: 'mirror', colour: '#d1c6f1', size: 0.9, wordmark: true },
    box: {
      style: 'sleeve', stock: 'coated', colour: '#2d1932', accent: '#88d3c5', inside: '#6b4fd4',
      art: 'device', pattern: 'contour', print: 'spotGloss', room: 0.25, tray: 'card', trayColour: '#17101c',
      ribbon: false, message: 'Stay up late.', contents: ['cable', 'chargerFast', 'caseClear', 'simPin', 'guide'],
    },
  }),
  phone('starter-tuppence', 2020, {
    name: 'Tuppence',
    aim: 'students',
    software: { support: 1 },
    tagline: 'The least you can pay for a phone that lasts.',
    backdrop: '#97dcbd',
    body: { width: 76, height: 165, thickness: 9.2, radius: 10, profile: 'round', backCurve: 0.3 },
    frame: { material: 'recycledPlastic', finish: 'matte', colour: '#c0714f' },
    back: { material: 'recycledPlastic', finish: 'matte', colour: '#c0714f' },
    display: {
      panel: 'lcdFast', resolution: 'hd', refresh: 90, brightness: 500, glass: 'tempered2', cutout: 'teardrop',
      bezelSide: 2.2, bezelTop: 2.6, bezelBottom: 4.4, wallpaper: 'paper', wallpaperColour: '#d98a5f',
    },
    front: { selfie: 'selfie8' },
    camera: {
      lenses: ['wide13cheap', 'ultra5'], arrangement: 'column', housing: 'squircle', bump: 0.6, flash: 'single',
      colour: '#a35b3e', ring: '#33231d',
    },
    details: { headphone: true, sideKey: 'none', grille: 'slots', antennaLines: false },
    inside: {
      chip: 'rivet5', ram: 4, storage: 64, battery: 5500, cooling: 'none', charge: 18, wireless: 0,
      modem: '4gBasic', unlock: 'rear', speakers: 'mono', haptics: 'basic', water: 'none', nfc: true,
    },
    brand: { place: 'lower', finish: 'print', colour: '#f4f2ee', size: 0.9, wordmark: true },
    box: {
      style: 'lid', stock: 'recycledGrey', colour: '#f4f2ee', accent: '#c0714f', inside: '#97dcbd',
      art: 'wordmark', room: 0.1, tray: 'pulp', trayColour: '#cfc9bb', ribbon: false,
      message: 'Money well spent.', contents: ['cable', 'charger', 'simPin', 'guide'],
    },
  }),
  phone('starter-quarry', 2021, {
    name: 'Quarry',
    aim: 'business',
    software: { support: 3 },
    tagline: 'Rubber armour for wet, cold and careless days.',
    backdrop: '#6b4433',
    body: { width: 78, height: 166, thickness: 13.2, radius: 14, profile: 'chamfer', backCurve: 0 },
    frame: { material: 'rubberised', finish: 'matte', colour: '#fabb17' },
    back: {
      material: 'plasticRibbed', finish: 'matte', colour: '#2b2c30', colour2: '#414449', pattern: 'stripe',
      patternStrength: 0.5,
    },
    display: {
      panel: 'lcdFast', resolution: 'fhd', refresh: 90, brightness: 600, glass: 'tempered3', cutout: 'teardrop',
      bezelSide: 3.6, bezelTop: 5, bezelBottom: 6, wallpaper: 'peaks', wallpaperColour: '#e0780f',
    },
    front: { selfie: 'selfie16' },
    camera: {
      lenses: ['wide48', 'ultra8cheap', 'macro5'], arrangement: 'triangle', housing: 'squircle', place: 'centre',
      bump: 0.6, flash: 'single', colour: '#17181a', ring: '#fabb17',
    },
    details: { headphone: true, sideKey: 'camera', grille: 'mesh', keyColour: '#17181a', antennaLines: false },
    inside: {
      chip: 'tern80', ram: 6, storage: 128, battery: 9000, cooling: 'plate', charge: 33, wireless: 0,
      unlock: 'side', haptics: 'basic', water: 'ip68', infrared: true,
    },
    brand: { place: 'lower', finish: 'engraved', colour: '#fabb17', size: 1.1 },
    box: {
      style: 'drawer', stock: 'kraft', colour: '#f4f2ee', accent: '#17181a', inside: '#fabb17',
      art: 'wordmark', pattern: 'blocks', room: 0.3, tray: 'pulp', trayColour: '#c9b692',
      message: 'Drop it.', contents: ['cable', 'chargerFast', 'strap', 'screenFilm', 'guide'],
    },
  }),
  phone('starter-jukebox', 2021, {
    name: 'Jukebox',
    aim: 'students',
    software: { support: 2 },
    tagline: 'Two colours, a brass frame and a headphone socket.',
    backdrop: '#e5432d',
    body: { width: 72, height: 152, thickness: 8.8, radius: 17, profile: 'round', backCurve: 0.2 },
    frame: { material: 'brass', finish: 'satin', colour: '#d6ae5e' },
    back: {
      material: 'glasslike', finish: 'gloss', colour: '#eee2cd', colour2: '#0d6c71', pattern: 'twotone',
      patternStrength: 1,
    },
    display: {
      panel: 'oled', resolution: 'fhd', refresh: 90, brightness: 900, glass: 'tempered3', cutout: 'punchLeft',
      bezelSide: 2.2, bezelTop: 2.2, bezelBottom: 3, wallpaper: 'ribbon', wallpaperColour: '#e5432d',
    },
    front: { selfie: 'selfie32' },
    camera: {
      lenses: ['wide50', 'ultra8cheap'], arrangement: 'row', housing: 'pill', place: 'centre', bump: 1.4,
      flash: 'dual', colour: '#eee2cd',
    },
    details: { headphone: true, sideKey: 'action', grille: 'slots' },
    inside: {
      chip: 'tern80', ram: 8, storage: 128, battery: 4200, cooling: 'graphite', charge: 33, wireless: 15,
      unlock: 'underScreen', speakers: 'quad', water: 'splash',
    },
    brand: { place: 'lower', finish: 'foil', colour: '#e4d2b3', size: 1.1 },
    box: {
      style: 'drawer', stock: 'uncoated', colour: '#0d6c71', accent: '#eee2cd', inside: '#e5432d',
      art: 'logo', pattern: 'rays', print: 'foil', room: 0.35, tray: 'velvet', trayColour: '#8c1329',
      message: 'Side one.', contents: ['cableBraided', 'stickers', 'simPin', 'guide'],
    },
  }),
  phone('starter-saddler', 2022, {
    name: 'Saddler',
    aim: 'business',
    software: { support: 4 },
    tagline: 'Saddle leather that looks better every year.',
    backdrop: '#0f6a49',
    body: { width: 73, height: 155, thickness: 8.8, radius: 12, profile: 'flat', backCurve: 0 },
    frame: { material: 'steel', finish: 'satin', colour: '#d6ae5e' },
    back: { material: 'leather', finish: 'matte', colour: '#985a32' },
    display: {
      panel: 'oledVariable', resolution: 'fine1220', refresh: 120, brightness: 1500, glass: 'tempered4',
      cutout: 'punchCentre', bezelSide: 1.8, bezelTop: 1.9, bezelBottom: 2.2, wallpaper: 'dunes',
      wallpaperColour: '#c07a45',
    },
    front: { selfie: 'selfie12' },
    camera: {
      lenses: ['wide50', 'ultra50', 'tele10'], arrangement: 'column', housing: 'pill', place: 'left', bump: 1.4,
      scale: 0.9, colour: '#33231d',
    },
    details: { sideKey: 'action', grille: 'dots' },
    inside: {
      chip: 'anvil9', ram: 12, storage: 256, battery: 4800, cooling: 'vapour', charge: 65, wireless: 25,
      unlock: 'underScreen', water: 'splash',
    },
    brand: { place: 'lower', finish: 'foil', colour: '#d6ae5e', size: 1 },
    box: {
      style: 'magnetic', stock: 'cotton', colour: '#33231d', accent: '#d6ae5e', inside: '#0f6a49',
      art: 'logo', print: 'foil', room: 0.45, tray: 'velvet', trayColour: '#0f6a49',
      message: 'Made to be kept.', contents: ['cableBraided', 'chargerFast', 'cloth', 'letter', 'simPin'],
    },
  }),
  phone('starter-joust', 2023, {
    name: 'Joust',
    aim: 'power',
    software: { support: 2 },
    tagline: 'A fan, a fast screen and nothing in the way.',
    backdrop: '#5b3cc4',
    body: { width: 77, height: 170, thickness: 9.3, radius: 7, profile: 'chamfer', backCurve: 0 },
    frame: { material: 'aluminiumHard', finish: 'matte', colour: '#2b2c30' },
    back: {
      material: 'glass', finish: 'gloss', colour: '#17181a', colour2: '#b3d930', pattern: 'circuit',
      patternStrength: 0.45,
    },
    display: {
      panel: 'oledGaming', resolution: 'fhd', refresh: 165, brightness: 1400, glass: 'tempered4', cutout: 'none',
      bezelSide: 2, bezelTop: 5, bezelBottom: 5, wallpaper: 'prism', wallpaperColour: '#b3d930',
    },
    front: { selfie: 'selfie16' },
    camera: {
      lenses: ['wide50', 'ultra8cheap'], arrangement: 'diagonal', housing: 'squircle', bump: 0.8, scale: 0.9,
      colour: '#2b2c30', ring: '#b3d930',
    },
    details: { headphone: true, sideKey: 'action', grille: 'slots', keyColour: '#b3d930' },
    inside: {
      chip: 'flare8', ram: 16, storage: 512, battery: 6500, cooling: 'fan', charge: 65, wireless: 0,
      unlock: 'underScreen', water: 'none',
    },
    brand: { place: 'lower', finish: 'glow', colour: '#b3d930', size: 1.1 },
    box: {
      style: 'lid', stock: 'blackCore', colour: '#17181a', accent: '#b3d930', inside: '#b3d930',
      art: 'device', pattern: 'rays', print: 'spotGloss', room: 0.5, tray: 'foam', trayColour: '#17181a',
      message: 'Your move.', contents: ['cableBraided', 'chargerFast', 'caseClear', 'stickers', 'guide'],
    },
  }),
  phone('starter-gelato', 2023, {
    name: 'Gelato',
    aim: 'students',
    software: { support: 2 },
    tagline: 'Scattered colour under pressed glass.',
    backdrop: '#7cc4f2',
    body: { width: 72, height: 151, thickness: 8.2, radius: 14, profile: 'flat', backCurve: 0 },
    frame: { material: 'recycledAluminium', finish: 'satin', colour: '#ffb47d' },
    back: {
      material: 'glassTextured', finish: 'satin', colour: '#f9d9e1', colour2: '#ae1c50', pattern: 'terrazzo',
      patternStrength: 0.65,
    },
    display: {
      panel: 'oledRigidFast', resolution: 'fhd', brightness: 1200, glass: 'tempered3', bezelSide: 1.9,
      bezelTop: 2.2, bezelBottom: 3.4, wallpaper: 'bloom', wallpaperColour: '#ff8cbb',
    },
    front: { selfie: 'selfie13' },
    camera: {
      lenses: ['wide50mid', 'ultra8cheap'], arrangement: 'diagonal', housing: 'circle', bump: 1.2, scale: 0.9,
      colour: '#f4c8bf',
    },
    details: { sideKey: 'none', grille: 'dots' },
    inside: {
      chip: 'tern90', ram: 8, storage: 128, battery: 4600, cooling: 'graphiteStack', charge: 33, wireless: 0,
      modem: '5gBasic', unlock: 'side', water: 'splash',
    },
    brand: { place: 'lower', finish: 'print', colour: '#ae1c50', size: 1 },
    box: {
      style: 'slim', stock: 'recycledWhite', colour: '#f9d9e1', accent: '#ae1c50', inside: '#ffb47d',
      art: 'pattern', pattern: 'dots', print: 'flat', room: 0.2, tray: 'pulp', trayColour: '#f1efe8',
      message: 'One scoop or two?', contents: ['cable', 'stickers', 'simPin', 'guide'],
    },
  }),
  phone('starter-thimble', 2024, {
    name: 'Thimble',
    aim: 'everyday',
    software: { support: 3 },
    tagline: 'Small enough for one thumb.',
    backdrop: '#ff7a2f',
    body: { width: 59, height: 122, thickness: 9.6, radius: 13, profile: 'round', backCurve: 0.3 },
    frame: { material: 'aluminium', finish: 'satin', colour: '#6893ea' },
    back: { material: 'glassTough', finish: 'matte', colour: '#6893ea' },
    display: {
      panel: 'oled', resolution: 'hd828', refresh: 120, brightness: 1500, glass: 'tempered4', bezelSide: 1.9,
      bezelTop: 2, bezelBottom: 2.2, wallpaper: 'grid', wallpaperColour: '#6893ea',
    },
    front: { selfie: 'selfie12' },
    camera: { lenses: ['wide50mid'], arrangement: 'single', housing: 'none', bump: 0.4, scale: 1.1 },
    details: { sideKey: 'mute' },
    inside: {
      chip: 'lark8', ram: 8, storage: 256, battery: 3450, cooling: 'graphite', charge: 25, wireless: 15,
      modem: '5gPlus', unlock: 'side', water: 'ip68',
    },
    brand: { place: 'centre', finish: 'mirror', colour: '#d2e7f0', size: 0.8 },
    box: {
      style: 'lid', stock: 'softTouch', colour: '#6893ea', accent: '#ffffff', inside: '#ff7a2f',
      art: 'device', print: 'emboss', room: 0.1, tray: 'card', message: 'That is all of it.',
      contents: ['cable', 'guide', 'simPin'],
    },
  }),
  phone('starter-darkroom', 2025, {
    name: 'Darkroom',
    aim: 'creators',
    software: { support: 3 },
    tagline: 'A proper camera that makes calls.',
    backdrop: '#7c1a33',
    body: { width: 75, height: 160, thickness: 8.9, radius: 11, profile: 'flat', backCurve: 0 },
    frame: { material: 'aluminiumHard', finish: 'satin', colour: '#d6d8db' },
    back: {
      material: 'leatherVegan', finish: 'matte', colour: '#17181a'
    },
    display: {
      panel: 'oledTandem', resolution: 'qhd', refresh: 120, brightness: 3000, glass: 'clearCoat',
      bezelSide: 1.4, bezelTop: 1.4, bezelBottom: 1.6, wallpaper: 'ink', wallpaperColour: '#b2283f',
    },
    front: { selfie: 'selfie50' },
    camera: {
      lenses: ['wide50iris', 'ultra48', 'tele50close', 'depthLaser'], arrangement: 'ring', housing: 'circle',
      place: 'centre', bump: 4, scale: 0.9, colour: '#17181a', ring: '#d6d8db',
    },
    details: { sideKey: 'both', grille: 'dots', keyColour: '#cc1224' },
    inside: {
      chip: 'anvil10', ram: 16, storage: 512, battery: 6000, cooling: 'vapourSteel', charge: 65, wireless: 25,
      modem: '5gPlus', unlock: 'underScreen', water: 'ip68',
    },
    brand: { place: 'lower', finish: 'foil', colour: '#d6d8db', size: 0.9 },
    box: {
      style: 'magnetic', stock: 'blackCore', colour: '#17181a', accent: '#cc1224', inside: '#7c1a33',
      art: 'device', print: 'spotGloss', room: 0.5, tray: 'foam', trayColour: '#26262a',
      message: 'Wait for the light.', contents: ['cableBraided', 'chargerFast', 'strap', 'postcards', 'simPin'],
    },
  }),
  phone('starter-wafer', 2026, {
    name: 'Wafer',
    aim: 'everyday',
    software: { support: 3 },
    tagline: 'As thin as the parts allow.',
    backdrop: '#2456dc',
    body: { width: 75, height: 157, thickness: 6.1, radius: 13, profile: 'round', backCurve: 0 },
    frame: { material: 'titanium', finish: 'polished', colour: '#d6d8db' },
    back: { material: 'glassTough', finish: 'matte', colour: '#d2e7f0' },
    display: {
      panel: 'oledClear', resolution: 'fine1220', refresh: 120, brightness: 3000, glass: 'ceramicGlass2',
      bezelSide: 1.2, bezelTop: 1.2, bezelBottom: 1.2, wallpaper: 'ribbon', wallpaperColour: '#8ac6ee',
    },
    front: { selfie: 'selfie12' },
    camera: {
      lenses: ['wide50mid'], arrangement: 'bar', housing: 'bar', place: 'left', bump: 2.8, scale: 1,
      colour: '#d2e7f0',
    },
    details: { sideKey: 'action', simTray: false },
    inside: {
      chip: 'lark9', ram: 12, storage: 256, battery: 3200, cooling: 'graphene', charge: 45, wireless: 15,
      modem: '5gPlus', unlock: 'underScreen', speakers: 'mono', water: 'ip68',
    },
    brand: { place: 'centre', finish: 'mirror', colour: '#d6d8db', size: 0.9 },
    box: {
      style: 'slim', stock: 'pearl', colour: '#f2eeee', accent: '#647f93', inside: '#d2e7f0',
      art: 'device', print: 'emboss', room: 0, tray: 'card', message: 'Hold it by the edges.',
      contents: ['cable', 'guide'],
    },
  }),
  phone('starter-plainsong', 2026, {
    name: 'Plainsong',
    aim: 'business',
    software: { support: 4 },
    tagline: 'One lens, one colour and no logo.',
    backdrop: '#c5ccd3',
    body: { width: 71, height: 148, thickness: 8, radius: 10, profile: 'flat', backCurve: 0 },
    frame: { material: 'recycledAluminium', finish: 'matte', colour: '#e6e3dc' },
    back: { material: 'glassEtched', finish: 'matte', colour: '#e6e3dc' },
    display: {
      panel: 'oledMicroLens', resolution: 'fine1220', refresh: 120, brightness: 2200, glass: 'clearCoat',
      cutout: 'under', bezelSide: 1.6, bezelTop: 1.6, bezelBottom: 1.6, wallpaper: 'plain',
      wallpaperColour: '#c9c4b8',
    },
    front: { selfie: 'selfie12' },
    camera: {
      lenses: ['wide50range'], arrangement: 'single', housing: 'none', place: 'left', bump: 2.1, flash: 'single',
      ring: '#c2beb5',
    },
    details: { sideKey: 'none', grille: 'single', simTray: false },
    inside: {
      chip: 'vela8', ram: 12, storage: 256, battery: 5000, cooling: 'vapourSteel', charge: 45, wireless: 25,
      modem: '5gPlus', unlock: 'underScreen', water: 'ip68',
    },
    brand: { place: 'none', smallPrint: 'Designed to be left alone' },
    box: {
      style: 'lid', stock: 'recycledWhite', colour: '#f1efe8', accent: '#888d94', inside: '#e6e3dc',
      art: 'blank', print: 'emboss', room: 0.2, tray: 'pulp', trayColour: '#e6e3dc', ribbon: false,
      message: 'Here it is.', contents: ['cable', 'guide'],
    },
  }),
];

export interface Rival {
  company: Company;
  design: PhoneDesign;
  /** What the phone is like, in a sentence or two. */
  about: string;
}

const castellan: Company = {
  founder: 'Edmund Varley',
  name: 'Castellan',
  logo: 'bridge',
  colour: '#182c52',
};
const halvard: Company = {
  founder: 'Ingrid Halvard',
  name: 'Halvard',
  logo: 'summit',
  colour: '#647f93',
};
const kumquat: Company = {
  founder: 'Bisi Okafor',
  name: 'Kumquat',
  logo: 'daisy',
  colour: '#ff7a2f',
};
const lenswright: Company = {
  founder: 'Kenji Morita',
  name: 'Lenswright',
  logo: 'iris',
  colour: '#17181a',
};
const cinderblock: Company = {
  founder: 'Dana Kowalczyk',
  name: 'Cinderblock',
  logo: 'blocks',
  colour: '#b3d930',
};
const ottoline: Company = {
  founder: 'Ottoline Marsh',
  name: 'Ottoline',
  logo: 'tulip',
  colour: '#8c1329',
};

/** Phones from other companies, to measure yours against. Each company keeps to its own style. */
// prettier-ignore
export const rivals: Rival[] = [
  {
    company: castellan,
    about: 'Steel, glass and nothing loose. It set the price that everyone else is measured by.',
    design: phone('rival-barbican', 2011, early, {
      name: 'Barbican',
      aim: 'business',
      software: { support: 3 },
      backdrop: '#7cc4f2',
      body: { width: 60, height: 117, thickness: 9.8, radius: 9, profile: 'chamfer', backCurve: 0 },
      frame: { material: 'steel', finish: 'brushed', colour: '#d6d8db' },
      back: { material: 'glass', finish: 'gloss', colour: '#0f172b' },
      display: {
        panel: 'ips', resolution: 'dense640', brightness: 500, bezelSide: 4, bezelTop: 16, bezelBottom: 15,
        wallpaper: 'orbit', wallpaperColour: '#3e5c84',
      },
      front: { button: 'touch', selfie: 'selfie1', colour: '#0f172b' },
      camera: { lenses: ['wide8'], place: 'centre', housing: 'circle', bump: 0.4, flash: 'single', scale: 0.8, ring: '#888d94' },
      details: { port: 'micro', sideKey: 'mute', antennaLines: true },
      inside: { chip: 'vela1', ram: 0.5, storage: 32, battery: 1450, modem: '3gFast' },
      brand: { place: 'lower', finish: 'mirror', colour: '#d6d8db', size: 0.9 },
      box: {
        stock: 'coated', colour: '#0f172b', accent: '#d6d8db', inside: '#d6d8db', room: 0.2, ribbon: false,
        message: 'Castellan. Est. 1979.',
      },
    }),
  },
  {
    company: castellan,
    about: 'The first Castellan with a picture that bends. Lovely in the hand, less lovely on a pavement.',
    design: phone('rival-oriel', 2017, early, {
      name: 'Oriel',
      aim: 'power',
      software: { support: 3 },
      backdrop: '#d9bd90',
      body: { width: 72, height: 151, thickness: 8.4, radius: 13, profile: 'waterfall', backCurve: 0.8 },
      frame: { material: 'steel', finish: 'polished', colour: '#d6ae5e' },
      back: { material: 'glass', finish: 'gloss', colour: '#182c52' },
      display: {
        panel: 'oledCurved', resolution: 'qhd', brightness: 600, glass: 'tempered3', curve: 0.6, bezelSide: 1.5,
        bezelTop: 6, bezelBottom: 6, wallpaper: 'ribbon', wallpaperColour: '#2456dc',
      },
      front: { selfie: 'selfie8' },
      camera: {
        lenses: ['wide12', 'tele12'], arrangement: 'column', housing: 'pill', bump: 1, scale: 0.85, flash: 'dual',
        colour: '#0f172b',
      },
      details: { port: 'reversible', antennaLines: true, headphone: false },
      inside: {
        chip: 'flare5', ram: 6, storage: 128, battery: 3500, cooling: 'heatPipe', charge: 18, wireless: 10,
        modem: '4gPlus', unlock: 'rear', speakers: 'stereo', haptics: 'precise', water: 'ip68', nfc: true,
      },
      brand: { place: 'lower', finish: 'mirror', colour: '#e4d2b3', wordmark: true },
      box: {
        style: 'magnetic', colour: '#182c52', accent: '#d6ae5e', inside: '#182c52', print: 'foil', art: 'logo',
        message: 'A window on both sides.', contents: ['cable', 'chargerFast', 'earphones', 'adapter', 'simPin'],
      },
    }),
  },
  {
    company: castellan,
    about: 'The fastest chip, a long zoom and a titanium frame. It is large, heavy and the one to beat.',
    design: phone('rival-spire', 2026, {
      name: 'Spire',
      aim: 'power',
      software: { support: 4 },
      backdrop: '#c5ccd3',
      body: { width: 77, height: 162, thickness: 8.7, radius: 14, profile: 'round', backCurve: 0.1 },
      frame: { material: 'titanium', finish: 'polished', colour: '#a59f95' },
      back: { material: 'glassTough', finish: 'matte', colour: '#182c52' },
      display: {
        panel: 'oledMicroLens', resolution: 'qhd', refresh: 120, brightness: 3200, glass: 'tempered4', cutout: 'pill',
        bezelSide: 1.2, bezelTop: 1.2, bezelBottom: 1.2, wallpaper: 'prism', wallpaperColour: '#2456dc',
      },
      front: { selfie: 'selfie18' },
      camera: {
        lenses: ['wide50range', 'ultra50', 'peri50'], arrangement: 'bar', housing: 'bar', place: 'centre', bump: 1.9,
        scale: 0.9, flash: 'dual',
      },
      details: { sideKey: 'both', simTray: false },
      inside: {
        chip: 'vela9', ram: 12, storage: 256, battery: 6800, cooling: 'vapourSteel', charge: 65, wireless: 25,
        modem: '5gPlus', unlock: 'face', speakers: 'stereo',
      },
      brand: { place: 'centre', finish: 'mirror', colour: '#c2beb5', size: 0.9 },
      box: {
        colour: '#182c52', accent: '#a59f95', inside: '#a59f95', print: 'emboss', room: 0.2,
        message: 'Castellan Spire.', contents: ['cableBraided', 'chargerFast', 'guide'],
      },
    }),
  },
  {
    company: halvard,
    about: 'Pale, square and calm. Halvard left out everything it could not explain in one sentence.',
    design: phone('rival-fjell', 2016, early, {
      name: 'Fjell',
      aim: 'business',
      software: { support: 4 },
      backdrop: '#a9bd8e',
      body: { width: 70, height: 143, thickness: 8.4, radius: 8, profile: 'flat', backCurve: 0 },
      frame: { material: 'aluminium', finish: 'matte', colour: '#d5dade' },
      back: { material: 'aluminium', finish: 'matte', colour: '#d5dade' },
      display: {
        panel: 'ipsThin', resolution: 'fhd', brightness: 550, glass: 'tempered3', bezelSide: 2.4, bezelTop: 11,
        bezelBottom: 11, wallpaper: 'peaks', wallpaperColour: '#8fa9b5',
      },
      front: { selfie: 'selfie5', colour: '#e6e3dc' },
      camera: { lenses: ['wide13'], place: 'left', bump: 0.5, flash: 'single', scale: 0.85, ring: '#aeb4ba' },
      details: { port: 'reversible', antennaLines: true },
      inside: {
        chip: 'tern50', ram: 3, storage: 32, battery: 2900, cooling: 'graphite', charge: 15, modem: '4g',
        unlock: 'rear', nfc: true,
      },
      brand: { place: 'lower', finish: 'engraved', colour: '#888d94', size: 0.8 },
      box: {
        style: 'drawer', stock: 'recycledWhite', colour: '#f1efe8', accent: '#647f93', inside: '#d5dade',
        art: 'logo', print: 'emboss', room: 0.1, tray: 'pulp', message: 'Hei.',
        contents: ['cable', 'chargerFast', 'simPin', 'guide'],
      },
    }),
  },
  {
    company: halvard,
    about: 'Frosted glass and five days of thought in every corner. It is not the fastest, and never gets hot.',
    design: phone('rival-vinter', 2025, {
      name: 'Vinter',
      aim: 'business',
      software: { support: 4 },
      backdrop: '#7cc4f2',
      body: { width: 71, height: 149, thickness: 8.1, radius: 9, profile: 'flat', backCurve: 0 },
      frame: { material: 'recycledAluminium', finish: 'matte', colour: '#e6e3dc' },
      back: { material: 'glassEtched', finish: 'matte', colour: '#d2e7f0' },
      display: {
        panel: 'oledVariable', resolution: 'fine1220', refresh: 120, brightness: 2000, glass: 'clearCoat',
        cutout: 'punchLeft', bezelSide: 1.7, bezelTop: 1.7, bezelBottom: 1.7, wallpaper: 'peaks',
        wallpaperColour: '#8fb7cb',
      },
      front: { selfie: 'selfie12' },
      camera: {
        lenses: ['wide50', 'ultra50'], arrangement: 'column', housing: 'none', bump: 1.4, flash: 'single',
        ring: '#d5dade',
      },
      details: { sideKey: 'mute', simTray: false },
      inside: {
        chip: 'lark8', ram: 8, storage: 256, battery: 4900, cooling: 'graphiteStack', charge: 45, wireless: 15,
        modem: '5gPlus', unlock: 'underScreen',
      },
      brand: { place: 'lower', finish: 'engraved', colour: '#aeb4ba', size: 0.8 },
      box: {
        style: 'slim', stock: 'recycledWhite', colour: '#d2e7f0', accent: '#647f93', inside: '#f1efe8',
        art: 'logo', print: 'emboss', room: 0, tray: 'pulp', trayColour: '#f1efe8', ribbon: false,
        message: 'Hei igjen.', contents: ['cable', 'guide'],
      },
    }),
  },
  {
    company: kumquat,
    about: 'Round, orange and sold next to the sweets. Slow, tough and impossible to dislike.',
    design: phone('rival-pip', 2013, early, {
      name: 'Pip',
      aim: 'students',
      software: { support: 1 },
      backdrop: '#7cc4f2',
      body: { width: 63, height: 121, thickness: 11, radius: 17, backCurve: 0.7 },
      frame: { material: 'polycarbonate', finish: 'gloss', colour: '#ff7a2f' },
      back: { material: 'plasticGloss', finish: 'gloss', colour: '#ff7a2f' },
      display: {
        panel: 'lcdBright', resolution: 'wvga', brightness: 400, glass: 'plainGlass', bezelSide: 4, bezelTop: 13,
        bezelBottom: 16, wallpaper: 'bloom', wallpaperColour: '#ffb02e',
      },
      front: { button: 'pill', selfie: 'selfie03', colour: '#f4f2ee' },
      camera: { lenses: ['wide5cheap'], housing: 'circle', bump: 0.4, flash: 'single', colour: '#f4f2ee', ring: '#6c9b3c' },
      details: { grille: 'dots', keyColour: '#6c9b3c' },
      inside: { chip: 'rivet2', ram: 1, storage: 16, battery: 2300, modem: '3gFast' },
      brand: { place: 'centre', finish: 'print', colour: '#f4f2ee', size: 1.1 },
      box: {
        style: 'sleeve', stock: 'gloss', colour: '#ff7a2f', accent: '#f4f2ee', inside: '#6c9b3c', pattern: 'dots',
        art: 'logo', room: 0.1, ribbon: false, message: 'Hello, you.',
        contents: ['cable', 'charger', 'stickers', 'guide'],
      },
    }),
  },
  {
    company: kumquat,
    about: 'The cheapest 5G phone in the shop. The battery is huge, and the camera is there if you need it.',
    design: phone('rival-peel', 2026, {
      name: 'Peel',
      aim: 'students',
      software: { support: 2 },
      backdrop: '#c3dc3c',
      body: { width: 76, height: 165, thickness: 8.9, radius: 16, profile: 'round', backCurve: 0.5 },
      frame: { material: 'polycarbonate', finish: 'satin', colour: '#ff7a2f' },
      back: { material: 'plantPlastic', finish: 'satin', colour: '#ff7a2f' },
      display: {
        panel: 'lcdFast', resolution: 'fhd', refresh: 90, brightness: 600, glass: 'tempered2',
        cutout: 'teardrop', bezelSide: 1.9, bezelTop: 2, bezelBottom: 3, wallpaper: 'bloom',
        wallpaperColour: '#ffb02e',
      },
      front: { selfie: 'selfie13' },
      camera: {
        lenses: ['wide50cheap2'], arrangement: 'single', housing: 'circle', place: 'centre', bump: 0.6,
        flash: 'single', colour: '#f4f2ee', ring: '#6c9b3c',
      },
      details: { headphone: true, sideKey: 'none', antennaLines: false, keyColour: '#6c9b3c' },
      inside: {
        chip: 'minnow8', ram: 4, storage: 128, battery: 6500, cooling: 'none', charge: 25, wireless: 0,
        modem: '5gBasic', unlock: 'side', speakers: 'mono', haptics: 'basic', water: 'splash',
      },
      brand: { place: 'lower', finish: 'print', colour: '#f4f2ee', size: 1.1, wordmark: true },
      box: {
        style: 'slim', stock: 'kraft', colour: '#f4f2ee', accent: '#ff7a2f', inside: '#ff7a2f', pattern: 'dots',
        art: 'logo', room: 0, tray: 'pulp', ribbon: false, message: 'Hello, you.',
        contents: ['cable', 'stickers', 'guide'],
      },
    }),
  },
  {
    company: lenswright,
    about: 'A camera company’s first good phone. The moving iris is real, and so is the bump.',
    design: phone('rival-thirtyfive', 2018, early, {
      name: 'Thirty-Five',
      aim: 'creators',
      software: { support: 2 },
      backdrop: '#eeebe4',
      body: { width: 74, height: 152, thickness: 8.8, radius: 9, profile: 'chamfer', backCurve: 0 },
      frame: { material: 'magnesium', finish: 'satin', colour: '#d6d8db' },
      back: { material: 'leatherVegan', finish: 'matte', colour: '#17181a' },
      display: {
        panel: 'oledRigid', resolution: 'fhd', brightness: 700, glass: 'tempered3', bezelSide: 2.2, bezelTop: 7,
        bezelBottom: 7, wallpaper: 'ink', wallpaperColour: '#62646a',
      },
      front: { selfie: 'selfie16' },
      camera: {
        lenses: ['wide12iris', 'mono20'], arrangement: 'row', housing: 'circle', place: 'centre', bump: 1.4, flash: 'dual',
        colour: '#2b2c30', ring: '#d6d8db',
      },
      details: { port: 'reversible', sideKey: 'camera', antennaLines: true, keyColour: '#cc1224' },
      inside: {
        chip: 'anvil7', ram: 6, storage: 128, battery: 4100, cooling: 'graphite', charge: 25, modem: '4gPlus',
        unlock: 'side', haptics: 'precise', water: 'splash', nfc: true,
      },
      brand: { place: 'lower', finish: 'foil', colour: '#d6d8db', size: 0.8, wordmark: true },
      box: {
        stock: 'blackCore', colour: '#17181a', accent: '#cc1224', inside: '#cc1224', print: 'spotGloss',
        art: 'wordmark', tray: 'foam', message: 'Look first.',
        contents: ['cable', 'chargerFast', 'strap', 'postcards', 'simPin'],
      },
    }),
  },
  {
    company: lenswright,
    about: 'Still a camera first. Nothing else sees as well in the dark, or rests as badly on a table.',
    design: phone('rival-fifty', 2025, {
      name: 'Fifty',
      aim: 'creators',
      software: { support: 3 },
      backdrop: '#d9bd90',
      body: { width: 75, height: 159, thickness: 9.2, radius: 10, profile: 'chamfer', backCurve: 0 },
      frame: { material: 'aluminiumHard', finish: 'satin', colour: '#d6d8db' },
      back: { material: 'leatherVegan', finish: 'matte', colour: '#17181a' },
      display: {
        panel: 'oledMicroLens', resolution: 'qhd', refresh: 120, brightness: 2600, glass: 'clearCoat',
        bezelSide: 1.6, bezelTop: 1.6, bezelBottom: 1.8, wallpaper: 'ink', wallpaperColour: '#9b8f7d',
      },
      front: { selfie: 'selfie12' },
      camera: {
        lenses: ['wide50iris', 'ultra48', 'peri200'], arrangement: 'ring', housing: 'circle', place: 'centre',
        bump: 3.6, scale: 0.9, flash: 'dual', colour: '#2b2c30',
      },
      details: { sideKey: 'both', keyColour: '#cc1224' },
      inside: {
        chip: 'anvil10', ram: 12, storage: 512, battery: 6200, cooling: 'vapourSteel', charge: 45, wireless: 15,
        modem: '5gPlus',
      },
      brand: { place: 'lower', finish: 'foil', colour: '#d6d8db', size: 0.8, wordmark: true },
      box: {
        stock: 'blackCore', colour: '#17181a', accent: '#cc1224', inside: '#cc1224', print: 'spotGloss',
        art: 'wordmark', tray: 'foam', message: 'Look again.',
        contents: ['cableBraided', 'strap', 'postcards', 'simPin'],
      },
    }),
  },
  {
    company: cinderblock,
    about: 'Built for building sites. It has survived a cement mixer, and it weighs about as much as one.',
    design: phone('rival-bunker', 2019, {
      name: 'Bunker',
      aim: 'power',
      software: { support: 2 },
      backdrop: '#ffc229',
      body: { width: 78, height: 162, thickness: 12.8, radius: 11, profile: 'chamfer', backCurve: 0 },
      frame: { material: 'rubberised', finish: 'matte', colour: '#2b2c30' },
      back: {
        material: 'polycarbonate', finish: 'matte', colour: '#2b2c30', colour2: '#b3d930', pattern: 'stripe',
        patternStrength: 0.9,
      },
      display: {
        panel: 'ipsThin', resolution: 'fhd', refresh: 60, brightness: 550, glass: 'tempered3', cutout: 'none',
        bezelSide: 4, bezelTop: 11, bezelBottom: 11, wallpaper: 'grid', wallpaperColour: '#73713a',
      },
      front: { selfie: 'selfie8' },
      camera: {
        lenses: ['wide13cheap', 'macro2'], arrangement: 'column', housing: 'squircle', place: 'centre', bump: 0.5, flash: 'single',
        scale: 0.9, colour: '#17181a', ring: '#b3d930',
      },
      details: { headphone: true, sideKey: 'camera', grille: 'mesh', antennaLines: false, keyColour: '#b3d930' },
      inside: {
        chip: 'rivet4', ram: 4, storage: 64, battery: 8000, cooling: 'plate', charge: 18, wireless: 0, modem: '4g',
        unlock: 'side', speakers: 'mono', haptics: 'basic', infrared: true,
      },
      brand: { place: 'lower', finish: 'print', colour: '#17181a', size: 1.2 },
      box: {
        style: 'drawer', stock: 'kraft', colour: '#f4f2ee', accent: '#17181a', inside: '#b3d930',
        pattern: 'blocks', art: 'wordmark', tray: 'pulp', message: 'This side up. Or not.',
        contents: ['cable', 'chargerFast', 'strap', 'guide'],
      },
    }),
  },
  {
    company: cinderblock,
    about: 'A games console that takes calls. The fan is loud, the screen is quick and nothing slows down.',
    design: phone('rival-furnace', 2025, {
      name: 'Furnace',
      aim: 'power',
      software: { support: 2 },
      backdrop: '#222326',
      body: { width: 78, height: 172, thickness: 9.2, radius: 6, profile: 'chamfer', backCurve: 0 },
      frame: { material: 'aluminiumHard', finish: 'matte', colour: '#50565e' },
      back: {
        material: 'glassTough', finish: 'matte', colour: '#2b2c30', colour2: '#b3d930', pattern: 'stripe',
        patternStrength: 0.9,
      },
      display: {
        panel: 'oledGaming', resolution: 'fine1220', refresh: 165, brightness: 1500, glass: 'ceramicGlass2',
        cutout: 'none', bezelSide: 1.8, bezelTop: 4.4, bezelBottom: 4.4, wallpaper: 'prism',
        wallpaperColour: '#b3d930',
      },
      front: { selfie: 'selfie16' },
      camera: {
        lenses: ['wide50', 'ultra8cheap'], arrangement: 'column', housing: 'none', place: 'left', bump: 0.8,
        flash: 'dual', scale: 0.9, ring: '#b3d930',
      },
      details: { headphone: true, sideKey: 'action', grille: 'slots', keyColour: '#b3d930' },
      inside: {
        chip: 'flare9', ram: 24, storage: 1024, battery: 7000, cooling: 'fan', charge: 120, wireless: 0,
        modem: '5gPlus', unlock: 'underScreen', water: 'none',
      },
      brand: { place: 'side', finish: 'glow', colour: '#b3d930', size: 1.2 },
      box: {
        stock: 'blackCore', colour: '#17181a', accent: '#b3d930', inside: '#b3d930', pattern: 'blocks',
        art: 'device', print: 'spotGloss', tray: 'foam', room: 0.4, message: 'Mind your fingers.',
        contents: ['cableBraided', 'chargerFast', 'caseClear', 'stickers'],
      },
    }),
  },
  {
    company: ottoline,
    about: 'Bought as a present more often than as a phone. The gold is real, and the chip is ordinary.',
    design: phone('rival-matinee', 2012, early, {
      name: 'Matinee',
      aim: 'everyday',
      software: { support: 2 },
      backdrop: '#f0bfa9',
      body: { width: 60, height: 118, thickness: 10.4, radius: 12, profile: 'round', backCurve: 0.3 },
      frame: { material: 'goldPlated', finish: 'polished', colour: '#d6ae5e' },
      back: { material: 'leather', finish: 'satin', colour: '#8c1329' },
      display: {
        panel: 'oledVivid', resolution: 'qhd540', brightness: 340, glass: 'tempered2', bezelSide: 4, bezelTop: 14,
        bezelBottom: 17, wallpaper: 'ribbon', wallpaperColour: '#ae1c50',
      },
      front: { button: 'round', selfie: 'selfie1', colour: '#2a0a10' },
      camera: { lenses: ['wide5bright'], housing: 'circle', bump: 0.6, flash: 'single', colour: '#2a0a10' },
      details: { grille: 'dots', antennaLines: true },
      inside: { chip: 'tern40', ram: 1, storage: 16, battery: 1850, modem: '3gFast' },
      brand: { place: 'centre', finish: 'foil', colour: '#d6ae5e', size: 1 },
      box: {
        style: 'magnetic', stock: 'cotton', colour: '#8c1329', accent: '#d6ae5e', inside: '#f0bfa9', art: 'logo',
        print: 'foil', tray: 'velvet', trayColour: '#8c1329', message: 'With love.',
        contents: ['cable', 'charger', 'earphones', 'caseLeather', 'letter'],
      },
    }),
  },
  {
    company: ottoline,
    about: 'Emerald ceramic and a gold frame. It costs more to make than most phones cost to buy.',
    design: phone('rival-salon', 2026, {
      name: 'Salon',
      aim: 'everyday',
      software: { support: 3 },
      backdrop: '#7c1a33',
      body: { width: 72, height: 151, thickness: 8.6, radius: 15, profile: 'round', backCurve: 0.3 },
      frame: { material: 'goldPlated', finish: 'polished', colour: '#d6ae5e' },
      back: { material: 'ceramicLight', finish: 'gloss', colour: '#0b7a4d' },
      display: {
        panel: 'oledTandem', resolution: 'fine1220', refresh: 120, brightness: 2600, glass: 'clearCoat',
        cutout: 'punchCentre', bezelSide: 1.4, bezelTop: 1.4, bezelBottom: 1.5, wallpaper: 'ribbon',
        wallpaperColour: '#0b7a4d',
      },
      front: { selfie: 'selfie50' },
      camera: {
        lenses: ['wide50range', 'ultra50'], arrangement: 'row', housing: 'pill', place: 'centre', bump: 2.2,
        scale: 0.85, flash: 'dual', colour: '#0b7a4d',
      },
      details: { sideKey: 'action', simTray: false },
      inside: {
        chip: 'tern100', ram: 12, storage: 512, battery: 5700, cooling: 'graphiteStack', charge: 45, wireless: 25,
        modem: '5gPlus',
      },
      brand: { place: 'lower', finish: 'foil', colour: '#e4d2b3', size: 1.1 },
      box: {
        style: 'magnetic', stock: 'cotton', colour: '#0b7a4d', accent: '#d6ae5e', inside: '#7c1a33', art: 'logo',
        print: 'foil', tray: 'velvet', trayColour: '#7c1a33', message: 'With love, again.',
        contents: ['cableBraided', 'caseLeather', 'letter', 'cloth'],
      },
    }),
  },
];
