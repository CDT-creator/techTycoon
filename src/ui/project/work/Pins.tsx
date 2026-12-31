import { type ReactNode, useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import type { Vector3 } from 'three';
import { useStudio } from '../../../app/studio';
import { boxOf, useAppSize } from '../../../app/turn';
import './pins.css';
import { type Anchor, type Area, type Placed, placeLabels } from './pinPlaces';

export interface Pin {
  id: string;
  /** Where its part is, in the scene. Asked again after every picture, as the phone may have changed. */
  at(): Vector3;
  label: ReactNode;
  /** Where one label would jump from side to side as the phone turns, the side to stay on. */
  side?: 'left' | 'right';
  tone?: 'bad' | 'warn' | 'good';
}
interface PinsProps {
  pins: readonly Pin[];
  /** The one that is looked at. The others keep their places, and only this one has a line. */
  chosen?: string | null;
}

interface Measured {
  pins: readonly Pin[];
  chosen: string | null;
  sizes: { width: number; height: number }[];
  area: Area;
}
const NOWHERE: Area = { left: 0, top: 0, right: 0, bottom: 0 };

/**
 * Labels beside the phone, each with a line to its part. They follow the phone while it turns, so they are moved
 * after every picture and not drawn again.
 */
export function Pins({ pins, chosen = null }: PinsProps) {
  const { studio } = useStudio();
  const size = useAppSize();
  const root = useRef<HTMLDivElement>(null);
  const measured = useRef<Measured>({ pins: [], chosen: null, sizes: [], area: NOWHERE });
  const placed = useRef<Placed[]>([]);
  const place = useCallback(() => {
    const layer = root.current;
    if (!studio || !layer) return;
    const { pins, chosen, sizes, area } = measured.current;
    const [labels, lines] = [layer.querySelectorAll('.pin'), layer.querySelectorAll('g')];
    const { yaw } = studio.at();
    const points = pins.map((pin) => pin.at());
    const anchors = pins.map(({ id, side }, i): Anchor => ({
      id,
      ...studio.spotOf(points[i]!),
      ...sizes[i]!,
      ...(side && { side }),
    }));
    // Close to one part the others are out of the picture, and their labels would run about.
    if (!chosen || placed.current.length !== pins.length)
      placed.current = placeLabels(anchors, area);
    for (const { id, side, left, top } of placed.current) {
      const i = anchors.findIndex((a) => a.id === id);
      const [anchor, label, line] = [anchors[i], labels[i] as HTMLElement, lines[i]];
      if (!anchor || !label || !line) continue;
      const { x, y, width, height } = anchor;
      label.style.transform = `translate(${left}px, ${top}px)`;
      const from = side === 'left' ? left + width : left;
      const level = top + height / 2;
      line.toggleAttribute('data-hidden', !!chosen && id !== chosen);
      // What lies on the far side is seen through the phone, so its line is only dashed.
      line.toggleAttribute('data-behind', points[i]!.z * Math.cos(yaw) < -0.01);
      line.children[0]!.setAttribute('d', `M${from} ${level}H${(from * 2 + x) / 3}L${x} ${y}`);
      line.children[1]!.setAttribute('cx', `${x}`);
      line.children[1]!.setAttribute('cy', `${y}`);
    }
  }, [studio]);
  useEffect(() => {
    if (!studio) return undefined;
    studio.drawn.add(place);
    return () => void studio.drawn.delete(place);
  }, [studio, place]);
  // Sizes are read once for each set of labels. Read between two pictures, they would cost the page a layout.
  useLayoutEffect(() => {
    const layer = root.current!;
    const sizes = [...layer.querySelectorAll<HTMLElement>('.pin')].map((label) => ({
      width: label.offsetWidth,
      height: label.offsetHeight,
    }));
    measured.current = { pins, chosen, sizes, area: areaOf(layer) };
    place();
  }, [pins, chosen, place, size]);
  return (
    <div ref={root} className="pins">
      <svg aria-hidden>
        {pins.map((p) => (
          <g key={p.id} data-tone={p.tone}>
            <path />
            <circle r="3.5" />
          </g>
        ))}
      </svg>
      {pins.map((p) => (
        <div key={p.id} className="pin" data-tone={p.tone} data-on={p.id === chosen || undefined}>
          {p.label}
        </div>
      ))}
    </div>
  );
}

/** The free part of the stage, below the name of the phone where that reaches into it. */
function areaOf(layer: HTMLElement): Area {
  const all = boxOf(layer);
  const stop = layer.closest('.stop')!;
  const air = boxOf(stop.querySelector('.stop-air')!);
  const name = boxOf(stop.querySelector('.lab-bar')!);
  return {
    left: air.left - all.left,
    top: air.top - all.top,
    right: air.right - all.left,
    bottom: air.bottom - all.top,
    ...(name.right > air.left && { leftTop: name.bottom - all.top }),
  };
}
