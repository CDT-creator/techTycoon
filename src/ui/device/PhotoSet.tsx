import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { overlay } from '../../app/overlay';
import { useStudio } from '../../app/studio';
import type { Hex } from '../../design/types';
import { useBackdrop } from '../usePhone';
import './set.css';

/** Most of the light falls on the paper by itself, so the lamp of the studio adds only a little. */
const MOOD = { light: '#fff4e6', wall: 0.2 };

/**
 * A dark photo set: a roll of paper in the phone's own colour that hangs down the wall
 * and runs out over the floor, under one lamp. It lies behind the 3D view.
 */
export function PhotoSet({ colour }: { colour: Hex }) {
  const { studio } = useStudio();
  useBackdrop(colour);
  useEffect(() => {
    studio?.setMood(MOOD);
    return () => studio?.setMood();
  }, [studio]);
  return createPortal(<div className="photo-set" aria-hidden />, overlay());
}
