import type { Day } from './days';

/**
 * The design of a phone and its box, as plain data. Everything else (the 3D
 * model, the figures, the thumbnails, the shelf) is worked out from this, so a
 * saved design never needs to store anything derived.
 *
 * Lengths are millimetres. Colours are `#rrggbb`.
 */
export type Hex = `#${string}`;

export type FrameProfile = 'flat' | 'round' | 'chamfer' | 'waterfall' | 'bevel';
export type Finish = 'matte' | 'satin' | 'gloss' | 'brushed' | 'polished';
export type BackPattern =
  | 'solid'
  | 'gradient'
  | 'twotone'
  | 'stripe'
  | 'pinstripe'
  | 'grid'
  | 'waves'
  | 'dots'
  | 'facets'
  | 'aurora'
  | 'terrazzo'
  | 'circuit';
export type Cutout =
  | 'none'
  | 'notch'
  | 'smallNotch'
  | 'teardrop'
  | 'punchLeft'
  | 'punchCentre'
  | 'punchRight'
  | 'pill'
  | 'under';
export type FrontButton =
  'none' | 'round' | 'pill' | 'touch' | 'trackball' | 'keys' | 'arrows' | 'letters';
export type CameraArrangement =
  'single' | 'row' | 'column' | 'square' | 'triangle' | 'diagonal' | 'ring' | 'bar' | 'scattered';
export type CameraHousing =
  'none' | 'pill' | 'squircle' | 'circle' | 'bar' | 'step' | 'islands' | 'slider';
export type CameraPlace = 'left' | 'centre' | 'right';
export type LogoPlace = 'none' | 'centre' | 'upper' | 'lower' | 'side';
export type LogoFinish = 'print' | 'mirror' | 'engraved' | 'foil' | 'glow';
export type Port = 'barrel' | 'mini' | 'micro' | 'reversible' | 'magnetic' | 'none';
export type Grille = 'dots' | 'slots' | 'mesh' | 'single';
export type Unlock = 'pin' | 'home' | 'rear' | 'side' | 'underScreen' | 'face' | 'faceAndUnder';
export type SideKey = 'none' | 'mute' | 'action' | 'camera' | 'both';
export type Wallpaper =
  | 'ribbon'
  | 'dunes'
  | 'bloom'
  | 'orbit'
  | 'paper'
  | 'peaks'
  | 'prism'
  | 'ink'
  | 'lagoon'
  | 'grid'
  | 'halo'
  | 'plain';

/** The five groups of people who buy phones. */
export type BuyerId = 'students' | 'everyday' | 'creators' | 'power' | 'business';

export interface PhoneDesign {
  schema: 1;
  kind: 'phone';
  id: string;
  name: string;
  tagline: string;
  /** The year it is drawn for: its buyers, its prices and what is usual are of this year. */
  year: number;
  /**
   * The day of that year whose shelves it is drawn from, "07-01". Without one the whole year is
   * open: a concept, a ready-made phone, or one from before the game had days.
   */
  day?: Day;
  /** Parts its company has before the shops do, by their keys: "lenses/peri8". */
  own?: string[];
  /** The phone that was sold before it and that it began as a copy of. Its lessons lie on the benches. */
  after?: string;
  createdAt: number;
  updatedAt: number;
  /** Colour of the photo set behind the phone. */
  backdrop: Hex;
  /** Who it is for. Their wishes are marked on the dials. Settled later, on the price screen. */
  aim: BuyerId;
  /** 'locked' once the pre-flight sheet is signed. Changing anything opens it again. */
  stage: 'draft' | 'locked';
  /** When it was signed, and the line that was drawn. Without a line the name is written out. */
  signedAt?: number;
  signature?: string;
  /** Years of system versions and bug fixes promised on the box, 1 to 7. `mostSupport` has the limit of a year. */
  software: { support: number };

