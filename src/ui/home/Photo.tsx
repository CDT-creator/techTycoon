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
  /** Where the phone will be in the picture, for views that are not one of the usual ones. */
  spot?: Spot;
}
/** How tall a phone stands in a picture and how far its foot is from the edge, as shares of the height. */
interface Spot {
  tall: number;
  foot: number;
}
/** The usual views of a whole phone leave this much air round it. */
const CENTRED: Spot = { tall: 0.93, foot: 0.035 };

/**
 * True while the phone on set is turning. Taking a photograph holds up the page
 * for a moment, so new ones wait until the turn is over.
 */
export const HoldPhotos = createContext(false);

/** Pictures already taken, so a screen that opens again has them from the start. */
const developed = new Map<string, string>();
const REMEMBERED = 80;
type Shot = Pick<PhotoProps, 'design' | 'company' | 'view' | 'width' | 'height'>;
const keyOf = ({ design, company, view, width, height }: Shot) =>
  JSON.stringify([design.id, design.updatedAt, company, view, width, height]);

/** Takes a photograph, or finds it when it has been taken. Also for pictures that will be wanted soon. */
export async function develop(shot: Shot): Promise<string> {
  const { design, company, ...request } = shot;
  const key = keyOf(shot);
  const known = developed.get(key);
  if (known) return known;
  const picture = await photograph(design, company, request);
  if (developed.size >= REMEMBERED) developed.delete(developed.keys().next().value!);
  developed.set(key, picture);
  return picture;
}

/** A photograph of a phone, taken once it is about to come into view. */
export const Photo = memo(function Photo(p: PhotoProps) {
  const { design, company, view, width, height, alt = '', spot } = p;
  const frame = useRef<HTMLSpanElement>(null);
  const shot = { design, company, view, width, height };
  const key = keyOf(shot);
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
    develop(shot).then(
      (picture) => wanted && setTaken({ key, url: picture }),
      // The stand-in stays, which still shows the shape.
      () => undefined,
    );
    return () => {
      wanted = false;
    };
    // The key stands for everything the picture is made from.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, key]);
  const front = view === 'whole' || view === 'front';
  const where = spot ?? (front || view === 'back' ? CENTRED : null);
  return (
    <span ref={frame} className="home-photo">
      {where && <StandIn design={design} front={front} spot={where} />}
      {url && <img src={url} alt={alt} draggable={false} />}
    </span>
  );
});

/** The plain shape of a phone in its own colour, for the moment before its photograph is ready. */
function StandIn({ design, front, spot }: { design: PhoneDesign; front: boolean; spot: Spot }) {
  const colour = front ? design.front.colour : design.back.colour;
  return (
    <svg
      className="home-outline"
      viewBox={viewBoxOf(design)}
      style={{ height: `${spot.tall * 100}%`, bottom: `${spot.foot * 100}%`, color: colour }}
      aria-hidden
    >
      <path d={bodyPath(design)} />
    </svg>
  );
}

/** Centimetres of shelf that fit in a shelf photograph, and how high its board is in it. */
const SHELF_HEIGHT = 17;
const BOARD = 0.35;
const SHELF_PHOTO = { width: 264, height: 440 };

/**
 * A phone standing on its lower edge, seen from behind. Every phone is taken from
 * the same distance, so a small one looks small next to a large one.
 */
export function standing(design: PhoneDesign): Omit<PhotoProps, 'design' | 'company'> {
  const tall = design.body.height / 10;
  const height = Math.max(SHELF_HEIGHT, tall + 1);
  const side = design.camera.place === 'right' ? 1 : -1;
  return {
    ...SHELF_PHOTO,
    view: {
      yaw: Math.PI + side * 0.42,
      pitch: 0.05,
      distance: fit(0, height),
      aspect: SHELF_PHOTO.width / SHELF_PHOTO.height,
      x: 0,
      y: (height - tall) / 2 - BOARD,
    },
    spot: { tall: tall / height, foot: BOARD / height },
  };
}
