import { catalog, pick } from '../../catalog';
import type { Lens } from '../../catalog/types';
import { limits, measure, typical } from '../../engineering';
import { FULL_SUN, type Sight, sightIn } from '../../engineering/glare';
import type { PhoneDesign } from '../../types';
import { template } from '../build';
import { type Klass, klasses, shares } from '../usual';
import {
  capital,
  type Change,
  counted,
  highest,
  type Idea,
  inYear,
  most,
  NAMES,
  on,
  small,
} from './ideas';

/** Lines across that look as sharp on this screen as they do on a class of phone. */
function linesFor(d: PhoneDesign, sharpness: number): string {
  const wanted = (typical(d.year).ppi * sharpness * measure(d).screen.width) / 25.4;
  const sizes = inYear(catalog.resolutions, d.year).toSorted((a, b) => a.across - b.across);
  return (sizes.find((r) => r.across >= wanted) ?? sizes.at(-1)!).id;
}

const ON_A_BEACH: Record<Sight, string> = {
  lost: 'and the sun still wins',
  hard: 'so you can just make it out on a beach',
  fair: 'so it can be read on a beach',
  easy: 'so it can be read on a beach',
};

/** The screen itself. Borders and cutout belong to the front, which stays as it is. */
export function display(d: PhoneDesign): Idea[] {
  const { year } = d;
  const lit =
    (panelId: string, sharpness: number, refresh: number, nits: number, glass: string): Change =>
    (p) => {
      const panel = pick(catalog.panels, panelId);
      return {
        ...p,
        display: {
          ...p.display,
          panel: panel.id,
          resolution: linesFor(p, sharpness),
          refresh: highest(catalog.refresh, year, Math.min(refresh, panel.maxRefresh)),
          brightness: on(Math.min(nits, panel.maxBrightness), limits.brightness),
          glass,
        },
      };
    };
  const usual = typical(year);
  const blurbs: Record<Klass, string> = {
    entry: 'Cheap and easy on the battery, but plain to look at.',
    middle: 'Clear indoors and in the shade, for a fair share of the money.',
    top: 'The picture that people turn round for. It costs money and hours.',
  };
  const classes = klasses.map((klass) => {
    const { panel, refresh, brightness, glass } = template(year, klass).display;
    const { name } = pick(catalog.panels, panel);
    const lines = pick(catalog.resolutions, linesFor(d, shares.ppi[klass])).across;
    return {
      id: klass,
      name: NAMES[klass],
      blurb: `${name} with ${counted(lines)} lines and ${counted(brightness)} nits. ${blurbs[klass]}`,
      change: lit(panel, shares.ppi[klass], refresh, brightness, glass),
    };
  });
  const { glass } = template(year, 'middle').display;
  const panels = inYear(catalog.panels, year);
  // The dearest panels are frugal too, but this answer is for people who want to save.
  const frugal = most(
    panels.filter((p) => p.maxBrightness >= usual.brightness * 0.45),
    (p) => -p.power - p.cost / 200,
  );
  const bright = most(panels, (p) => p.maxBrightness - p.cost);
  const sunny = sightIn(FULL_SUN, { nits: bright.maxBrightness, glass, panel: bright.id });
  return [
    ...classes,
    {
      id: 'frugal',
      name: 'Easy on the battery',
      blurb: 'Dimmer, calmer and less sharp, so the battery lasts longer. Nobody will gasp at it.',
      change: lit(frugal.id, 0.7, 60, usual.brightness * 0.75, glass),
    },
    ...(bright.maxBrightness > template(year, 'top').display.brightness * 1.25
      ? [
          {
            id: 'bright',
            name: 'Made for sunshine',
            blurb: `As bright as a screen gets this year, ${ON_A_BEACH[sunny]}. It costs hours.`,
            change: lit(bright.id, 0.9, usual.refresh, Infinity, glass),
          },
        ]
      : []),
  ];
}

/** Rear lenses, how they stand, and the front camera. */
export function optics(d: PhoneDesign): Idea[] {
  const { year } = d;
  const fitted =
    (camera: Partial<PhoneDesign['camera']>, selfie: string): Change =>
    (p) => {
      const next = { ...p, camera: { ...p.camera, ...camera }, front: { ...p.front, selfie } };
      const { lensReach, body } = measure(next);
      const least = Math.max(0.4, camera.bump ?? 0.4, lensReach - body.thickness + 0.1);
      return { ...next, camera: { ...next.camera, bump: on(Math.min(4.6, least), limits.bump) } };
    };
  const lens = (id: string) => pick(catalog.lenses, id);
  const listed = (ids: string[]) => ids.map((id) => small(lens(id).name)).join(', ');
  const classes = klasses.map((klass) => {
    const { camera, front } = template(year, klass);
    const { lenses, arrangement, housing, place, bump, flash } = camera;
    const main = lens(lenses[0]!);
    return {
      id: klass,
      name: NAMES[klass],
      blurb:
        lenses.length > 1
          ? `${capital(listed(lenses))}. ${main.blurb}`
          : `${main.name}. ${main.blurb}`,
      change: fitted({ lenses, arrangement, housing, place, bump, flash }, front.selfie),
    };
  });
  const single = { arrangement: 'single', place: 'centre', bump: 0.4 } as const;
  const wides = inYear(catalog.lenses, year).filter((l) => l.type === 'wide');
  const best = (list: Lens[], deepest: number) =>
    most(
      list.filter((l) => l.depth <= deepest),
      (l) => l.quality,
    );
  const night = best(wides, 11);
  const long = inYear(catalog.lenses, year).filter((l) => l.type === 'periscope');
  const top = template(year, 'top').camera;
  const { arrangement, housing, place, bump, flash } = top;
  const stand = { arrangement, housing, place, bump, flash };
  const { front } = template(year, 'middle');
  const plain = template(year, 'entry').camera.lenses[0]!;
  const face = most(inYear(catalog.selfies, year), (s) => s.quality);
  return [
    ...classes,
    ...(night.id === top.lenses[0] && top.lenses.length === 1
      ? []
      : [
          {
            id: 'night',
            name: 'Night owl',
            blurb: `One lens, and the one that drinks in the most light: ${small(night.name)}. No zoom, and it stands proud of the back.`,
            change: fitted(
              {
                ...single,
                lenses: [night.id],
                housing: 'circle',
                flash: year >= 2018 ? 'ring' : 'single',
              },
              front.selfie,
            ),
          },
        ]),
    long.length
      ? {
          id: 'reach',
          name: 'Long reach',
          blurb:
            'Brings the far side of the stadium close. It costs a lot and takes room from the battery.',
          change: fitted(
            {
              ...stand,
              lenses: [...top.lenses.slice(0, 2), best(long, 11).id],
            },
            template(year, 'top').front.selfie,
          ),
        }
      : {
          id: 'faces',
          name: 'Faces first',
          blurb:
            'The best front camera of the year, for calls and self-portraits. The back one is plain.',
          change: fitted({ ...single, lenses: [plain], housing: 'none', flash: 'single' }, face.id),
        },
  ];
}
