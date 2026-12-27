import { memo, useId } from 'react';
import { bodyPath, boxPath, cameraLayout, type LensSpot, platePath } from '../../../design/layout';
import type { PhoneDesign, Unlock } from '../../../design/types';
import { Finger } from './finger';
import { Eye } from './lenses';
import { type Parts, REST, whole } from './whole';

function Flash({ x, y, r, two }: { x: number; y: number; r: number; two: boolean }) {
  return (
    <g>
      <circle cx={x} cy={-y} r={r} fill="#fff6da" stroke="#00000040" strokeWidth="0.3" />
      {two && (
        <path
          d={`M${x} ${-y - r * 0.8}A${r * 0.8} ${r * 0.8} 0 0 1 ${x} ${-y + r * 0.8}Z`}
          fill="#ffcf7a"
        />
      )}
    </g>
  );
}

interface BackProps extends Parts<'body' | 'back' | 'camera'> {
  unlock?: Unlock;
  /** Shape of the picture, width over height. */
  aspect?: number;
  /** `close` fills the picture with the camera, `corner` shows it in its corner, `top` the whole top. */
  view?: 'close' | 'corner' | 'top';
  /** Lens to point out. */
  chosen?: number;
  /** Show the camera as it would be with one of these instead. */
  arrangement?: PhoneDesign['camera']['arrangement'];
  housing?: PhoneDesign['camera']['housing'];
  place?: PhoneDesign['camera']['place'];
  flash?: PhoneDesign['camera']['flash'];
}

/** The height of the bump cannot be seen from behind, so dragging it redraws nothing. */
function sameBack({ camera: a, ...p }: BackProps, { camera: b, ...q }: BackProps): boolean {
  const same = <T extends object>(x: T, y: T) =>
    (Object.keys({ ...x, ...y }) as (keyof T)[]).every((k) => k === 'bump' || x[k] === y[k]);
  return same(a, b) && same(p, q);
}

/** The back of this phone near the camera, or the top part of it. */
export const BackPicture = memo(function BackPicture({
  body,
  back,
  aspect = 1.15,
  view = 'corner',
  chosen,
  unlock = 'pin',
  ...p
}: BackProps) {
  const id = useId();
  const { arrangement, housing, place, flash } = p.camera;
  const camera = {
    ...p.camera,
    arrangement: p.arrangement ?? arrangement,
    housing: p.housing ?? housing,
    place: p.place ?? place,
    flash: p.flash ?? flash,
  };
  const design = whole({ body, back, camera, inside: { ...REST.inside, unlock } });
  const layout = cameraLayout(design);
  const { bounds: b } = layout;
  const top = body.height / 2;
  const low = layout.reader ? layout.reader.y - layout.reader.r : b.y - b.height / 2;
  let [x, y, h] = [0, 0, 0];
  if (view === 'close') {
    h = Math.max(b.height + 5, (b.width + 5) / aspect, 24);
    x = b.x - (h * aspect) / 2;
    y = -b.y - h / 2;
  } else {
    // Along the edge the camera is nearest to, so it is as large as it can be.
    const side =
      view === 'top' ? 0 : camera.place === 'left' ? -1 : camera.place === 'right' ? 1 : 0;
    const reach = side ? body.width / 2 + side * b.x + b.width / 2 : 0;
    const across = view === 'top' ? body.width + 8 : Math.max(body.width * 0.68, reach + 6);
    h = Math.max(across / aspect, top - low + 9);
    const w = h * aspect;
    x = side < 0 ? -body.width / 2 - 4 : side > 0 ? body.width / 2 + 4 - w : -w / 2;
    if (w > body.width + 8) x = -w / 2;
    y = -top - 3;
  }
  const w = h * aspect;
  const spot = chosen === undefined ? undefined : layout.lenses[chosen];
  return (
    <svg viewBox={`${x} ${y} ${w} ${h}`} preserveAspectRatio="xMidYMin slice" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="1" stopColor="#000" stopOpacity="0.14" />
        </linearGradient>
        <clipPath id={`${id}c`}>
          <rect x={x} y={y} width={w} height={h} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}c)`}>
        <path d={bodyPath(design)} fill={back.colour} />
        <path d={bodyPath(design)} fill={`url(#${id})`} stroke="#00000038" strokeWidth="0.5" />
        {layout.plates.map((p, i) => (
          <g key={i}>
            <path d={platePath({ ...p, y: p.y - 0.5 })} fill="#000" opacity="0.2" />
            <path d={platePath(p)} fill={camera.colour} />
            <path d={platePath(p)} fill={`url(#${id})`} stroke="#ffffff50" strokeWidth="0.35" />
          </g>
        ))}
        {layout.window && (
          <path d={boxPath(layout.window)} fill="#101114" stroke={camera.ring} strokeWidth="0.5" />
        )}
        {layout.ringLight && (
          <circle
            cx={layout.ringLight.x}
            cy={-layout.ringLight.y}
            r={(layout.ringLight.inner + layout.ringLight.outer) / 2}
            fill="none"
            stroke="#fff2c8"
            strokeWidth={layout.ringLight.outer - layout.ringLight.inner}
          />
        )}
        {layout.lenses.map((l, i) => (
          <Eye key={i} x={l.x} y={-l.y} r={l.r} type={l.type} ring={camera.ring} />
        ))}
        {layout.flash && <Flash {...layout.flash} two={camera.flash === 'dual'} />}
        {layout.microphone && (
          <circle cx={layout.microphone.x} cy={-layout.microphone.y} r="0.5" fill="#050507" />
        )}
        {layout.reader && (
          <g transform={`translate(${layout.reader.x} ${-layout.reader.y})`}>
            <circle r={layout.reader.r} fill="#00000038" stroke="#ffffff80" strokeWidth="0.6" />
            <Finger x={0} y={0} size={layout.reader.r / 6} />
          </g>
        )}
        {spot && <Halo {...spot} />}
      </g>
    </svg>
  );
}, sameBack);

function Halo({ x, y, r }: LensSpot) {
  return (
    <g fill="none">
      <circle cx={x} cy={-y} r={r + 0.9} stroke="#17181a" strokeWidth="2.2" />
      <circle cx={x} cy={-y} r={r + 0.9} stroke="#fff" strokeWidth="1.1" />
    </g>
  );
}
