import { isOut } from '../../days';
import { round, up } from '../maths';
import { measure } from '../measure';
import { choice } from '../parts';
import { bestLens, fillers } from '../scores/camera';
import { rocks } from '../scores/hand';
import { strainOf } from '../scores/speed';
import { inline, lensName, mm, NBSP, thousands } from '../words';
import { fix, set } from './change';
import { crispFrom, everydayLens, keepLenses } from './remedies';
import { borders, cameraFits, type Check, problem, selfieBorder } from './rules';

/** Everything about the screen and the cameras. */
export const sightAdvice: Check[] = [
  (f) => {
    const target = crispFrom(f);
    if (!target || strainOf(f) < 1.5 || f.resolution.across <= target.across) return false;
    return problem(
      'tip',
      'display',
      'Too many pixels for the chip',
      `The ${f.chip.name} cannot fill ${thousands(f.resolution.across)} lines at ${f.d.display.refresh}${NBSP}Hz in games.`,
      fix(`Use ${inline(target.name)}`, set('display', { resolution: target.id })),
    );
  },
  (f) => {
    if (f.screen.ppi >= f.usual.ppi * 0.56) return false;
    const target = crispFrom(f);
    return problem(
      'warn',
      'display',
      'Small text looks jagged',
      `The picture has ${Math.round(f.screen.ppi)} pixels per inch. Most phones of ${f.year} have about ${Math.round(f.usual.ppi)}.`,
      !!target && fix(`Use ${inline(target.name)}`, set('display', { resolution: target.id })),
    );
  },
  (f) => {
    const { brightness } = f.d.display;
    const { maxBrightness } = f.panel;
    if (brightness >= f.usual.brightness * 0.3) return false;
    return problem(
      'warn',
      'display',
      'It is hard to read outdoors',
      `${thousands(brightness)} nits is dim. Most phones of ${f.year} reach about ${thousands(round(f.usual.brightness, -1))}.`,
      maxBrightness >= f.usual.brightness * 0.3 &&
        maxBrightness > brightness &&
        fix(
          `Set it to ${thousands(Math.min(maxBrightness, round(f.usual.brightness, -1)))} nits`,
          set('display', { brightness: Math.min(maxBrightness, round(f.usual.brightness, -1)) }),
        ),
    );
  },
  (f) => {
    const { bezelBottom, bezelTop } = f.d.display;
    const even = Math.max(bezelTop, borders(f).bezelBottom);
    if (f.year < 2019 || f.d.front.button !== 'none' || bezelBottom <= even + 1) return false;
    if (bezelTop < selfieBorder(f)) return false;
    return problem(
      'tip',
      'display',
      'The lower border stands out',
      `It is ${mm(bezelBottom)}, and the top is ${mm(bezelTop)}.`,
      fix(`Make it ${mm(even)}`, set('display', { bezelBottom: even })),
    );
  },
  (f) =>
    f.d.display.curve > 0.7 &&
    f.d.body.profile !== 'waterfall' &&
    problem(
      'tip',
      'display',
      'The edges are easy to touch by mistake',
      'The picture runs so far down the sides that fingers rest on it.',
      fix('Curve it less', set('display', { curve: 0.4 })),
    ),
  (f) => {
    const { cutout } = f.d.display;
    return (
      cutout !== 'none' &&
      !f.selfie.megapixels &&
      !f.d.inside.unlock.startsWith('face') &&
      problem(
        'tip',
        'display',
        'The cutout is empty',
        'There is no front camera or face scanner to put in it.',
        fix('Remove the cutout', set('display', { cutout: 'none' })),
      )
    );
  },
  (f) => {
    if (f.lenses.some((l) => l.type === 'wide')) return false;
    const lens = everydayLens(f);
    return problem(
      'warn',
      'camera',
      'There is no everyday camera',
      'Every lens here has a special job. People need one for ordinary photos.',
      fix(`Swap in the ${lens.name} camera`, (d) =>
        set('camera', { lenses: [lens.id, ...d.camera.lenses.slice(1)] })(d),
      ),
    );
  },
  (f) => {
    const main = bestLens(f, 'wide');
    if (!main || f.lenses[0]!.type === 'wide') return false;
    return problem(
      'tip',
      'camera',
      'The main camera is not first',
      `The ${lensName(f.lenses[0]!)} sits in the main position.`,
      fix(`Put the ${main.name} first`, (d) => {
        const others = [...d.camera.lenses];
        others.splice(others.indexOf(main.id), 1);
        return set('camera', { lenses: [main.id, ...others] })(d);
      }),
    );
  },
  (f) => {
    const twins = f.lenses.map((l, i) =>
      f.lenses.some((m, j) => j < i && m.type === l.type && Math.abs(m.zoom / l.zoom - 1) < 0.35),
    );
    const first = f.lenses[twins.indexOf(true)];
    return (
      !!first &&
      problem(
        'tip',
        'camera',
        'Two lenses do the same job',
        `The ${lensName(first)} covers what another lens already does.`,
        fix(
          'Keep only one',
          keepLenses((i) => !twins[i]),
        ),
      )
    );
  },
  (f) => {
    const spare = fillers(f).filter((l) => l !== f.lenses[0]);
    return (
      spare.length > 0 &&
      problem(
        'tip',
        'camera',
        'One lens adds almost nothing',
        `The ${lensName(spare[0]!)} is there to raise the count, and reviewers will say so.`,
        fix(
          'Remove it',
          keepLenses((i) => i === 0 || !spare.includes(f.lenses[i]!)),
        ),
      )
    );
  },
  (f) => {
    if (f.d.camera.arrangement !== 'single' || f.lenses.length < 2) return false;
    const next = (['column', 'row'] as const).find(
      (arrangement) =>
        isOut(choice('arrangement', arrangement), f.d) &&
        cameraFits(measure(set('camera', { arrangement })(f.d))),
    );
    return problem(
      'warn',
      'camera',
      'Only one lens has a place',
      `The camera layout is for a single lens and this phone has ${f.lenses.length}.`,
      next
        ? fix(
            next === 'column' ? 'Stack them' : 'Put them side by side',
            set('camera', { arrangement: next }),
          )
        : fix(
            'Keep only the main lens',
            keepLenses((i) => i === 0),
          ),
    );
  },
  (f) => {
    const least = Math.max(0, up(f.lensReach - f.body.thickness));
    if (f.body.bump < least + 1.5) return false;
    return problem(
      'tip',
      'camera',
      'The bump is taller than it needs to be',
      least > 0
        ? `The lenses need ${mm(least)}, and the bump is ${mm(f.body.bump)}.`
        : `The lenses fit inside the body, and the bump is ${mm(f.body.bump)}.`,
      fix(`Lower it to ${mm(least + 0.3)}`, set('camera', { bump: round(least + 0.3, 1) })),
    );
  },
  (f) =>
    rocks(f) &&
    f.body.bump >= 2.8 &&
    problem(
      'tip',
      'camera',
      'It rocks on a table',
      `The ${mm(f.body.bump)} bump is on one side, so the phone tips when you tap it.`,
      fix('Centre the camera', set('camera', { place: 'centre' })),
    ),
  (f) =>
    f.d.camera.flash === 'none' &&
    f.year >= 2010 &&
    problem(
      'tip',
      'camera',
      'There is no flash',
      'It also means there is no torch, which people use every day.',
      fix('Add a flash', set('camera', { flash: 'single' })),
    ),
];
