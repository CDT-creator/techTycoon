import { useCallback, useEffect, useMemo, useState } from 'react';
import { useStudio, useSubject } from '../../../app/studio';
import { type Size, useAppSize } from '../../../app/turn';
import { music, prepareSound, sound, type SoundName } from '../../../audio';
import type { Best } from '../../../business';
import type { Company, PhoneDesign } from '../../../design/types';
import type { PhoneModel } from '../../../three/phone/model';
import { calmMotion } from '../../kit/shared';
import { partIn, rooms } from '../../lab/rooms';
import { LaunchFilm } from './Film';
import { type Beat, BEATS, closeUp } from './takes';

/** One sound for each beat. */
const SOUNDS: Partial<Record<Beat, SoundName>> = {
  dawn: 'hush',
  first: 'glint',
  second: 'glint',
  third: 'glint',
  box: 'crate',
  name: 'applause',
};
/** Milliseconds after the switch until the first light. */
const DARK = 850;

/** Where in the picture a beat plays: on the pool of light, or on one side with the words on the other. */
function areaOf(beat: Beat, { width, height }: Size) {
  const at = closeUp(beat);
  if (at >= 0) {
    const half = width * 0.56;
    return at % 2
      ? { top: 0, bottom: 0, left: width - half, right: 0 }
      : { top: 0, bottom: 0, left: 0, right: width - half };
  }
  const light = partIn(rooms.stage.product!, { width, height });
  const middle = light.left + light.width / 2;
  // Two things need more width than one. The light stays in the middle of them.
  const reach = beat === 'dawn' ? light.width / 2 : light.width * 0.86;
  return {
    top: Math.max(8, light.top),
    bottom: height - light.top - light.height,
    left: middle - reach,
    right: width - middle - reach,
  };
}

/** Runs the film of a launch, beat by beat, with its sounds. Everything is given back at the end. */
export function useReveal(
  model: PhoneModel | null,
  design: PhoneDesign,
  company: Company | null,
  best: readonly Best[],
) {
  const { studio, error } = useStudio();
  const size = useAppSize();
  const [at, setAt] = useState(0);
  const beat = BEATS[at]!;
  const film = useMemo(
    () => (studio && model ? new LaunchFilm(studio, model, design, best, calmMotion()) : null),
    // The phone cannot change any more, and the film is cut for it once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [studio, model],
  );
  useSubject(film);
  useEffect(() => {
    if (!film) return undefined;
    film.enter();
    // While the hall is still full of light nothing moves, so this is the time for what takes long.
    const slow = setTimeout(() => {
      film.bringBox(company);
      prepareSound('applause');
      prepareSound('dawn');
    }, 400);
    return () => {
      clearTimeout(slow);
      film.leave();
      music.mood('design');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [film]);

  useEffect(() => {
    const { top, bottom, left, right } = areaOf(beat, size);
    studio?.setPadding(top, bottom, left, right);
  }, [studio, beat, size]);
  useEffect(() => () => studio?.setPadding(0, 0), [studio]);

  useEffect(() => {
    if (!film) return undefined;
    film.play(beat);
    const noise = SOUNDS[beat];
    if (noise) sound(noise);
    if (beat !== 'dawn') return undefined;
    music.mood('reveal');
    const timer = setTimeout(() => sound('dawn'), DARK);
    return () => clearTimeout(timer);
  }, [film, beat]);

  const next = useCallback(() => setAt((n) => Math.min(BEATS.length - 1, n + 1)), []);
  // Without 3D there are still the words, and nobody is to be stuck in the dark.
  return { beat, ready: !!film || !!error, last: at === BEATS.length - 1, next };
}
