import type { PhoneDesign } from '../../types';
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
  if (f.glass.id === 'sapphire')
    return [-5, 'Sapphire throws back more light than glass, so the picture greys in the sun.'];
  if (f.glass.id === 'shatterproof')
    return [-3, 'The soft top layer collects scratches, and they catch the light.'];
  return false;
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
        [1.2, `At ${dots}, it is sharper than nearly any phone of ${year}.`],
        [0.85, `Text is crisp, at ${dots}.`],
        [0.6, `Small text looks a little soft, at ${dots}.`],
        [0, `You can pick out the dots, at ${dots}.`],
      ),
    ],
    [
      along(light, [0.3, 0], [0.6, 3], [1, 7], [1.4, 11], [3, 14]),
      say(
        light,
        [1.25, `At ${thousands(brightness)} nits it is easy to read in full sun.`],
        [0.75, `At ${thousands(brightness)} nits it can be read outdoors.`],
        [0.45, `At ${thousands(brightness)} nits it is hard to read in sunshine.`],
        [0, `At ${thousands(brightness)} nits it is far dimmer than most phones of ${year}.`],
      ),
    ],
    [
      along(smooth, [0.5, 0], [0.75, 2], [1, 5], [1.4, 10]),
      usual.refresh <= 61 && refresh <= 60
        ? `It runs at 60${NBSP}Hz, like every phone of ${year}.`
        : say(
            smooth,
            [1.15, `Scrolling at ${refresh}${NBSP}Hz is smoother than most phones of ${year}.`],
            [0.88, `Scrolling is smooth at ${refresh}${NBSP}Hz.`],
            [0.7, `At ${refresh}${NBSP}Hz, scrolling is not quite as smooth as its rivals.`],
            [0, `Scrolling at ${refresh}${NBSP}Hz looks jerky next to its rivals.`],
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
