import { type PointerEvent, type RefObject, useEffect, useRef, useState } from 'react';
import { boxOf, point } from '../../../app/turn';
import { limits } from '../../../design/engineering';
import type { PhoneDesign } from '../../../design/types';
import { snapTo } from '../../kit/format';

export type Size = Pick<PhoneDesign['body'], 'width' | 'height'>;
export type Handle = 'width' | 'height' | 'both';

/** How long the old outline stays after the finger has gone. */
const GHOST = 1400;

export interface Pulling {
  /** While the finger moves. */
  onPull(size: Size): void;
  /** Once it has let go. */
  onSize(size: Size): void;
}

/** Follows a finger from an edge, a millimetre for a millimetre of the drawing. */
export function usePull(
  sheet: RefObject<SVGSVGElement | null>,
  view: Size,
  { width, height }: PhoneDesign['body'],
  { onPull, onSize }: Pulling,
) {
  const from = useRef({ x: 0, y: 0, width: 0, height: 0, scale: 1 });
  const [pulled, setPulled] = useState<Handle | null>(null);
  const grip = (handle: Handle) => ({
    onPointerDown(e: PointerEvent<SVGGElement>) {
      const box = boxOf(sheet.current!);
      const scale = Math.min(box.width / view.width, box.height / view.height);
      from.current = { ...point(e), width, height, scale };
      e.currentTarget.setPointerCapture(e.pointerId);
      setPulled(handle);
    },
    onPointerMove(e: PointerEvent<SVGGElement>) {
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
      const at = point(e);
      const { x, y, scale, ...was } = from.current;
      const to = (key: keyof Size, by: number) => {
        const { min, max, step } = limits[key];
        return snapTo(was[key] - by / scale, min, max, step);
      };
      const next = {
        width: handle === 'height' ? was.width : to('width', at.x - x),
        height: handle === 'width' ? was.height : to('height', at.y - y),
      };
      if (next.width !== width || next.height !== height) onPull(next);
    },
    onLostPointerCapture() {
      setPulled(null);
      onSize({ width, height });
    },
  });
  return { pulled, grip };
}

/** The outline as it was before the latest run of changes, for a moment. */
export function useGhost(size: Size): Size | null {
  const { width, height } = size;
  const last = useRef(size);
  const [ghost, setGhost] = useState<Size | null>(null);
  useEffect(() => {
    const was = last.current;
    last.current = { width, height };
    if (was.width === width && was.height === height) return undefined;
    setGhost((g) => g ?? was);
    const timer = setTimeout(() => setGhost(null), GHOST);
    return () => clearTimeout(timer);
  }, [width, height]);
  return ghost;
}
