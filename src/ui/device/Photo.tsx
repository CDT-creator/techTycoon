import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { Vector3 } from 'three';
import { bodyPath } from '../../design/layout';
import type { PhoneDesign } from '../../design/types';
import type { Focus } from '../../three/phone/model';
import { photograph } from '../../three/photo';
import { aim, type View } from '../../three/studio';
import type { Phone } from './phones';

/**
 * Pictures of phones. `ScalePhoto` always frames the same number of millimetres,
 * so several of them side by side show the phones at their true sizes.
 */
export type Side = 'front' | 'back' | 'edge';

/** Millimetres in a scale picture. Larger than the largest phone that can be made. */
export const FRAME = { width: 108, height: 196 };

/** The face towards the camera is the one shown at its true size. */
function viewFrom(side: Side, { body, camera }: PhoneDesign): View {
  // Stand where the camera is, so it is near and its rings catch the light.
  const near = camera.place === 'right' ? 1 : -1;
  const [half, deep] = [body.width / 20, body.thickness / 20];
  const [point, yaw, pitch] = {
    front: [new Vector3(0, 0, deep), -0.3, 0.05] as const,
    back: [new Vector3(0, 0, -deep), Math.PI + near * 0.34, 0.06] as const,
    edge: [new Vector3(half, 0, 0), Math.PI / 2, 0] as const,
  }[side];
  return aim(point, yaw, pitch, FRAME.width / 10, FRAME.height / 10);
}

/** The panel an element scrolls in. A margin only counts from there. */
function scrollerOf(item: HTMLElement): HTMLElement | null {
  let panel = item.parentElement;
  while (panel && !/auto|scroll/.test(getComputedStyle(panel).overflowY))
    panel = panel.parentElement;
  return panel;
}

/** Asks for a picture, once the element it belongs in is near the screen. */
function usePhoto(phone: Phone, width: number, height: number, view: Focus | View) {
  const place = useRef<HTMLSpanElement>(null);
  const [near, setNear] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const { design, company } = phone;
  const from = JSON.stringify(view);
  useEffect(() => {
    const watch = new IntersectionObserver(
      (seen) => {
        if (!seen.some((e) => e.isIntersecting)) return;
        setNear(true);
        watch.disconnect();
      },
      { root: scrollerOf(place.current!), rootMargin: '300px' },
    );
    watch.observe(place.current!);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    if (!near) return undefined;
    let wanted = true;
    photograph(design, company, { width, height, view: JSON.parse(from) as Focus | View }).then(
      (made) => wanted && setUrl(made),
      // Without a picture the outline stays, which still shows the shape.
      () => undefined,
    );
    return () => {
      wanted = false;
    };
  }, [near, design, company, width, height, from]);
  return { place, url };
}

interface ScalePhotoProps {
  phone: Phone;
  side: Side;
  /** Pixels in the picture from top to bottom. */
  pixels: number;
}

/** Set `--mm`, the length of a millimetre on the page, on something around it. */
export function ScalePhoto({ phone, side, pixels }: ScalePhotoProps) {
  const width = Math.round((pixels * FRAME.width) / FRAME.height);
  const { place, url } = usePhoto(phone, width, pixels, viewFrom(side, phone.design));
  const { height, thickness } = phone.design.body;
  const style = { '--w': FRAME.width, '--h': FRAME.height, '--body': height } as CSSProperties;
  const box = `${-FRAME.width / 2} ${-FRAME.height / 2} ${FRAME.width} ${FRAME.height}`;
  return (
    <span ref={place} className="device-scale" style={style}>
      <svg viewBox={box} aria-hidden>
        {side === 'edge' ? (
          <rect x={-thickness / 2} y={-height / 2} width={thickness} height={height} rx={2} />
        ) : (
          <path d={bodyPath(phone.design)} />
        )}
      </svg>
      {url && <img key={url} src={url} alt="" draggable={false} />}
    </span>
  );
}

interface PhotoProps {
  phone: Phone;
  view: Focus;
  width: number;
  height: number;
  alt?: string;
  /** For close-ups, which run off the edges of the picture. */
  framed?: boolean;
}

/** One part of a phone, filling a frame of its own. */
export function Photo({ phone, view, width, height, alt = '', framed }: PhotoProps) {
  const scale = Math.min(2, Math.max(1.5, devicePixelRatio || 1));
  const { place, url } = usePhoto(
    phone,
    Math.round(width * scale),
    Math.round(height * scale),
    view,
  );
  return (
    <span ref={place} className="device-photo" data-framed={framed} style={{ width, height }}>
      {url && <img key={url} src={url} alt={alt} draggable={false} />}
    </span>
  );
}
