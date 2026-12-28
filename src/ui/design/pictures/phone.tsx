import { memo } from 'react';
import {
  bodyPath,
  boxPath,
  cameraLayout,
  cutoutPath,
  frontLayout,
  platePath,
  viewBoxOf,
} from '../../../design/layout';
import type { PhoneDesign } from '../../../design/types';
import { FlashMark, Lid } from './rails';

/**
 * Flat drawings of the two faces, from the same layout as the 3D model. They
 * compare by the parts they draw, so other changes never redraw them.
 */
interface FaceProps {
  design: PhoneDesign;
  /** Part of the face to show, in millimetres. The whole face unless given. */
  viewBox?: string;
}

const same =
  (parts: (d: PhoneDesign) => unknown[]) =>
  (a: FaceProps, b: FaceProps): boolean =>
    a.viewBox === b.viewBox && parts(a.design).every((p, i) => p === parts(b.design)[i]);

export const FrontFace = memo(
  function FrontFace({ design, viewBox }: FaceProps) {
    const { screen, selfie, keys } = frontLayout(design);
    return (
      <svg viewBox={viewBox ?? viewBoxOf(design)} aria-hidden>
        <path d={bodyPath(design)} fill={design.frame.colour} />
        <path d={bodyPath(design)} fill={design.front.colour} transform="scale(0.965 0.982)" />
        <path d={boxPath(screen)} fill={design.display.wallpaperColour} />
        <path d={cutoutPath(design)} fill="#0c0c0e" />
        {selfie && <circle cx={selfie.x} cy={-selfie.y} r={selfie.r} fill="#2f3340" />}
        {keys.map((k) => (
          <path key={k.kind} d={boxPath(k)} fill="#7d7f86" />
        ))}
      </svg>
    );
  },
  same((d) => [d.body, d.frame, d.front, d.display]),
);

export const BackFace = memo(
  function BackFace({ design, viewBox }: FaceProps) {
    return (
      <svg viewBox={viewBox ?? viewBoxOf(design)} aria-hidden>
        <path d={bodyPath(design)} fill={design.back.colour} />
        <path
          d={bodyPath(design)}
          fill="none"
          stroke={design.frame.colour}
          strokeWidth={1.6}
          transform="scale(0.985 0.992)"
        />
        <Lenses design={design} />
      </svg>
    );
  },
  same((d) => [d.body, d.frame, d.back, d.camera, d.inside.unlock]),
);

/** The camera as laid out on the back. */
export function Lenses({ design }: { design: PhoneDesign }) {
  const { lenses, plates, lid, flash, window: pane, reader, ringLight } = cameraLayout(design);
  const { colour, ring } = design.camera;
  return (
    <>
      {plates.map((p, i) => (
        <path key={i} d={platePath(p)} fill={colour} stroke="#0002" strokeWidth={0.4} />
      ))}
      {pane && <path d={boxPath(pane)} fill="#17181a" />}
      {ringLight && (
        <circle cx={ringLight.x} cy={-ringLight.y} r={ringLight.outer} fill="#f6f2e2" />
      )}
      <Lid {...{ lid, plates, colour, ring }} />
      {lenses.map((l, i) => (
        <g key={i} transform={`translate(${l.x} ${-l.y})`}>
          <circle r={l.r} fill={ring} />
          <circle r={l.r * 0.84} fill="#0c0c0e" />
          <circle r={l.r * 0.46} fill="#26304a" />
          <circle cx={-l.r * 0.16} cy={-l.r * 0.18} r={l.r * 0.13} fill="#9fb4e6" />
        </g>
      ))}
      {flash && <FlashMark {...flash} kind={design.camera.flash} />}
      {reader && <circle cx={reader.x} cy={-reader.y} r={reader.r} fill="#0003" />}
    </>
  );
}
