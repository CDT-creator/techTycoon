import { type RefObject, useEffect, useRef, useState } from 'react';
import { useStudio } from '../app/studio';
import { boxOf, point } from '../app/turn';
import type { Hex, PhoneDesign } from '../design/types';
import { useGame } from '../state/store';
import { PhoneModel } from '../three/phone/model';
import { onColour } from './kit';
import { hexToHsv, hsvToHex } from './kit/colour';

/** The 3D phone for a design, kept up to date while the screen is open. */
export function usePhoneModel(design: PhoneDesign | undefined): PhoneModel | null {
  const company = useGame((s) => s.company);
  const [model, setModel] = useState<PhoneModel | null>(null);
  const id = design?.id;
  useEffect(() => {
    if (!design) return undefined;
    const m = new PhoneModel(design, company);
    setModel(m);
    return () => {
      setModel(null);
      m.dispose();
    };
    // Rebuilt from scratch only for another phone; edits go through update().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  useEffect(() => {
    if (model && design) model.update(design, company);
  }, [model, design, company]);
  return model;
}

/**
 * The stage behind a product that is not in a room: its own colour. On the bright set
 * of the opening as it is, everywhere else as a dark wall, with panels to match.
 */
export function useBackdrop(wanted: Hex) {
  const bright = useGame((s) => s.stack.at(-1)?.name === 'welcome');
  useEffect(() => {
    const { wall, room, glow } = bright ? { wall: wanted } : deepen(wanted);
    const root = document.documentElement.style;
    root.setProperty('--set', wall);
    root.setProperty('--on-set', onColour(wall));
    if (room) root.setProperty('--room', room);
    if (glow) root.setProperty('--glow', glow);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', wall);
  }, [bright, wanted]);
}

interface Deep {
  wall: Hex;
  /** Darker still, for the panels. */
  room?: Hex;
  /** Light enough to read on them. */
  glow?: Hex;
}

/** A colour as a dark, saturated wall with one light on it. */
export function deepen(colour: Hex): Deep {
  const { h, s, v } = hexToHsv(colour);
  return {
    wall: hsvToHex({ h, s: Math.min(0.72, s * 1.1), v: 0.17 + v * 0.12 }),
    room: hsvToHex({ h, s: Math.min(0.6, s * 0.9), v: 0.13 + v * 0.03 }),
    // Greys have no colour to lend, so they get the light of a lamp.
    glow: s < 0.12 ? '#ffc58a' : hsvToHex({ h, s: Math.min(0.5, s * 0.7), v: 1 }),
  };
}

/**
 * A tap on the product, or anywhere on the set when no element says where it stands.
 * Turning it with a finger does not count.
 */
export function useTap(where: RefObject<HTMLElement | null> | null, run: (() => void) | null) {
  const { studio } = useStudio();
  const latest = useRef(run);
  useEffect(() => {
    latest.current = run;
  });
  useEffect(() => {
    if (!studio) return undefined;
    const canvas = studio.renderer.domElement;
    let from = { x: 0, y: 0 };
    const down = (e: PointerEvent) => {
      from = point(e);
    };
    const up = (e: PointerEvent) => {
      const { x, y } = point(e);
      if (Math.hypot(x - from.x, y - from.y) >= 8) return;
      const box = where?.current && boxOf(where.current);
      if (box && (x < box.left || x > box.right || y < box.top || y > box.bottom)) return;
      latest.current?.();
    };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointerup', up);
    return () => {
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointerup', up);
    };
  }, [studio, where]);
}
