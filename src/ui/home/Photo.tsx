import { createContext, memo, use, useEffect, useRef, useState } from 'react';
import { bodyPath, viewBoxOf } from '../../design/layout';
import type { Company, PhoneDesign } from '../../design/types';
import type { Focus } from '../../three/phone/model';
import { photograph } from '../../three/photo';
import { fit, type View } from '../../three/studio';

interface PhotoProps {
  design: PhoneDesign;
  company: Company | null;
  view: Focus | View;
  /** Pixels in the file. Keep to a few sizes, so pictures are taken once. */
  width: number;
  height: number;
  alt?: string;
}

/**
 * True while the phone on set is turning. Taking a photograph holds up the page
 * for a moment, so new ones wait until the turn is over.
 */
export const HoldPhotos = createContext(false);

/** Pictures already taken, so a screen that opens again has them from the start. */
const developed = new Map<string, string>();
const REMEMBERED = 80;

/** A photograph of a phone, taken once it is about to come into view. */
export const Photo = memo(function Photo(p: PhotoProps) {
  const { design, company, view, width, height, alt = '' } = p;
  const frame = useRef<HTMLSpanElement>(null);
  const key = JSON.stringify([design.id, design.updatedAt, company, view, width, height]);
  const [taken, setTaken] = useState({ key, url: developed.get(key) });
  const url = taken.key === key ? taken.url : developed.get(key);
  const [near, setNear] = useState(false);
  const ready = near && !use(HoldPhotos);

  useEffect(() => {
    const watch = new IntersectionObserver(([seen]) => seen!.isIntersecting && setNear(true), {
      rootMargin: '200px',
    });
    watch.observe(frame.current!);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    if (!ready || developed.has(key)) return undefined;
    let wanted = true;
    photograph(design, company, { width, height, view }).then(
      (picture) => {
        if (developed.size >= REMEMBERED) developed.delete(developed.keys().next().value!);
        developed.set(key, picture);
        if (wanted) setTaken({ key, url: picture });
      },
      () => undefined,
    );
    return () => {
      wanted = false;
    };
    // The key stands for everything the picture is made from.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, key]);
  return (
    <span ref={frame} className="home-photo">
      {url && <img src={url} alt={alt} draggable={false} />}
    </span>
  );
});

/** Centimetres of shelf that fit in a shelf photograph. */
const SHELF_HEIGHT = 17;
export const SHELF_PHOTO = { width: 264, height: 440 };

/**
 * A phone standing on its lower edge, seen from behind. Every phone is taken from
 * the same distance, so a small one looks small next to a large one.
 */
export function standing(design: PhoneDesign): View {
  const tall = design.body.height / 10;
  const height = Math.max(SHELF_HEIGHT, tall + 1);
  const aspect = SHELF_PHOTO.width / SHELF_PHOTO.height;
  const side = design.camera.place === 'right' ? 1 : -1;
  return {
    yaw: Math.PI + side * 0.42,
    pitch: 0.05,
    distance: fit(0, height),
    aspect,
    x: 0,
    y: (height - tall) / 2 - 0.35,
  };
}

/** Where a phone will stand, for the moment before its photograph is ready. */
export function Outline({ design }: { design: PhoneDesign }) {
  const { height } = design.body;
  return (
    <svg
      className="home-outline"
      viewBox={viewBoxOf(design)}
      style={{ height: `${(height / Math.max(SHELF_HEIGHT * 10, height + 10)) * 100}%` }}
      aria-hidden
    >
      <path d={bodyPath(design)} />
    </svg>
  );
}
