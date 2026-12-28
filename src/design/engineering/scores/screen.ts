import type { PhoneDesign } from '../../types';
import { FULL_SUN, type Sight, SIGHTS, sightIn } from '../glare';
import { along, round, share } from '../maths';
import type { Facts } from '../measure';
import type { Score } from '../types';
import { picture } from '../typical';
import { inline, NBSP, percent, say, thousands } from '../words';
import { type Points, tally } from './tally';

const CUTOUT: Record<PhoneDesign['display']['cutout'], Points> = {
  none: [3, 'No notch and no hole: the picture is whole.'],
  under: [3, 'The front camera hides under the screen, so nothing interrupts the picture.'],
  punchLeft: [-1, 'A small hole in the corner of the picture holds the front camera.'],
  punchCentre: [-1, 'A small hole for the front camera sits at the top of the picture.'],
  punchRight: [-1, 'A small hole for the front camera crowds the corner of the picture.'],
  teardrop: [-2, 'The teardrop notch looks like a cost saving.'],
  pill: [-2, 'The pill takes a bite out of the picture.'],
  smallNotch: [-3, 'The notch still breaks the top edge of the picture.'],
  notch: [-4, 'The wide notch cuts into films and games.'],
};

/** What the front glass does to the picture. */
function surfaceOf(f: Facts): Points | false {
  const { curve } = f.d.display;
  const bent = f.d.body.profile === 'waterfall' ? 1 : curve;
  if (bent > 0.4) return [-4 * bent, 'The curved edges tint the picture and catch reflections.'];
  if (f.glass.id === 'clearCoat') return [4, 'The low-reflection glass keeps black looking black.'];
  if (f.glass.id === 'paperGlass')
    return [-3, 'The paper-feel glass kills glare but softens detail.'];
  if (f.glass.id === 'acrylic')
    return [-9, 'The clear plastic over the screen looks dull, and duller with every scratch.'];
  if (f.glass.id === 'pressFilm')
    return [
      along(f.year, [2007, -11], [2010, -15], [2014, -22]),
      f.year < 2010
        ? 'The press film looks dull, and wants a firm finger.'
        : 'The press film looks dull, and people swipe at it for nothing.',
    ];
  if (f.glass.id === 'sapphire')
    return [-5, 'Sapphire throws back more light than glass, so the picture greys in the sun.'];
  if (f.glass.id === 'shatterproof')
    return [-3, 'The soft top layer collects scratches, and they catch the light.'];
  return false;
}

const IN_THE_SUN: Record<Sight, string> = {
  lost: 'it is lost in full sun',
  hard: 'it can just be made out in full sun',
  fair: 'it can be read in full sun',
  easy: 'it is easy to read in full sun',
};
/** Most phones stop a little short of what people are used to. */
const ORDINARY = 0.95;
/** What the sun leaves of the picture, beside the other phones of the year. */
function sunOf({ d, panel, glass, usual, year }: Facts): string {
  const { brightness: nits } = d.display;
  const sight = sightIn(FULL_SUN, { nits, glass: glass.id, panel: panel.id });
  const theirs = sightIn(FULL_SUN, { nits: usual.brightness * ORDINARY, glass: '', panel: '' });
  const ahead = SIGHTS.indexOf(sight) - SIGHTS.indexOf(theirs);
  const light = nits / usual.brightness;
  const beside =
    ahead > 0
      ? theirs === 'lost'
        ? `, where most phones of ${year} give up`
        : `, which most phones of ${year} cannot claim`
      : ahead < 0
        ? `, which is worse than most phones of ${year}`
        : light >= 1.25
          ? `, ${sight === 'lost' ? 'though' : 'and'} it is brighter than most phones of ${year}`
          : light >= 0.75
            ? `, like most phones of ${year}`
            : `, and it is dimmer than most phones of ${year}`;
  return `At ${thousands(nits)} nits ${IN_THE_SUN[sight]}${beside}.`;
}

export function screenScore(f: Facts): Score {
  const { panel, screen, usual, year, d } = f;
  const { refresh, brightness, cutout } = d.display;
  const look = share(1 - (usual.best.picture - picture(panel)) * 1.7);
  const sharp = screen.ppi / usual.ppi;
  const light = brightness / usual.brightness;
  const smooth = refresh / usual.refresh;
  const extra = screen.front - usual.front;
  const size = `${round(screen.diagonal, 1)}${NBSP}inch`;
  const dots = `${Math.round(screen.ppi)} pixels per inch`;
  const name = inline(panel.name);
  return tally([
    [
      35 * look,
      say(
        look,
        [0.96, `The ${name} is as good as screens get in ${year}.`],
        [
          0.8,
          panel.kind === 'oled'
            ? `The ${name} has true blacks and rich colour.`
            : `The ${name} has clean colour. Black looks a little grey in the dark.`,
        ],
        [0.42, `The ${name} is fine, but better screens have richer colour.`],
        [0, `The ${name} looks pale next to the other phones of ${year}.`],
      ),
    ],
    [
      along(sharp, [0.3, 0], [0.6, 4], [0.85, 8], [1, 11], [1.25, 17]),
      say(
        sharp,
        [1.2, `At ${dots}, it is sharper than almost any phone of ${year}.`],
        [0.85, `At ${dots}, text is as crisp as people expect in ${year}.`],
        [0.6, `Small text looks a little soft, at ${dots}.`],
        [0, `You can pick out the dots, at ${dots}.`],
      ),
    ],
    [along(light, [0.3, 0], [0.6, 3], [1, 7], [1.4, 11], [3, 14]), sunOf(f)],
    [
      along(smooth, [0.5, 0], [0.75, 2], [1, 5], [1.4, 10]),
      usual.refresh <= 61 && refresh <= 60
        ? `It runs at 60${NBSP}Hz, like ${year < 2017 ? 'every phone' : 'nearly every phone'} of ${year}.`
        : say(
            smooth,
            [1.15, `Scrolling at ${refresh}${NBSP}Hz is smoother than most phones of ${year}.`],
            [0.88, `Scrolling is smooth at ${refresh}${NBSP}Hz.`],
            [
              0.7,
              `Scrolling at ${refresh}${NBSP}Hz is smooth, though the best phones of ${year} are smoother.`,
            ],
            [0, `Scrolling at ${refresh}${NBSP}Hz looks jerky beside most phones of ${year}.`],
          ),
    ],
    [
      along(extra, [-0.3, 0], [-0.12, 2], [0, 6], [0.06, 12]) +
        along(screen.diagonal / usual.diagonal, [0.6, -8], [0.85, -2], [1, 0], [1.1, 3], [1.25, 6]),
      extra < -0.1
        ? `Wide borders leave only ${percent(screen.front)} of the front for the ${size} picture.`
        : screen.diagonal < usual.diagonal * 0.82
          ? `The ${size} picture is small for ${year}, though it fills ${percent(screen.front)} of the front.`
          : `The ${size} picture fills ${percent(screen.front)} of the front.`,
    ],
    (cutout !== 'none' || year >= 2018) && CUTOUT[cutout],
    surfaceOf(f),
  ]);
}
