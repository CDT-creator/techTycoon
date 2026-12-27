import type { CSSProperties } from 'react';
import type { PhoneDesign } from '../../../design/types';
import { fit, type View } from '../../../three/studio';
import type { Places } from './place';

/** Tall enough for every phone, and a small one still looks small. */
const inView = (tall: number) => 7 + tall * 0.6;

/** A phone on the bench, with its foot at the bottom of the space over it. */
export function benchView({ body }: PhoneDesign): View {
  const tall = body.height / 10;
  const seen = inView(tall);
  return {
    yaw: -0.46,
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
