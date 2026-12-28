/** Where a phone, or one part of it, stands in the market of its year. */
export type Klass = 'entry' | 'middle' | 'top';
export const klasses: Klass[] = ['entry', 'middle', 'top'];

/**
 * The value that applied from each year on, oldest first. A part that comes late in its year leaves
 * its place to the one before it until then, which was in the shops all along.
 */
export type Since<T> = readonly (readonly [year: number, value: T])[];
export const at = <T>(year: number, steps: Since<T>, there: (value: T) => boolean): T =>
  (steps.findLast(([from, value]) => from <= year && there(value)) ?? steps[0]!)[1];

/**
 * What each class of phone is made of. The entry class takes parts that have become cheap, the
 * middle takes proven parts at a price most people pay, and the top takes good parts soon after
 * they arrive, never simply the dearest thing on the shelf.
 */
// prettier-ignore
export const usual = {
  chip: {
    entry: [[2007, 'minnow1'], [2010, 'minnow2'], [2012, 'minnow3'], [2015, 'minnow4'], [2017, 'minnow5'], [2020, 'minnow6'], [2022, 'minnow7'], [2024, 'minnow8'], [2026, 'minnow9']],
    middle: [[2007, 'tern20'], [2010, 'tern30'], [2012, 'tern40'], [2014, 'glint1'], [2015, 'tern50'], [2017, 'tern60'], [2019, 'tern70'], [2021, 'tern80'], [2023, 'tern90'], [2025, 'tern100']],
    top: [[2007, 'anvil1'], [2009, 'anvil2'], [2010, 'vela1'], [2011, 'anvilduo'], [2012, 'vela2'], [2013, 'flare3'], [2014, 'vela3'], [2015, 'flare4'], [2016, 'vela4'], [2017, 'flare5'], [2018, 'vela5'], [2019, 'flare6'], [2020, 'vela6'], [2021, 'flare7'], [2022, 'vela7'], [2023, 'flare8'], [2024, 'vela8'], [2025, 'flare9'], [2026, 'vela9']],
  },
  ram: {
    entry: [[2007, 0.125], [2010, 0.25], [2012, 0.5], [2014, 1], [2017, 2], [2019, 3], [2021, 4]],
    middle: [[2007, 0.125], [2009, 0.25], [2010, 0.5], [2012, 1], [2014, 2], [2016, 4], [2018, 6], [2021, 8]],
    top: [[2007, 0.25], [2010, 0.5], [2012, 1], [2013, 2], [2016, 4], [2018, 6], [2020, 12]],
  },
  storage: {
    entry: [[2007, 2], [2010, 4], [2012, 8], [2014, 16], [2017, 32], [2019, 64], [2022, 128]],
    middle: [[2007, 4], [2008, 8], [2011, 16], [2014, 32], [2016, 64], [2018, 128], [2022, 256]],
    top: [[2007, 8], [2008, 16], [2011, 32], [2014, 64], [2016, 128], [2019, 256], [2021, 512]],
  },
  modem: {
    entry: [[2007, '2g'], [2010, '3g'], [2013, '3gFast'], [2016, '4g'], [2019, '4gBasic'], [2021, '4gPlus'], [2023, '5gBasic']],
    middle: [[2007, '3g'], [2010, '3gFast'], [2013, '4g'], [2017, '4gPlus'], [2020, '5g'], [2025, '5gPlus']],
    top: [[2007, '3g'], [2009, '3gFast'], [2011, '4gFirst'], [2013, '4g'], [2015, '4gPlus'], [2019, '5gFirst'], [2020, '5g'], [2021, '5gWide'], [2024, '5gSatellite'], [2026, '5gPlusSatellite']],
  },
  cooling: {
    entry: [[2007, 'none'], [2022, 'graphite']],
    middle: [[2007, 'none'], [2012, 'graphite'], [2018, 'graphiteStack'], [2023, 'vapour']],
    top: [[2007, 'foil'], [2011, 'graphite'], [2014, 'heatPipe'], [2018, 'vapour'], [2023, 'vapourSteel']],
  },
  panel: {
    entry: [[2007, 'lcdBasic'], [2011, 'lcdBright'], [2014, 'ips'], [2018, 'ipsThin'], [2023, 'lcdFast'], [2025, 'oledRigid']],
    middle: [[2007, 'lcdBright'], [2012, 'ips'], [2013, 'ipsThin'], [2017, 'oledRigid'], [2020, 'oled'], [2024, 'oledVariable']],
    top: [[2007, 'lcdBright'], [2010, 'ips'], [2012, 'ipsThin'], [2015, 'oledCurved'], [2020, 'oled'], [2022, 'oledVariable'], [2024, 'oledMicroLens'], [2026, 'oledTandem']],
  },
  glass: {
    entry: [[2007, 'acrylic'], [2012, 'tempered1'], [2017, 'tempered2'], [2022, 'tempered3']],
    middle: [[2007, 'tempered1'], [2012, 'tempered2'], [2016, 'tempered3'], [2022, 'tempered4']],
    top: [[2007, 'tempered1'], [2012, 'tempered2'], [2016, 'tempered3'], [2020, 'ceramicGlass'], [2024, 'clearCoat']],
  },
  wide: {
    entry: [[2007, 'wide03'], [2010, 'wide2'], [2013, 'wide5cheap'], [2018, 'wide13cheap'], [2022, 'wide50cheap'], [2025, 'wide50cheap2']],
    middle: [[2007, 'wide2'], [2008, 'wide3'], [2009, 'wide5'], [2011, 'wide5bright'], [2013, 'wide8'], [2015, 'wide13'], [2016, 'wide13cheap'], [2018, 'wide12'], [2020, 'wide48'], [2023, 'wide50mid']],
    top: [[2007, 'wide5'], [2009, 'wide8early'], [2010, 'wide5bright'], [2011, 'wide8'], [2013, 'wide13'], [2014, 'wide16'], [2016, 'wide12'], [2018, 'wide12iris'], [2020, 'wide12large'], [2021, 'wide50'], [2023, 'wide200'], [2025, 'wide50range']],
  },
  ultra: {
    entry: [[2007, '']],
    middle: [[2007, ''], [2019, 'ultra8'], [2021, 'ultra12'], [2024, 'ultra50']],
    top: [[2007, ''], [2017, 'ultra13'], [2019, 'ultra16'], [2020, 'ultra12'], [2022, 'ultra50'], [2025, 'ultra48']],
  },
  tele: {
    entry: [[2007, '']],
    middle: [[2007, '']],
    top: [[2007, ''], [2017, 'tele13'], [2019, 'tele8'], [2020, 'tele12steady'], [2021, 'tele10'], [2023, 'tele50']],
  },
  selfie: {
    entry: [[2007, 'none'], [2012, 'selfie03'], [2014, 'selfie1'], [2016, 'selfie5'], [2019, 'selfie8'], [2023, 'selfie13']],
    middle: [[2007, 'none'], [2011, 'selfie1'], [2013, 'selfie2'], [2014, 'selfie5'], [2016, 'selfie8'], [2018, 'selfie16'], [2020, 'selfie32'], [2022, 'selfie12']],
    top: [[2007, 'selfie03'], [2010, 'selfie1'], [2012, 'selfie2'], [2013, 'selfie5'], [2015, 'selfie8'], [2017, 'selfie16'], [2019, 'selfie32'], [2021, 'selfie12'], [2024, 'selfie50'], [2026, 'selfie18']],
  },
  flash: {
    entry: [[2007, 'none'], [2012, 'single']],
    middle: [[2007, 'none'], [2009, 'single'], [2014, 'dual']],
    top: [[2007, 'single'], [2013, 'dual']],
  },
  frame: {
    entry: [[2007, 'polycarbonate']],
    middle: [[2007, 'polycarbonate'], [2015, 'aluminium']],
    top: [[2007, 'steel'], [2012, 'aluminium'], [2015, 'aluminiumHard'], [2018, 'steel'], [2021, 'titanium'], [2023, 'glassyMetal']],
  },
  back: {
    entry: [[2007, 'plasticGloss'], [2012, 'polycarbonate'], [2018, 'glasslike'], [2024, 'plantPlastic']],
    middle: [[2007, 'polycarbonate'], [2015, 'aluminium'], [2018, 'glass'], [2020, 'glassEtched']],
    top: [[2007, 'aluminium'], [2008, 'leather'], [2010, 'glass'], [2012, 'aluminium'], [2016, 'glass'], [2018, 'glassEtched'], [2022, 'glassTextured'], [2024, 'glassTough']],
  },
  profile: {
    entry: [[2007, 'round']],
    middle: [[2007, 'round'], [2020, 'flat']],
    top: [[2007, 'flat'], [2009, 'chamfer'], [2012, 'bevel'], [2015, 'round'], [2020, 'bevel'], [2023, 'chamfer']],
  },
  button: {
    entry: [[2007, 'keys'], [2012, 'touch'], [2018, 'none']],
    middle: [[2007, 'keys'], [2010, 'pill'], [2014, 'touch'], [2017, 'none']],
    top: [[2007, 'trackball'], [2009, 'touch'], [2013, 'pill'], [2017, 'none']],
  },
  cutout: {
    entry: [[2007, 'none'], [2020, 'teardrop']],
    middle: [[2007, 'none'], [2018, 'teardrop'], [2019, 'punchCentre']],
    top: [[2007, 'none'], [2019, 'punchLeft'], [2022, 'punchRight']],
  },
  unlock: {
    entry: [[2007, 'pin'], [2018, 'rear'], [2021, 'side']],
    middle: [[2007, 'pin'], [2014, 'rear'], [2020, 'underScreen']],
    top: [[2007, 'pin'], [2013, 'home'], [2017, 'rear'], [2018, 'underScreen']],
  },
  port: {
    entry: [[2007, 'mini'], [2010, 'micro'], [2019, 'reversible']],
    middle: [[2007, 'mini'], [2009, 'micro'], [2016, 'reversible']],
    top: [[2007, 'mini'], [2008, 'micro'], [2016, 'reversible']],
  },
  water: {
    entry: [[2007, 'none'], [2019, 'splash']],
    middle: [[2007, 'none'], [2014, 'splash'], [2017, 'ip67'], [2019, 'ip68']],
    top: [[2007, 'none'], [2011, 'splash'], [2014, 'ip67'], [2017, 'ip68']],
  },
  speakers: {
    entry: [[2007, 'mono'], [2024, 'stereo']],
    middle: [[2007, 'mono'], [2018, 'stereo']],
    top: [[2007, 'mono'], [2013, 'stereo'], [2019, 'quad']],
  },
  haptics: {
    entry: [[2007, 'basic']],
    middle: [[2007, 'basic'], [2018, 'precise']],
    top: [[2007, 'basic'], [2016, 'precise']],
  },
  sideKey: {
    entry: [[2007, 'none']],
    middle: [[2007, 'none'], [2009, 'mute'], [2014, 'none']],
    top: [[2007, 'camera'], [2009, 'mute'], [2018, 'action']],
  },
  headphone: {
    entry: [[2007, false], [2009, true], [2026, false]],
    middle: [[2007, true], [2019, false]],
    top: [[2007, true], [2017, false]],
  },
  nfc: {
    entry: [[2007, false], [2020, true]],
    middle: [[2007, false], [2014, true]],
    top: [[2007, false], [2012, true]],
  },
  wireless: {
    entry: [[2007, 0]],
    middle: [[2007, 0], [2020, 15]],
    top: [[2007, 0], [2016, 10], [2018, 15], [2020, 25], [2022, 30], [2024, 50]],
  },
  support: {
    entry: [[2007, 1], [2021, 2], [2024, 3], [2026, 4]],
    middle: [[2007, 1], [2011, 2], [2020, 3], [2023, 4], [2026, 5]],
    top: [[2007, 2], [2011, 3], [2016, 4], [2021, 5], [2023, 7]],
  },
  /**
   * How the lenses stand on the back. The top class keeps them away from the upper left corner,
   * where half the world puts them, and changes its mind every two or three years.
   */
  stand: {
    entry: [[2007, ['single', 'none', 'centre', 0.4]], [2014, ['single', 'circle', 'centre', 0.4]], [2020, ['single', 'squircle', 'right', 0.4]]],
    middle: [[2007, ['single', 'none', 'centre', 0.4]], [2014, ['single', 'squircle', 'centre', 0.4]], [2019, ['row', 'pill', 'centre', 1.4]], [2022, ['diagonal', 'circle', 'centre', 1.4]], [2025, ['column', 'pill', 'right', 1.4]]],
    top: [[2007, ['single', 'circle', 'centre', 0.4]], [2012, ['single', 'squircle', 'right', 0.4]], [2015, ['single', 'circle', 'centre', 0.4]], [2017, ['column', 'pill', 'centre', 1.4]], [2019, ['ring', 'circle', 'centre', 1.5]], [2021, ['scattered', 'islands', 'centre', 1.8]], [2023, ['diagonal', 'squircle', 'right', 1.8]], [2025, ['row', 'step', 'right', 1.8]]],
  },
  logo: {
    entry: [[2007, 'centre'], [2020, 'lower']],
    middle: [[2007, 'lower']],
    top: [[2007, 'lower'], [2019, 'side'], [2023, 'lower']],
  },
  /** Width of the borders, then their height at the top and bottom, in mm. */
  borders: {
    entry: [[2007, [6, 18, 27]], [2008, [5.4, 17, 25]], [2010, [4.6, 15, 21]], [2012, [4, 14.5, 17]], [2015, [3.4, 13, 15]], [2018, [3, 8, 9.5]], [2020, [2.6, 3.4, 6]], [2023, [2.2, 2.8, 4.4]]],
    middle: [[2007, [6, 18, 25]], [2008, [5, 16, 22]], [2009, [4, 14, 18]], [2012, [3.4, 13.5, 16]], [2015, [2.8, 12.5, 14.5]], [2017, [2.6, 7, 9]], [2018, [2.6, 3.2, 6]], [2020, [2.2, 2.2, 2.8]], [2023, [1.8, 1.8, 2]]],
    top: [[2007, [5.5, 17, 24]], [2008, [4.6, 15, 20]], [2009, [3.6, 13, 17]], [2012, [2.9, 12.5, 15]], [2015, [2, 11, 13.5]], [2017, [1.8, 5.4, 5]], [2018, [1.6, 5, 4.2]], [2019, [1.6, 2, 2.4]], [2020, [1.4, 1.8, 2]], [2023, [1.2, 1.3, 1.5]]],
  },
  /** Height of the screen compared with its width. */
  shape: {
    entry: [[2007, 1.4], [2010, 1.5], [2012, 1.67], [2015, 1.78], [2017, 2], [2020, 2.14]],
    middle: [[2007, 1.5], [2010, 1.67], [2013, 1.78], [2017, 2], [2019, 2.14]],
    top: [[2007, 1.5], [2010, 1.67], [2012, 1.78], [2017, 2], [2019, 2.14]],
  },
  contents: {
    entry: [[2007, ['cable', 'charger', 'guide']], [2022, ['cable', 'guide']]],
    middle: [[2007, ['cable', 'charger', 'guide']], [2015, ['cable', 'chargerFast', 'guide']], [2021, ['cable', 'guide']]],
    top: [[2007, ['cable', 'charger', 'guide', 'earphones', 'cloth']], [2014, ['cableBraided', 'chargerFast', 'guide', 'earphones']], [2017, ['cableBraided', 'chargerFast', 'guide', 'letter']], [2021, ['cableBraided', 'guide', 'letter', 'cloth']]],
  },
} satisfies Record<string, Record<Klass, Since<unknown>>>;

/** The rest of the class, as shares of what is usual in the year. */
export const shares: Record<
  'diagonal' | 'thickness' | 'battery' | 'ppi' | 'refresh' | 'brightness' | 'charge',
  Record<Klass, number>
> = {
  diagonal: { entry: 0.93, middle: 1, top: 1.05 },
  thickness: { entry: 1.04, middle: 1, top: 0.95 },
  battery: { entry: 0.9, middle: 1, top: 1.08 },
  ppi: { entry: 0.68, middle: 0.9, top: 1.15 },
  refresh: { entry: 0.8, middle: 1, top: 1.3 },
  brightness: { entry: 0.7, middle: 0.95, top: 1.4 },
  charge: { entry: 0.6, middle: 1, top: 1.6 },
};

/** Millimetres to spare between the parts and the shell. Fitting everything tightly takes a top factory. */
export const spare: Record<Klass, number> = { entry: 0.4, middle: 0.3, top: 0.1 };
