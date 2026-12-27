import { type CSSProperties, memo } from 'react';
import type { Panel } from '../../../design/catalog/types';
import type { Hex } from '../../../design/types';
import { oval, type Pen, stroke } from './brushes';
import { blank, Painted } from './painted';

/** Millimetres of screen across the strip, and under the loupe. */
const STRIP = 7.4;
const LENS = 0.9;
const FONT = '"Instrument Sans Variable", system-ui, sans-serif';

/** The corner of a screen, 7.4 mm of it, painted with the pixels there really are. */
function corner(ppi: number, shape: number, colour: Hex) {
  const across = Math.max(12, Math.round((ppi / 25.4) * STRIP));
  const c = blank(across, across / shape);
  c.fillStyle = '#0b0c0e';
  c.fillRect(0, 0, across, across);
  c.scale(across / STRIP, across / STRIP);
  // The clock in the status bar, a message under it, and part of a picture.
  c.fillStyle = '#fff';
  c.font = `600 1.6px ${FONT}`;
  c.fillText('10:24', 0.3, 1.36);
  c.font = `500 0.6px ${FONT}`;
  c.fillStyle = '#c9ccd0';
  c.fillText('Lunch at one?', 0.34, 2.05);
  oval(c, colour, 6.2, 1.9, 1.35);
  oval(c, '#ffd9a0', 6.65, 1.35, 0.5);
  stroke(c, '#fff', 0.09, 4.9, 2.5, 5.5, 1.75, 5.95, 2.1, 6.6, 1.2, 7.5, 2.2);
  return c.canvas;
}

/** One pixel as it is built: three stripes of a filter, or dots that are lights themselves. */
function pixel(c: Pen, rgb: Uint8ClampedArray, kind: Panel['kind'], s: number, odd: boolean) {
  const lamp = (k: number) => {
    const v = 20 + rgb[k]! * 0.92;
    return `rgb(${[0, 1, 2].map((i) => Math.round(i === k ? v : v * 0.16)).join()})`;
  };
  if (kind === 'lcd') {
    for (let k = 0; k < 3; k++) {
      c.fillStyle = lamp(k);
      c.fillRect(s * (0.05 + k * 0.32), s * 0.06, s * 0.27, s * 0.88);
    }
    return;
  }
  // Every pixel has its own green, and shares red and blue with its neighbour.
  oval(c, lamp(odd ? 0 : 2), s * 0.3, s * 0.32, s * 0.29);
  oval(c, lamp(1), s * 0.78, s * 0.8, s * 0.2);
}

function paintLoupe(c: Pen, w: number, h: number, ppi: number, kind: Panel['kind'], colour: Hex) {
  const picture = corner(ppi, w / h, colour);
  c.imageSmoothingEnabled = false;
  c.drawImage(picture, 0, 0, w, h);

  // The lens stands over the edge of a figure, where sharpness is won or lost.
  const r = h * 0.41;
  const [x, y] = [w - r - h * 0.09, h * 0.5];
  const [from, up] = [3.34, 0.62];
  const size = (r * 2) / ((LENS * ppi) / 25.4);
  const count = Math.ceil((r * 2) / size) + 1;
  const [px, py] = [from, up].map((mm) => Math.round((mm / STRIP) * picture.width)) as [
    number,
    number,
  ];
  const { data } = picture.getContext('2d')!.getImageData(px, py, count, count);
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.75)';
  c.shadowBlur = h * 0.16;
  c.shadowOffsetY = h * 0.04;
  oval(c, '#050506', x, y, r);
  c.restore();
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.clip();
  for (let j = 0; j < count; j++)
    for (let i = 0; i < count; i++) {
      c.save();
      c.translate(x - r + i * size, y - r + j * size);
      const at = (j * count + i) * 4;
      pixel(c, data.subarray(at, at + 3), kind, size, (i + j) % 2 === 1);
      c.restore();
    }
  const glint = c.createLinearGradient(x - r, y - r, x + r * 0.6, y + r);
  glint.addColorStop(0, 'rgba(255,255,255,0.34)');
  glint.addColorStop(0.42, 'rgba(255,255,255,0.03)');
  glint.addColorStop(1, 'rgba(255,255,255,0.1)');
  c.fillStyle = glint;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
  c.lineWidth = h * 0.035;
  c.strokeStyle = '#e8e6e1';
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.stroke();
}

/** A corner of the screen forty times larger, and a lens over it that shows how each pixel is built. */
export const LoupePicture = memo(function LoupePicture({
  ppi,
  kind,
  colour,
}: {
  ppi: number;
  kind: Panel['kind'];
  colour: Hex;
}) {
  return (
    <Painted
      name={`loupe ${Math.round(ppi)} ${kind} ${colour}`}
      width={320}
      height={104}
      paint={(c, w, h) => paintLoupe(c, w, h, ppi, kind, colour)}
    />
  );
});

/** Shown this many times slower, or no eye could tell one lane from the other. */
export const SLOWER = 6;
/** Seconds a page takes to cross a lane. */
const CROSSING = 3.2;

/**
 * A page sliding past at some speed. It moves in as many jumps as the screen has
 * pictures, so a slow screen stutters and a fast one glides.
 */
export function MotionLane({ hertz, colour }: { hertz: number; colour: Hex }) {
  const style = {
    '--jumps': Math.round((hertz / SLOWER) * CROSSING),
    '--crossing': `${CROSSING}s`,
    '--tone': colour,
  } as CSSProperties;
  return (
    <span className="display-lane" style={style} aria-hidden>
      <i>
        {[0, 1].map((n) => (
          <svg key={n} viewBox="0 0 300 34" preserveAspectRatio="none">
            {[0, 1, 2].map((i) => (
              <g key={i} transform={`translate(${i * 100} 0)`}>
                <circle cx="17" cy="17" r="9" fill="var(--tone)" />
                <path
                  d="M17 11.500a3 3 0 1 1 0 6 3 3 0 0 1 0-6M11.500 23c1-5 10-5 11 0"
                  fill="#fff"
                />
                <rect
                  x="33"
                  y="10"
                  width={[46, 38, 50][i]}
                  height="4.500"
                  rx="2.200"
                  fill="#f4f1ea"
                />
                <rect
                  x="33"
                  y="19"
                  width={[30, 48, 36][i]}
                  height="4.500"
                  rx="2.200"
                  fill="#8d9096"
                />
              </g>
            ))}
          </svg>
        ))}
      </i>
    </span>
  );
}
