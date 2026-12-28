import type {
  BackPattern,
  BoxArt,
  BoxDesign,
  BoxPattern,
  BoxStyle,
  CameraArrangement,
  CameraHousing,
  CameraPlace,
  Cutout,
  Finish,
  FrameProfile,
  FrontButton,
  Grille,
  LogoFinish,
  LogoPlace,
  PhoneDesign,
  Port,
  SideKey,
  Unlock,
  Wallpaper,
} from '../types';
import { arriving, type When } from '../days';
import type { FallKind } from './prices';
import type { Option } from './types';

/** Every value a design can hold for each group. An entry is required for each one. */
interface Values {
  profile: FrameProfile;
  finish: Finish;
  pattern: BackPattern;
  cutout: Cutout;
  frontButton: FrontButton;
  arrangement: CameraArrangement;
  housing: CameraHousing;
  cameraPlace: CameraPlace;
  flash: PhoneDesign['camera']['flash'];
  port: Port;
  grille: Grille;
  sideKey: SideKey;
  unlock: Unlock;
  speakers: PhoneDesign['inside']['speakers'];
  haptics: PhoneDesign['inside']['haptics'];
  water: PhoneDesign['inside']['water'];
  logoPlace: LogoPlace;
  logoFinish: LogoFinish;
  wallpaper: Wallpaper;
  boxStyle: BoxStyle;
  boxArt: BoxArt;
  boxPattern: BoxPattern;
  boxPrint: BoxDesign['print'];
  tray: BoxDesign['tray'];
  seal: BoxDesign['seal'];
}
export type ChoiceGroup = keyof Values;

type Entry = [name: string, arrives: When, cost: number, blurb: string];

