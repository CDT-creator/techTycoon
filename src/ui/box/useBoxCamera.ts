import { useCallback, useEffect, useRef, useState } from 'react';
import { useStudio } from '../../app/studio';
import { sound } from '../../audio';
import type { PhoneDesign } from '../../design/types';
import { type BoxModel, LID_OFF } from '../../three/box/model';
import type { View } from '../../three/studio';
import { calmMotion } from '../kit/shared';
import { overTray, sealAngle, upperPart, wordsYaw } from './pictures/views';

/** Something about the box worth looking at. */
export type Spot =
  | 'whole'
  | 'front'
  | 'side'
  | 'back'
  | 'paper'
  | 'words'
  | 'seal'
  | 'opened'
  | 'inside'
  | 'message'
  | 'contents';

interface Place {
  /** How far open the box has to be to see it. */
  open: number;
  /** Near enough for the box to run up behind the title, which then needs cover. */
  close?: boolean;
  view(design: PhoneDesign, model: BoxModel): View;
}

const spots: Record<Spot, Place> = {
  whole: { open: 0, view: (_, m) => m.viewOf('whole') },
  front: { open: 0, view: (_, m) => m.viewOf('lid') },
  side: { open: 0, view: (_, m) => m.viewOf('side') },
  back: { open: 0, view: (_, m) => ({ ...m.viewOf('lid'), yaw: Math.PI + 0.22 }) },
  // Near enough to see the grain, from the corner where the light runs across it.
  paper: { open: 0, close: true, view: (d) => upperPart(d, 0.62, 0.24) },
  words: { open: 0, close: true, view: (d) => upperPart(d, wordsYaw(d.box.style), 0.08) },
  seal: { open: 0, view: (d, m) => ({ ...m.viewOf('whole'), ...sealAngle(d) }) },
  opened: { open: LID_OFF, view: (_, m) => m.viewOf('whole') },
  inside: { open: LID_OFF, close: true, view: (d) => overTray(d) },
  message: { open: LID_OFF, close: true, view: (_, m) => m.viewOf('lid') },
  contents: { open: 1, view: (_, m) => m.viewOf('whole') },
};

export const isOpen = (spot: Spot) => spots[spot].open > 0;
export const isClose = (spot: Spot) => !!spots[spot].close;

/** A tap clicks, unless it also moves the lid, which makes a sound of its own. */
export function clickFor(from: Spot, to: Spot) {
  if (isOpen(from) === isOpen(to)) sound('tap');
}

interface Wanted {
  spot: Spot;
  /** Also undo any turning the player has done. */
  square: boolean;
  /** Counts the times the box has been asked to open again from shut. */
  replay: number;
}

/**
 * Opens and shuts the box and turns the camera to what is being changed. A choice
 * in a panel changes the design first and the model a moment later, so the view is
 * worked out after both.
 */
export function useBoxCamera(model: BoxModel | null, design: PhoneDesign, start: Spot) {
  const { studio } = useStudio();
  const [wanted, setWanted] = useState<Wanted>({ spot: start, square: true, replay: 0 });
  const last = useRef({ model, spot: start, view: '', open: 0, replay: 0 });

  useEffect(() => {
    if (!studio || !model) return;
    const { spot, square, replay } = wanted;
    const { open, view: viewOf } = spots[spot];
    const was = last.current;
    const again = replay !== was.replay;
    // Starting an unboxing and breaking off at once leaves the box shut, with no slow closing first.
    if (again) model.playUnboxing();
    model.open = open;
    if (calmMotion()) model.tick(99);
    if (was.model === model && (again || open > 0 !== was.open > 0))
      sound(open > 0 ? 'lid' : 'close');

    const view = viewOf(design, model);
    const key = JSON.stringify(view);
    last.current = { model, spot, view: key, open, replay };
    if (square || was.model !== model || was.spot !== spot) studio.look(view);
    else if (was.view !== key) {
      // The same part has changed size or place. The player's own angle is kept.
      const { distance, x, y, aspect } = view;
      studio.look({ distance, x, y, aspect });
    }
  }, [studio, model, design, wanted]);

  /** Shows a part, keeping the player's own angle if it is in view already. */
  const look = useCallback((spot: Spot) => setWanted((w) => ({ ...w, spot, square: false })), []);
  const turnTo = useCallback((spot: Spot) => setWanted((w) => ({ ...w, spot, square: true })), []);
  /** Shuts the box and opens it, to show how it works. */
  const demonstrate = useCallback(
    () => setWanted((w) => ({ spot: 'opened', square: true, replay: w.replay + 1 })),
    [],
  );
  return { spot: wanted.spot, look, turnTo, demonstrate };
}