  body: {
    width: number;
    height: number;
    thickness: number;
    /** Corner radius of the outline seen from the front. */
    radius: number;
    profile: FrameProfile;
    /** 0 = flat back, 1 = strongly curved towards the edges. */
    backCurve: number;
  };
  frame: { material: string; finish: Finish; colour: Hex };
  back: {
    material: string;
    finish: Finish;
    colour: Hex;
    colour2: Hex;
    pattern: BackPattern;
    /** 0 to 1, how strongly the pattern shows. */
    patternStrength: number;
  };
  display: {
    panel: string;
    resolution: string;
    refresh: number;
    /** Peak brightness in nits. */
    brightness: number;
    glass: string;
    cutout: Cutout;
    bezelSide: number;
    bezelTop: number;
    bezelBottom: number;
    /** 0 = flat, 1 = glass falls away at the sides. */
    curve: number;
    wallpaper: Wallpaper;
    wallpaperColour: Hex;
  };
  front: { button: FrontButton; colour: Hex; selfie: string };
  camera: {
    /** Main lens first. Ids from the lens catalogue. One to five. */
    lenses: string[];
    arrangement: CameraArrangement;
    housing: CameraHousing;
    place: CameraPlace;
    /** Height of the housing above the back. */
    bump: number;
    /** 0.7 to 1.4, size of the lens rings. */
    scale: number;
    colour: Hex;
    ring: Hex;
    flash: 'none' | 'single' | 'xenon' | 'dual' | 'ring';
  };
  details: {
    port: Port;
    headphone: boolean;
    grille: Grille;
    sideKey: SideKey;
    keyColour: Hex;
    antennaLines: boolean;
    simTray: boolean;
    stylus: boolean;
    /** A slot for a memory card. */
    cardSlot: boolean;
    /** The back clips off, and the owner can change the battery. */
    openBack: boolean;
  };
  inside: {
    chip: string;
    ram: number;
    storage: number;
    /** mAh */
    battery: number;
    cooling: string;
    /** Watts, 0 for none. */
    charge: number;
    wireless: number;
    modem: string;
    unlock: Unlock;
    speakers: 'mono' | 'loud' | 'stereo' | 'quad';
    haptics: 'none' | 'basic' | 'precise';
    water: 'none' | 'splash' | 'ip67' | 'ip68';
    nfc: boolean;
    infrared: boolean;
    /** Listens to the radio stations. The cord of the headphones is its aerial. */
    fmRadio: boolean;
  };
  brand: {
    place: LogoPlace;
    finish: LogoFinish;
    colour: Hex;
    /** 0.5 to 2 */
    size: number;
    wordmark: boolean;
    smallPrint: string;
  };
  box: BoxDesign;
}

export type BoxStyle = 'lid' | 'magnetic' | 'sleeve' | 'drawer' | 'slim' | 'tube';
export type BoxArt = 'device' | 'pair' | 'logo' | 'pattern' | 'wordmark' | 'blank';
export type BoxPattern = 'none' | 'lines' | 'dots' | 'waves' | 'blocks' | 'rays' | 'contour';

export interface BoxDesign {
  style: BoxStyle;
  /** Paper stock id from the catalogue. */
  stock: string;
  colour: Hex;
  accent: Hex;
  inside: Hex;
  art: BoxArt;
  pattern: BoxPattern;
  print: 'flat' | 'foil' | 'emboss' | 'spotGloss';
  /** Empty space around the phone, 0 snug to 1 roomy. */
  room: number;
  tray: 'pulp' | 'card' | 'foam' | 'velvet';
  trayColour: Hex;
  /** Printed under the lid. */
  message: string;
  sideText: string;
  ribbon: boolean;
  seal: 'none' | 'sticker' | 'band' | 'wrap';
  /** Ids from the box contents catalogue. */
  contents: string[];
  /** What it promises, up to three lines, each with a number the maker chose. Most boxes have none. */
  claims?: Claim[];
}

/** What a box can claim: a fall, minutes under water, hours of use, thousands of plugs, or nits. */
export type ClaimKind = 'fall' | 'water' | 'hours' | 'plugs' | 'nits';
export interface Claim {
  kind: ClaimKind;
  /** Metres, minutes under a metre of water, hours, thousands of times, or nits. */
  value: number;
}

/** Who the player is. Shared by every design. */
export interface Company {
  founder: string;
  name: string;
  /** Id from the logo set, or 'monogram'. */
  logo: string;
  colour: Hex;
}