// prettier-ignore
const entries: { [G in ChoiceGroup]: Record<Values[G], Entry> } = {
  profile: {
    round: ['Rounded', 2007, 0.6, 'Sits softly in the hand. Harder to stand up or grip when wet.'],
    flat: ['Flat', 2007, 0.8, 'Square sides that are easy to hold and stand up by themselves. Edges press into your palm.'],
    chamfer: ['Cut edges', '2009-03-30', 1.8, 'A bright bevel on both faces that reviewers notice. The cut edge shows wear first.'],
    bevel: ['Tapered back', '2008-05-19', 1.2, 'Slopes in at the back, so it feels thinner. Leaves less room for the battery.'],
    waterfall: ['Waterfall', '2014-10-23', 3.4, 'Both faces flow over the sides, and reviewers stare. Fragile, and easy to touch by mistake.'],
  },
  finish: {
    satin: ['Satin', 2007, 0.5, 'A soft sheen that hides most fingerprints. Neither dull nor bright.'],
    matte: ['Matte', 2007, 0.4, 'No glare and no smudges. Dark colours can look flat.'],
    gloss: ['Gloss', 2007, 0.3, 'Deep, bright colour. Shows every fingerprint.'],
    brushed: ['Brushed', 2007, 0.9, 'Fine lines that catch the light. Scratches across the grain stand out.'],
    polished: ['Polished', 2007, 1.4, 'A mirror. Beautiful for a minute, then it needs a wipe.'],
  },
  pattern: {
    solid: ['Plain', 2007, 0, 'One clean colour. The material has to do the work.'],
    twotone: ['Two-tone', '2007-09-10', 0.4, 'A clear split between two colours. Costs a second paint step.'],
    stripe: ['Racing stripe', '2007-03-05', 0.3, 'One bold band down the back. Looks quick, not formal.'],
    pinstripe: ['Pinstripe', '2008-06-16', 0.4, 'Thin, even lines, like a good suit. Hard to see from a distance.'],
    grid: ['Grid', '2010-03-08', 0.4, 'Neat squares with a technical feel. Any misprint is easy to spot.'],
    dots: ['Dots', '2010-04-12', 0.4, 'Rows of small dots that fade out. Friendly, a little retro.'],
    waves: ['Waves', '2012-03-12', 0.5, 'Flowing lines that follow the body. Busy next to a large camera.'],
    facets: ['Facets', '2013-05-27', 0.9, 'Angled shapes that flash as you turn it. Best with a glossy finish.'],
    gradient: ['Fade', '2017-08-07', 0.6, 'One colour melts into another. Some will find it dated in a few years.'],
    aurora: ['Northern lights', '2018-09-10', 1.1, 'Soft bands of colour that seem to move. Costs an extra film layer.'],
    terrazzo: ['Terrazzo', '2019-08-05', 0.8, 'Scattered chips, like a stone floor. Every phone comes out different.'],
    circuit: ['Circuit', '2020-07-13', 0.7, 'Fine traces, like the board inside. Fans love it, others see clutter.'],
  },
  cutout: {
    none: ['No cutout', 2007, 0, 'An unbroken screen. The camera needs space in the border instead.'],
    notch: ['Wide notch', '2017-11-03', 1.5, 'Room for face unlock and a good speaker. Cuts into films and games.'],
    smallNotch: ['Small notch', '2021-09-24', 1.6, 'A narrower notch gives back some screen. Still breaks the top edge.'],
    teardrop: ['Teardrop', '2018-08-15', 0.8, 'One small dip for the camera. Cheap to cut, and looks it.'],
    punchLeft: ['Hole, left', '2018-12-21', 1.2, 'Tucks the camera into the corner. Pushes the clock along.'],
    punchCentre: ['Hole, centre', '2019-08-23', 1.2, 'Even and tidy, and you look straight at the lens. Sits in the middle of films.'],
    punchRight: ['Hole, right', '2019-03-08', 1.2, 'Leaves the left clear for the clock. Crowds the battery icon.'],
    pill: ['Pill', '2022-09-16', 2.6, 'Fits several sensors and can show live updates. Takes a bite out of the picture.'],
    under: ['Under the screen', '2020-09-10', 7, 'Nothing in the way at all. Selfies come out softer.'],
  },
  frontButton: {
    round: ['Round button', 2007, 0.9, 'One press always takes you home. Needs a tall lower border.'],
    keys: ['Call keys', 2007, 1.2, 'Real buttons for calls and menus. Takes space from the screen.'],
    arrows: ['Arrow ring', 2007, 1.5, 'Up, down, left, right and press, gloves on. One step at a time, however long the list.'],
    letters: ['Full keyboard', 2007, 3.4, 'A key for every letter, for people who write all day. A third of the front is gone.'],
    trackball: ['Trackball', 2007, 1.8, 'Precise pointing on a small screen. Collects dirt and stops rolling.'],
    pill: ['Pill button', '2010-02-01', 0.9, 'A slim home button that saves some height. Easy to miss without looking.'],
    touch: ['Touch keys', '2009-03-02', 0.6, 'Flat, lit symbols with nothing to wear out. Easy to press by accident.'],
    none: ['No button', '2011-09-29', 0, 'All screen and simple to seal. A swipe has to do the work of a button.'],
  },
  arrangement: {
    single: ['Single', 2007, 0, 'One lens and a clear message. No zoom to boast about.'],
    row: ['Side by side', '2011-06-24', 0.2, 'Lenses in a line across. Easy to block with a finger.'],
    column: ['Stacked', '2014-03-25', 0.2, 'One above another down the side. Leaves the battery its width.'],
    square: ['Square', '2018-10-16', 0.3, 'Up to four lenses in a tidy block. Sits in a corner, so the phone rocks on a table.'],
    triangle: ['Triangle', '2019-09-20', 0.3, 'Three lenses close together, so zoom feels smooth. Best with exactly three.'],
    diagonal: ['Diagonal', '2021-09-24', 0.3, 'Lenses on a slant, from one corner to the other. Fresh, and wastes a little space.'],
    ring: ['Ring', '2019-09-26', 0.5, 'Lenses around a centre, like a watch face. Needs a large round housing.'],
    bar: ['Across the back', '2015-10-26', 0.4, 'Runs from edge to edge, so the phone never rocks. Takes height from the battery.'],
    scattered: ['Free placing', '2020-05-15', 0.4, 'Each lens has its own spot. Harder to assemble and to clean.'],
  },
  housing: {
    none: ['No housing', 2007, 0, 'Lenses sit straight in the back. Clean, but nothing protects them.'],
    slider: ['Sliding cover', 2007, 1.6, 'Slide it open and the camera is ready, the lens still clean. Grit finds its way into the rail.'],
    circle: ['Circle', 2007, 0.9, 'A round plate, like a proper camera. Large ones dominate the back.'],
    squircle: ['Rounded square', '2010-05-10', 0.8, 'Protects up to four lenses. A familiar shape.'],
    pill: ['Pill', '2014-11-10', 0.7, 'A slim capsule for two or three lenses. Little room for a large sensor.'],
    bar: ['Bar', '2015-10-26', 1.5, 'A full-width shelf that rests on your finger. Makes cases bulky.'],
    step: ['Raised corner', '2021-01-29', 1.8, 'Grows out of the frame in one piece. Costly to machine.'],
    islands: ['Separate rings', '2020-05-15', 1.1, 'Each lens stands alone. Light and neat, but dust gathers between them.'],
  },
  cameraPlace: {
    left: ['Left', 2007, 0, 'Clear of your fingers when held upright. Rocks on a table once the bump is tall.'],
    centre: ['Centre', 2007, 0, 'Balanced to look at, and the phone lies still on a table. Crowds a logo in the middle.'],
    right: ['Right', 2007, 0, 'Suits left-handed users. Others may cover it with a finger.'],
  },
  flash: {
    none: ['No flash', 2007, 0, 'Saves a little. No torch, and dark photos stay dark.'],
    xenon: ['Xenon', 2007, 2.4, 'A real flash, as on a camera: it stops a dance across the room. Bulky, and no use as a torch.'],
    single: ['Single', 2007, 0.3, 'Lights a face across a table. Makes skin look pale.'],
    dual: ['Two-tone', '2013-09-20', 0.7, 'Mixes warm and cool light for natural skin. Slightly more to fit.'],
    ring: ['Ring light', '2018-11-12', 1.8, 'Soft, even light around the lens. Uses space and battery.'],
  },
  port: {
    barrel: ['Round charger', 2007, 0.3, 'Cheap and hard to break. Carries little power, and no data.'],
    mini: ['Mini plug', 2007, 0.6, 'Charging and data through one plug. Thick, and slow to fill a battery.'],
    micro: ['Micro plug', '2008-01-14', 0.6, 'Thin and cheap. Only fits one way up, and wears out.'],
    magnetic: ['Magnetic pins', '2013-07-24', 1.6, 'Snaps on and pulls off safely. Buyers need your special cable.'],
    reversible: ['Two-way plug', '2015-05-19', 1, 'Fits either way up, for fast data and quick charging. Costs a little more.'],
    none: ['No port', '2019-10-21', 0, 'Nothing for water or dust to enter. Wireless charging only.'],
  },
  grille: {
    slots: ['Slots', 2007, 0.1, 'Two long openings. Loud, but they let in dust.'],
    dots: ['Drilled holes', 2007, 0.3, 'A neat row of round holes. Slow to drill, easy to like.'],
    mesh: ['Metal mesh', 2007, 0.4, 'Keeps dust out of the speaker. Muffles the sound a touch.'],
    single: ['One wide opening', '2010-08-16', 0.1, 'Clean and simple to make. Pocket fluff collects in it.'],
  },
  sideKey: {
    none: ['Volume and power only', 2007, 0, 'The fewest parts and the cleanest sides. No shortcuts.'],
    mute: ['Mute switch', 2007, 0.4, 'Silent with one flick, without looking. One more part to seal.'],
    camera: ['Camera key', 2007, 0.6, 'Half-press to focus, press to shoot. Takes room inside the frame.'],
    action: ['Action key', '2017-05-15', 0.5, 'Does whatever the owner chooses. Many never set it up.'],
    both: ['Action and camera keys', '2024-09-20', 1.2, 'A shortcut on one side and a shutter on the other. Easy to press by mistake.'],
  },
  unlock: {
    pin: ['Code only', 2007, 0, 'Free and dependable. Slow, and people pick 1234.'],
    home: ['Fingerprint, home button', '2013-09-20', 3.2, 'Quick and easy to find by feel. Needs a button on the front.'],
    rear: ['Fingerprint, back', '2014-02-17', 1.8, 'Your finger already rests there. No use when the phone lies flat.'],
    side: ['Fingerprint, power key', '2015-10-01', 1.6, 'One press wakes and unlocks. Cheap, but small and awkward left-handed.'],
    face: ['Face scan', '2017-11-03', 13, 'Just look at it. Expensive, and needs space above the screen.'],
    underScreen: ['Fingerprint, under screen', '2018-02-01', 4.5, 'Hidden until you need it. Needs an OLED, because the light of an LCD is in the way.'],
    faceAndUnder: ['Face and fingerprint', '2020-02-24', 17, 'Works with gloves or with a mask. The dearest way to open a phone.'],
  },
  speakers: {
    mono: ['One speaker', 2007, 1.5, 'Fine for ringing and calls. Easy to cover with a hand.'],
    loud: ['Loud ringer', 2007, 2.1, 'Heard across a building site. Takes twice the room, and music comes out shouting.'],
    stereo: ['Stereo pair', '2012-02-06', 3, 'Sound from both ends for films and games. Takes space at the top.'],
    quad: ['Four speakers', '2019-06-24', 6, 'Full sound with some bass. Eats into the battery.'],
  },
  haptics: {
    none: ['None', 2007, 0, 'Saves space and money. Silent mode means missed calls.'],
    basic: ['Simple buzz', 2007, 0.7, 'You will notice a call. Feels rattly when typing.'],
    precise: ['Precise taps', '2015-09-25', 2.4, 'Crisp clicks that make glass feel like keys. A larger, dearer motor.'],
  },
  water: {
    none: ['No protection', 2007, 0, 'Cheapest to build and to repair. Keep it away from the sink.'],
    splash: ['Splashproof', '2010-11-03', 0.5, 'Rain and spills are fine. A bath is not.'],
    ip67: ['Waterproof, IP67', '2013-06-21', 1.6, 'Survives half an hour in a metre of water. Glue makes repairs harder.'],
    ip68: ['Waterproof, IP68', '2014-09-19', 2.6, 'Safe at the bottom of a pool. Every opening needs its own seal.'],
  },
  logoPlace: {
    centre: ['Centre', 2007, 0, 'Impossible to miss. Leaves room for little else.'],
    upper: ['Upper', 2007, 0, 'Visible while someone holds the phone. Can crowd the camera.'],
    lower: ['Lower', 2007, 0, 'Quiet and balanced. Usually hidden by a hand.'],
    side: ['Corner', 2007, 0, 'Small and confident. Few people will notice it.'],
    none: ['No logo', 2007, 0, 'As plain as can be. Nobody learns who made it.'],
  },
  logoFinish: {
    print: ['Printed', 2007, 0.05, 'Any colour, almost free. Rubs away in time.'],
    foil: ['Foil', '2007-07-09', 0.25, 'Thin metal film with a soft shine. Can lift at the edges.'],
    engraved: ['Engraved', 2007, 0.6, 'Cut into the surface, so it lasts. Subtle in low light.'],
    mirror: ['Mirror', 2007, 0.9, 'A polished metal inlay. Catches the light, and fingerprints.'],
    glow: ['Lit', '2015-06-29', 2.4, 'Glows when a message arrives. Costs power and space.'],
  },
  wallpaper: {
    dunes: ['Dunes', 2007, 0, 'Soft hills in the evening. Calm behind icons.'],
    ribbon: ['Ribbon', 2007, 0, 'One folded band of colour. Shows off contrast.'],
    bloom: ['Bloom', 2007, 0, 'Large petals from the lower edge. Bright and friendly.'],
    orbit: ['Orbit', 2007, 0, 'Circles around a planet. Best on dark, deep blacks.'],
    paper: ['Cut paper', 2007, 0, 'Layered sheets with small shadows. Warm and simple.'],
    peaks: ['Peaks', 2007, 0, 'Sharp mountains in flat colour. Makes good use of detail.'],
    prism: ['Prism', '2007-12-03', 0, 'Split light in bright bands. Tests the colour of a screen.'],
    ink: ['Ink', '2007-10-22', 0, 'Colour spreading in water. Different in every corner.'],
    lagoon: ['Lagoon', '2007-06-18', 0, 'Shallow water from above. Restful, with fine detail.'],
    grid: ['Grid', 2007, 0, 'Neat tiles in close shades. Orderly, and easy to look past.'],
    halo: ['Halo', 2007, 0, 'A single ring of light. Frames a centred camera well.'],
    plain: ['Plain', 2007, 0, 'One colour. Nothing competes with the icons.'],
  },
  boxStyle: {
    lid: ['Lift-off lid', 2007, 0.9, 'Slides up slowly and feels special. Two parts, so it costs more than a sleeve.'],
    sleeve: ['Sleeve', 2007, 0.5, 'A printed cover over a plain tray. Cheap to restyle, easy to scuff.'],
    drawer: ['Drawer', '2008-09-29', 1.4, 'Pull a ribbon and the phone slides out. Needs a stiffer, heavier box.'],
    magnetic: ['Magnetic flap', '2011-11-28', 2.5, 'Closes with a soft click, and people keep it. Heavy and dear to ship.'],
    tube: ['Tube', '2010-11-15', 1.8, 'Nothing else on the shelf looks like it. Wastes space in a lorry.'],
    slim: ['Slim', '2020-10-23', 0.4, 'Half the height, so twice as many fit in a lorry. No room for a charger.'],
  },
  boxArt: {
    device: ['The phone', 2007, 0.1, 'A large picture of what is inside. Clear to everyone.'],
    pair: ['Front and back', 2007, 0.1, 'Shows the screen and the design together. A busier lid.'],
    logo: ['Logo', 2007, 0.05, 'Just your mark. Works once people know it.'],
    pattern: ['Pattern', 2007, 0.1, 'Decorates the whole lid. Says little about the phone.'],
    wordmark: ['Name', 2007, 0.05, 'The product name in large letters. Bold, and easy to find on a shelf.'],
    blank: ['Blank', 2007, 0, 'Nothing at all. Brave, and confusing in a shop.'],
  },
  boxPattern: {
    none: ['None', 2007, 0, 'Flat colour and a clean surface.'],
    lines: ['Lines', 2007, 0.05, 'Fine stripes that lead the eye. Shows bad printing.'],
    dots: ['Dots', 2007, 0.05, 'Cheerful and even. Can look like gift wrap.'],
    waves: ['Waves', 2007, 0.05, 'Soft curves across the lid. Relaxed, less precise.'],
    blocks: ['Blocks', 2007, 0.05, 'Large shapes in two colours. Loud from across the shop.'],
    rays: ['Rays', '2007-03-26', 0.05, 'Beams from the centre put the focus on the logo. Strong stuff in bright colours.'],
    contour: ['Contour lines', '2007-09-24', 0.05, 'Like a map of hills. Rewards a closer look.'],
  },
  boxPrint: {
    flat: ['Ink only', 2007, 0, 'Clean and cheap. Nothing to feel.'],
    foil: ['Foil stamp', 2007, 0.4, 'Real metal shine on the logo and name. Harder to recycle.'],
    emboss: ['Raised', 2007, 0.5, 'Pressed up so you can feel it. Hard to see on dark card.'],
    spotGloss: ['Spot gloss', '2007-08-06', 0.35, 'Shiny ink on a matte lid. Shows best on dark colours.'],
  },
  tray: {
    pulp: ['Moulded pulp', 2007, 0.1, 'Made from old paper and fully recyclable. Looks rough next to a fine phone.'],
    card: ['Folded card', 2007, 0.2, 'Neat, light and easy to recycle. Holds less firmly than foam.'],
    foam: ['Foam', 2007, 0.35, 'Cut to fit and protects best. Cannot be recycled.'],
    velvet: ['Velvet', '2007-05-14', 1.5, 'Like a jewellery box. Costly, and it sheds a little.'],
  },
  seal: {
    none: ['None', 2007, 0, 'Opens at once with no waste. Buyers cannot tell if it is new.'],
    sticker: ['Round sticker', 2007, 0.05, 'Proof that nobody opened it. Can tear the card.'],
    band: ['Paper band', '2007-11-05', 0.1, 'Slides off in one piece and carries a message. Rips in rough shipping.'],
    wrap: ['Clear wrap', 2007, 0.06, 'Keeps dust and rain off. Plastic that goes straight in the bin.'],
  },
};

/** How the prices of a group fall. Shapes and looks follow the body, and the box stays as it is. */
const FALLS: Partial<Record<ChoiceGroup, FallKind>> = {
  cutout: 'screen',
  arrangement: 'camera',
  housing: 'camera',
  flash: 'camera',
  port: 'small',
  unlock: 'small',
  speakers: 'small',
  haptics: 'small',
  water: 'small',
};
const fallOf = (group: ChoiceGroup): FallKind =>
  FALLS[group] ?? (/^(box|tray|seal)/.test(group) ? 'box' : 'body');

const toList = (group: ChoiceGroup): Option[] =>
  Object.entries<Entry>(entries[group]).map(([id, [name, arrives, cost, blurb]]) => ({
    id,
    key: `${group}/${id}`,
    name,
    blurb,
    ...arriving(arrives),
    cost,
    fall: fallOf(group),
  }));

export const choices = Object.fromEntries(
  (Object.keys(entries) as ChoiceGroup[]).map((group) => [group, toList(group)]),
) as Record<ChoiceGroup, Option[]>;
