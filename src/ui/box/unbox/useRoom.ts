import { useEffect } from 'react';
import { Box3, Vector3 } from 'three';
import { useStudio } from '../../../app/studio';
import { useAppSize } from '../../../app/turn';
import type { PhoneDesign } from '../../../design/types';
import type { BoxModel } from '../../../three/box/model';
import { type BoxSize, boxSize } from '../../../three/box/size';
import { frame } from '../../../three/box/view';
import { fit, type View } from '../../../three/studio';
import type { PosterType } from './posterType';

/** Height of whatever stands behind the phone once the box is open, in centimetres. */
function backdropOf({ w, h, d, style }: BoxSize): number {
  if (style === 'slim') return h * 1.24 + d;
  if (style === 'magnetic') return h * 1.06 + d * 1.5;
  return style === 'tube' ? h - w * 0.2 : h;
}

/** The last picture: the phone in the air over its open box. */
function posterView(d: PhoneDesign): View {
  const size = boxSize(d);
  const { w, h, d: deep, phone } = size;
  const ground = -h / 2;
  const top = Math.max(deep + 1.6 + phone.h, backdropOf(size));
  const scene = new Box3(
    new Vector3(-w * 0.55, ground - 1, 0),
    new Vector3(w * 0.55, ground + top, 1),
  );
  return frame(scene, 0.34, 0.16, 1.02);
}

/** From the same place, but with everything that was unpacked in sight, and a little table before it. */
function tableView(model: BoxModel): View {
  const all = new Box3().setFromObject(model.group);
  // The nearest things look larger than they are, so they need more room than they take.
  all.min.y -= 3;
  return frame(all, 0.34, 0.16, 0.9);
}

/** The view with everything `pixels` further right, on a screen with `free` pixels of height. */
function movedRight(view: View, pixels: number, free: number): View {
  // `fit` gives the distance for a height, so this is the height in view at that distance.
  const seen = view.distance / fit(0, 1);
  return { ...view, x: view.x - (pixels * seen) / free };
}

/** Taller boxes need more air over them, or they run into the words. */
const HEADROOM: Partial<Record<BoxSize['style'], number>> = { slim: 0.26, magnetic: 0.21 };

/** Keeps the scene clear of the words, and sets up the last picture. */
export function useRoom(design: PhoneDesign, model: BoxModel | null, poster: PosterType | null) {
  const { studio } = useStudio();
  const { style } = design.box;
  const { width: w, height: h } = useAppSize();
  useEffect(() => {
    if (!studio || !model) return;
    if (poster?.wide) {
      const edge = h * 0.05;
      studio.setPadding(edge, edge);
      studio.look(movedRight(tableView(model), w * 0.23, h - edge * 2));
    } else if (poster) {
      studio.setPadding(poster.bottom, 150);
      studio.look(posterView(design));
    } else if (h < 500) studio.setPadding(20, 20);
    else studio.setPadding(h * (HEADROOM[style] ?? 0.17), h * 0.13);
    // The design cannot change on this screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studio, model, poster, style, w, h]);
  // Leave the set as it was found.
  useEffect(() => () => studio?.setPadding(0, 0), [studio]);
}
