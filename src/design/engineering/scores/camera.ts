import type { Lens } from '../../catalog/types';
import { along } from '../maths';
import type { Facts } from '../measure';
import type { Score } from '../types';
import { lensName, NBSP, say } from '../words';
import { against, type Points, tally, together } from './tally';

type LensType = Lens['type'];
const HELPER: Partial<Record<LensType, string>> = {
  depth: 'helps to blur the background in portraits',
  macro: 'takes real close-ups',
  mono: 'adds detail and takes true black and white',
};
/** The best lens of some kinds, if there is one. */
export function bestLens(f: Facts, ...types: LensType[]): Lens | undefined {
  return f.lenses
    .filter((l) => types.includes(l.type))
    .reduce<Lens | undefined>((top, l) => (top && top.quality >= l.quality ? top : l), undefined);
}
/** Lenses that are only there to raise the count. */
export const fillers = (f: Facts) =>
  f.lenses.filter((l) => l.type in HELPER && l.quality < 10 && f.year >= 2018);

/** Share of the main camera's points that comes from detail by day. The rest is light. */
const DETAIL = 0.18;
/** Under this quality a front camera is only good for calls, however new it is. */
const CALLS_ONLY = 5;
const PLAIN = 20;

/** What the front camera does for a face. The lens decides the words, its year the points. */
function faceOf({ selfie, year, d }: Facts, level: number): string {
  if (d.display.cutout === 'under')
    return 'The front camera looks through the screen, so faces are soft.';
  const camera = `The ${selfie.name} front camera`;
  if (selfie.quality < CALLS_ONLY)
    return level > 0.8
      ? `${camera} makes video calls. Faces are blocky, as on every phone of ${year}.`
      : `${camera} makes video calls, and faces are blocky.`;
  if (selfie.quality < PLAIN) return `${camera} is good enough for calls and quick posts.`;
  return say(
    level,
    [0.8, `${camera} is sharp and flattering.`],
    [0.5, `${camera} is good enough for calls and quick posts.`],
    [0, `${camera} is soft next to the newer ones of ${year}.`],
  );
}

export function cameraScore(f: Facts): Score {
  const { usual, year, selfie, d } = f;
  const main = bestLens(f, 'wide');
  const wide = bestLens(f, 'ultrawide');
  const zoom = bestLens(f, 'tele', 'periscope');
  const helper = bestLens(f, 'depth', 'macro', 'mono');
  const spare = fillers(f).length;
  const level = main ? main.quality / usual.best.wide : 0;
  const wideLevel = wide ? against(wide.quality, usual.best.ultrawide, 0.3) : 0;
  const zoomLevel = zoom
    ? against(zoom.quality, usual.best.zoom, 0.3) *
      along(zoom.zoom, [2, 0.75], [3, 0.92], [5, 1], [10, 1.12])
    : 0;
  const face = against(selfie.quality, usual.best.selfie, 0.25);
  const detail = main ? against(main.megapixels, usual.best.megapixels, 0.3) : 0;
  /** Points for the everyday camera. Light counts most, and detail is what is left. */
  const worth = along(year, [2007, 80], [2015, 79], [2018, 58], [2022, 52], [2026, 48]);
  return tally([
    main
      ? [
          worth *
            (1 - DETAIL) *
            along(
              Math.log2(Math.max(level, 0.01)),
              [-4, 0],
              [-3, 0.1],
              [-2, 0.25],
              [-1, 0.53],
              [0, 1],
              [0.5, 1.3],
            ),
          // Without a moving lens nothing near is ever sharp, and buyers notice that first.
          /fixed|basic/.test(main.name) && level < 0.9
            ? `The ${main.name} camera blurs every close-up and needs bright light.`
            : say(
                level,
                [
                  1.1,
                  `The ${main.name} camera drinks in more light than any ordinary one of ${year}.`,
                ],
                [0.93, `The ${main.name} camera is as good as any phone camera of ${year}.`],
                [
                  0.55,
                  `The ${main.name} camera takes fine pictures by day and good ones at night.`,
                ],
                [0.33, `The ${main.name} camera is good outdoors and grainy at night.`],
                [0.12, `The ${main.name} camera needs bright light for a decent picture.`],
                [0, `The ${main.name} camera takes poor pictures for ${year}.`],
              ),
        ]
      : [8, 'There is no everyday camera, only special lenses.'],
    !!main && [
      worth * DETAIL * detail,
      say(
        detail,
        [0.85, `With ${main.megapixels}${NBSP}MP there is detail to crop into and print large.`],
        [0.4, `With ${main.megapixels}${NBSP}MP there is enough detail for a good print.`],
        [0, `With only ${main.megapixels}${NBSP}MP there is nothing to crop into.`],
      ),
    ],
    wide
      ? [
          14 * wideLevel,
          say(
            wideLevel,
            [0.8, `The ${lensName(wide)} fits whole rooms in, with sharp corners.`],
            [0.45, `The ${lensName(wide)} fits a whole room in the picture.`],
            [0, `The ${lensName(wide)} fits more in, but looks soft.`],
          ),
        ]
      : [
          along(year, [2017, 0], [2022, -3]),
          'There is no ultrawide lens, so wide scenes do not fit.',
        ],
    zoom
      ? [
          16 * zoomLevel,
          say(
            zoomLevel,
            [0.75, `The ${lensName(zoom)} brings distant things close and keeps them sharp.`],
            [
              0.45,
              zoom.zoom < 5
                ? `The ${lensName(zoom)} is useful for portraits and stages.`
                : `The ${lensName(zoom)} reaches the stage from the back row.`,
            ],
            [0, `The ${lensName(zoom)} zooms, but the pictures are poor.`],
          ),
        ]
      : [along(year, [2017, 0], [2022, -4]), 'Nothing brings distant things closer.'],
    helper && helper.quality >= 10
      ? [along(helper.quality, [10, 1], [45, 4]), `The ${lensName(helper)} ${HELPER[helper.type]}.`]
      : spare > 0 && [-spare, `The ${lensName(fillers(f)[0]!)} is only there to raise the count.`],
    selfie.megapixels
      ? [10 * face * (d.display.cutout === 'under' ? 0.6 : 1), faceOf(f, face)]
      : [
          along(year, [2009, 0], [2013, -5]),
          year < 2010
            ? `No front camera, like most phones of ${year}.`
            : 'With no front camera, there are no video calls.',
        ],
    {
      none: [along(year, [2008, 0], [2011, -3]), 'With no flash, dark rooms stay dark.'],
      single: [1, 'The flash lights a face across a table.'],
      xenon: [
        along(year, [2007, 3], [2012, 3], [2018, 1.5]),
        'The xenon flash freezes a whole party, not only the front row.',
      ],
      dual: [2, 'The two-tone flash keeps skin looking natural.'],
      ring: [3, 'The ring light is soft and even up close.'],
    }[d.camera.flash] as Points,
    together([
      ...(/camera|both/.test(d.details.sideKey)
        ? [[2, 'The camera key makes it quick to catch a moment.'] as Points]
        : []),
      ...(d.camera.housing === 'slider'
        ? [
            [
              along(year, [2007, 2], [2014, 1]),
              'Sliding the cover open starts the camera, and the lens is clean when it does.',
            ] as Points,
          ]
        : []),
    ]) ?? false,
  ]);
}
