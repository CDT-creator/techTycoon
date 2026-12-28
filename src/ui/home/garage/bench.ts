import type { CSSProperties } from 'react';
import type { Progress } from '../../../business';
import type { PhoneDesign } from '../../../design/types';
import { fit, type View } from '../../../three/studio';
import type { Places } from './place';

/** Tall enough for every phone, and a small one still looks small. */
const inView = (tall: number) => 7 + tall * 0.6;

/** While it is being built a phone is seen from behind, where the work goes on. */
const FROM_BEHIND: Progress['shows'][] = ['frame', 'board', 'body'];

/** A phone on the bench, with its foot at the bottom of the space over it. */
export function benchView(
  { body, camera }: PhoneDesign,
  shows: Progress['shows'] | null = null,
): View {
  const tall = body.height / 10;
  // Its box is larger, and stands beside it.
  const seen = inView(tall) * (shows === 'boxed' ? 1.3 : 1);
  // On the side where the camera is, so that its rings catch the light.
  const side = camera.place === 'right' ? 1 : -1;
  return {
    yaw: shows && FROM_BEHIND.includes(shows) ? Math.PI + side * 0.46 : -0.46,
    pitch: 0.09,
    distance: fit(0, seen),
    aspect: 0.5,
    x: 0,
    y: (seen - tall) / 2,
  };
}

/** The space over the place on the bench where a phone puts its foot. */
export function overBench({ x, y }: Places['foot']): CSSProperties {
  const width = y * 0.62;
  return { position: 'absolute', top: 6, left: x - width / 2, width, height: y - 6 };
}
