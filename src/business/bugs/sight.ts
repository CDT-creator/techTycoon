import type { Facts } from '../../design/engineering';
import { inline } from '../../design/engineering/words';
import type { BugRow } from './bug';

const oled = (f: Facts) => f.panel.kind === 'oled';
/** A film that feels force, and not a finger. */
const pressed = (f: Facts) => f.glass.id === 'pressFilm';
/** Phones that are dialled on real keys. */
const typed = (f: Facts) => ['keys', 'arrows', 'letters'].includes(f.d.front.button);
const hasLens =
  (...types: Facts['lenses'][number]['type'][]) =>
  (f: Facts) =>
    f.lenses.some((l) => types.includes(l.type));
const moves = (f: Facts) => !/fixed|basic|simple/.test(f.lenses[0]!.name);
const named = (f: Facts, word: string) => f.lenses.some((l) => l.name.includes(word));

/** Bugs of the screen and of the cameras. */
// prettier-ignore
export const sight: BugRow[] = [
  // The screen
  ['autoBright', 'display/light', 1, 'Stays dim', 'It goes dim in a tunnel and stays dim in the daylight after it.'],
  ['proximity', 'display/panel', 2, 'Cheek hangs up', 'The screen stays on during a call, so a cheek can end it.'],
  ['rotate', 'display/shape', 1, 'Turns by itself', 'The picture turns sideways when the phone lies flat on a table.'],
  ['refreshDrop', 'display/sharpness', 1, 'Loses its pace', (f) => `The screen drops from ${f.d.display.refresh}\u00a0Hz to 60 while you scroll, and forgets to go back.`, (f) => f.d.display.refresh > 60],
  ['rainTaps', 'display/glass', 1, 'Rain dials', 'Drops of rain on the glass press keys.', (f) => !pressed(f) && !typed(f)],
  ['filmDrift', 'display/glass', 2, 'Taps go astray', 'By the afternoon every tap lands a little to the left of the pen.', pressed],
  ['filmCold', 'display/glass', 1, 'Stiff in the cold', 'On cold days the film has to be pressed twice, the second time in anger.', pressed],
  ['edgePalm', 'display/shape', 2, 'Palm opens apps', 'The palm of the hand that holds it opens apps at the edge of the screen.', (f) => f.d.display.bezelSide < 2.2],
  ['curveKeys', 'display/shape', 2, 'Curved edge types', 'Fingers that only hold the phone write letters on the curved edge.', (f) => f.d.display.curve > 0.05],
  ['ghostClock', 'display/panel', 1, 'Ghost of a clock', (f) => `A pale ghost of the clock stays on the ${inline(f.panel.name)} screen.`, oled],
  ['greenDark', 'display/light', 1, 'Turns green', 'At its darkest the screen turns green, as if it felt unwell.', (f) => oled(f) && f.year >= 2014],
  ['glowCorners', 'display/panel', 1, 'Glowing corners', 'The corners of the screen glow while the rest is black.', (f) => !oled(f)],
  ['cutoutClock', 'display/shape', 1, 'Clock hides', 'In some apps the clock slides behind the front camera.', (f) => !['none', 'under'].includes(f.d.display.cutout)],
  ['hiddenSquare', 'display/shape', 1, 'Faint square', 'A faint square over the hidden camera shows on every white page.', (f) => f.d.display.cutout === 'under'],
  ['lastRow', 'display/sharpness', 1, 'Missing row', 'The calendar cuts off its last week, because the screen has too few lines for it.', (f) => f.resolution.across < 400],
  ['sunDim', 'display/light', 2, 'Gives up in the sun', 'Full brightness gives up after a minute in the sun.', (f) => f.d.display.brightness > f.usual.brightness * 1.1],
  // The cameras
  ['cameraFreeze', 'optics/lenses', 3, 'Camera freezes', 'The camera app freezes when a call comes in.'],
  ['filmSound', 'optics/lenses', 2, 'Silent films', 'Films lose their sound after ten minutes.'],
  ['pictureReturns', 'optics/lenses', 1, 'Pictures return', 'Pictures that were deleted come back after a restart.'],
  ['lateShutter', 'optics/lenses', 1, 'Late shutter', 'The shutter clicks a second before the picture is taken.', (f) => !moves(f)],
  ['focusHunt', 'optics/lenses', 2, 'Focus wanders', (f) => `In a dark room the ${f.lenses[0]!.name} camera hunts for something to focus on, and settles for the wall.`, moves],
  ['zoomJump', 'optics/lenses', 1, 'Zoom jumps', 'The picture jumps when the zoom passes from one lens to the next.', hasLens('tele', 'periscope')],
  ['wideColour', 'optics/lenses', 1, 'Two shades of blue', 'The ultrawide and the main camera do not agree on the colour of the sky.', hasLens('ultrawide')],
  ['closeWrong', 'optics/lenses', 1, 'Wrong lens', 'Close to a flower it changes to the close-up lens, and back, and to it again.', hasLens('macro')],
  ['earsGone', 'optics/lenses', 1, 'Ears go missing', 'Portraits blur the background, and with it an ear.', hasLens('depth', 'tele')],
  ['greyMono', 'optics/lenses', 1, 'Grey pictures', 'Now and then a colour picture is saved from the black and white lens.', hasLens('mono')],
  ['flashLate', 'optics/front', 1, 'Late flash', 'The flash goes off just after the picture.', (f) => f.d.camera.flash !== 'none'],
  ['xenonWhistle', 'optics/front', 1, 'Whistles', 'The flash charges itself with a whistle that only children and dogs can hear.', (f) => f.d.camera.flash === 'xenon'],
  ['coverHangsUp', 'optics/housing', 2, 'Cover hangs up', 'Sliding the cover shut also ends the call.', (f) => f.d.camera.housing === 'slider'],
  ['slowSave', 'optics/lenses', 1, 'Slow to save', (f) => `A picture of ${f.lenses[0]!.megapixels}\u00a0MP takes four seconds to save, and the next one has to wait.`, (f) => f.lenses[0]!.megapixels >= 40],
  ['irisSticks', 'optics/lenses', 2, 'Iris sticks', 'The moving iris sticks half open in the cold.', (f) => named(f, 'iris')],
  ['steadyTick', 'optics/lenses', 1, 'Ticking films', 'Every film has a faint tick in it, from the lens that keeps itself steady.', (f) => named(f, 'steady')],
  ['mirrorFace', 'optics/front', 1, 'Faces the wrong way', 'The front camera saves faces the wrong way round, and nobody knows themselves.', (f) => f.selfie.megapixels > 0],
  ['pocketShots', 'features/keys', 1, 'Pocket pictures', 'The camera key takes long films of the inside of a pocket.', (f) => ['camera', 'both'].includes(f.d.details.sideKey)],
];
