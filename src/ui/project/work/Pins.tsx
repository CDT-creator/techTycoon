import { type ReactNode, useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import type { Vector3 } from 'three';
import { useStudio } from '../../../app/studio';
import { boxOf, useAppSize } from '../../../app/turn';
import type { Padding, View } from '../../../three/studio';
import './pins.css';
import { type Area, isBehind, type Place, placeLabels } from './pinPlaces';

export interface Pin {
  id: string;
  /** Where its part is, in the scene. Asked again after every picture, as the phone may have changed. */
  at(): Vector3;
  label: ReactNode;
  /** The side to stand on, where the other one is taken by figures. */
  side?: 'left' | 'right';
  tone?: 'bad' | 'warn' | 'good';
  /** Not to be seen yet. Its place is kept, so that no other label has to move for it. */
  toCome?: boolean;
}
interface PinsProps {
  pins: readonly Pin[];
  /** From where the phone is looked at when they come up. It decides on which side each of them stands. */
  view: View;
  /** The one that is looked at. The others keep their places, and only this one has a line. */
  chosen?: string | null;
}

interface Measured {
  pins: readonly Pin[];
  view: View;
  chosen: string | null;
  sizes: { width: number; height: number }[];
  area: Area;
  /** The same, as the camera is told of it. */
  padding: Padding;
}

/**
 * Labels beside the phone, each with a line to its part. A label gets its side and its row when it first appears and
 * keeps them however the phone is turned, so it can always be read and tapped. Only the lines follow the phone. They
 * are moved after every picture and not drawn again.
 */
export function Pins({ pins, view, chosen = null }: PinsProps) {
  const { studio } = useStudio();
  const size = useAppSize();
  const root = useRef<HTMLDivElement>(null);
  const measured = useRef<Measured | null>(null);
  /** Null until they have been given out for this set of labels, in a window of this size. */
  const places = useRef<ReadonlyMap<string, Place> | null>(null);

  const place = useCallback(() => {
    const layer = root.current;
    if (!studio || !layer || !measured.current) return;
    const { pins, view, chosen, sizes, area, padding } = measured.current;
    const [labels, lines] = [
      layer.querySelectorAll<HTMLElement>('.pin'),
      layer.querySelectorAll('g'),
    ];
    // Not judged by the picture itself, as the camera is often still on its way here from another part.
    places.current ??= placeLabels(
      pins.map(({ id, at, side }, i) => ({
        id,
        ...(side && { side }),
        height: sizes[i]!.height,
        ...studio.spotFrom(view, padding, at()),
      })),
      area,
    );
    const { yaw } = studio.at();
    for (const [i, pin] of pins.entries()) {
      const { side, top } = places.current.get(pin.id)!;
      const [line, { width, height }] = [lines[i]!, sizes[i]!];
      const left = side === 'left' ? area.left : area.right - width;
      labels[i]!.style.transform = `translate(${left}px, ${top}px)`;
      const from = side === 'left' ? left + width : left;
      const level = top + height / 2;
      const part = pin.at();
      const { x, y } = studio.spotOf(part);
      line.toggleAttribute('data-hidden', pin.toCome || (!!chosen && pin.id !== chosen));
      line.toggleAttribute('data-behind', isBehind(part, yaw, line.hasAttribute('data-behind')));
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

  const ids = pins.map(({ id }) => id).join();
  useLayoutEffect(() => {
    places.current = null;
  }, [ids, size]);
  // Sizes are read once for each set of labels. Read between two pictures, they would cost the page a layout.
  useLayoutEffect(() => {
    const layer = root.current!;
    const sizes = [...layer.querySelectorAll<HTMLElement>('.pin')].map((label) => ({
      width: label.offsetWidth,
      height: label.offsetHeight,
    }));
    measured.current = { pins, view, chosen, sizes, ...stageOf(layer) };
    place();
  }, [place, pins, view, chosen, size]);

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
        <div
          key={p.id}
          className="pin"
          data-tone={p.tone}
          data-on={p.id === chosen || undefined}
          data-hidden={p.toCome || undefined}
        >
          {p.label}
        </div>
      ))}
    </div>
  );
}

/** The free part of the stage, below the name of the phone where that reaches into it. */
function stageOf(layer: HTMLElement): Pick<Measured, 'area' | 'padding'> {
  const all = boxOf(layer);
  const stop = layer.closest('.stop')!;
  const air = boxOf(stop.querySelector('.stop-air')!);
  const name = boxOf(stop.querySelector('.lab-bar')!);
  const [left, top] = [air.left - all.left, air.top - all.top];
  const [right, bottom] = [air.right - all.left, air.bottom - all.top];
  const leftTop = name.right > air.left ? name.bottom - all.top : top;
  return {
    area: { left, top, right, bottom, leftTop },
    padding: { left, top, right: all.width - right, bottom: all.height - bottom },
  };
}
