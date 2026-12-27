import { type CSSProperties, memo } from 'react';
import type { PhoneDesign } from '../../../design/types';
import { backMaterial } from '../../../three/phone/pattern';
import { Painted } from '../../design/pictures/painted';

/** Pixels across, before the screen's own sharpness. */
const ACROSS = 104;

/** The colours and pattern of a back as flat paint, from the same drawing the 3D phone wears. */
function paintBack(c: CanvasRenderingContext2D, w: number, h: number, design: PhoneDesign) {
  const drawing = backMaterial(design).map?.image as HTMLCanvasElement | undefined;
  if (drawing) {
    c.imageSmoothingQuality = 'high';
    c.drawImage(drawing, 0, 0, w, h);
  } else {
    c.fillStyle = design.back.colour;
    c.fillRect(0, 0, w, h);
  }
}

interface BackPatternProps {
  design: PhoneDesign;
  /** Millimetres of frame left showing all round. */
  inset: number;
  /** Millimetres of the picture it lies in, whose top is level with the top of the phone. */
  view: [width: number, height: number];
}

/** The painted back, laid into a picture of the phone. */
export const BackPattern = memo(
  function BackPattern({ design, inset, view: [across, tall] }: BackPatternProps) {
    const { width, height, radius } = design.body;
    const edge = (across - width) / 2 + inset;
    const share = (n: number, of: number) => `${(n / of) * 100}%`;
    const style: CSSProperties = {
      left: share(edge, across),
      top: share(edge, tall),
      width: share(width - inset * 2, across),
      height: share(height - inset * 2, tall),
      borderRadius: `${share(radius - inset, width)} / ${share(radius - inset, height)}`,
    };
    return (
      <span className="back-paint" style={style}>
        <FlatBack design={design} />
      </span>
    );
  },
  (a, b) =>
    a.design.back === b.design.back && a.design.body === b.design.body && a.view[0] === b.view[0],
);

export const FlatBack = memo(
  function FlatBack({ design }: { design: PhoneDesign }) {
    const { back, body } = design;
    return (
      <Painted
        name={`flat ${JSON.stringify([body.width, body.height, back])}`}
        width={ACROSS}
        height={Math.round((ACROSS * body.height) / body.width)}
        paint={(c, w, h) => paintBack(c, w, h, design)}
      />
    );
  },
  (a, b) => a.design.back === b.design.back && a.design.body === b.design.body,
);
