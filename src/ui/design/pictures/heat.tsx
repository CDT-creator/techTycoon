import { memo, type ReactNode, useId } from 'react';
import type { Cooling } from '../../../design/catalog/types';
import { blank, Painted } from './painted';
import type { Parts } from './whole';

/** Colours of a heat camera, from 25 to 50 degrees. */
function glowOf(celsius: number): [number, number, number] {
  const stops = [
    [24, 16, 74],
    [92, 24, 128],
    [196, 44, 104],
    [244, 112, 40],
    [255, 206, 84],
    [255, 250, 220],
  ];
  const at = Math.min(0.9999, Math.max(0, (celsius - 25) / 25)) * (stops.length - 1);
  const [a, b] = [stops[Math.floor(at)]!, stops[Math.floor(at) + 1]!];
  return a.map((v, i) => v + (b[i]! - v) * (at % 1)) as [number, number, number];
}

/** What each cooler looks like from above, on a phone lying on its side. The chip is at 0, 0. */
const COOLERS: Record<string, ReactNode> = {
  none: null,
  foil: <path d="M-11-10H13V11H-11Z" strokeDasharray="2 1.6" />,
  castTray: (
    <path d="M-22-25H52V25H-22ZM-15-18v.1M45-18v.1M-15 18v.1M45 18v.1M-22-8H-28V8H-22M52-8H58V8H52" />
  ),
  plate: <path d="M-20-22H34V22H-20ZM-16-18v.1M30-18v.1M-16 18v.1M30 18v.1" />,
  graphite: <path d="M-34-26H88V26H-34Z" strokeDasharray="0.1 2.4" />,
  graphiteStack: <path d="M-34-26H80V20H-34ZM-28 20V26H88V-20H80" />,
  graphene: (
    <path d="M-34-26H88V26H-34ZM24-12l6 3.500v7l-6 3.500-6-3.500v-7ZM36-12l6 3.500v7l-6 3.500-6-3.500v-7ZM48-12l6 3.500v7l-6 3.500-6-3.500v-7ZM60-12l6 3.500v7l-6 3.500-6-3.500v-7ZM30-1.500l6 3.500v7l-6 3.500-6-3.500v-7ZM42-1.500l6 3.500v7l-6 3.500-6-3.500v-7ZM54-1.500l6 3.500v7l-6 3.500-6-3.500v-7Z" />
  ),
  heatPipe: <path d="M-12-5H48C64-5 58 18 72 18H88V24H68C50 24 54 5 44 5H-12Z" />,
  vapour: (
    <path d="M-16-18H20C28-18 26-10 34-10H58V20H-16ZM-6 14v.1M4 14v.1M14 14v.1M24 14v.1M34 14v.1M44 14v.1" />
  ),
  vapourLarge: (
    <path d="M-30-25H40C48-25 46-18 54-18H88V25H-30ZM-20 19v.1M-6 19v.1M8 19v.1M22 19v.1M36 19v.1M50 19v.1M64 19v.1M78 19v.1" />
  ),
  vapourSteel: <path d="M-28-24H40C48-24 46-17 54-17H84V24H-28ZM-22 18H78" />,
  fan: (
    <path d="M44 0a15 15 0 1 0 30 0 15 15 0 1 0-30 0M59 0C52-3 52-10 58-13M59 0C66 3 66 10 60 13M59 0C62-7 69-7 72-1M59 0C56 7 49 7 46 1M80-20V20M85-20V20M-10-4H42M-10 4H42" />
  ),
  pump: (
    <path d="M-10-14H76C88-14 88 14 76 14H-10C-22 14-22-14-10-14ZM30 14a7 7 0 1 0 14 0 7 7 0 1 0-14 0M34 14l3 3 4-6" />
  ),
};

/**
 * This phone through a heat camera during a long game. The wider the cooler
 * carries the heat, the cooler its brightest spot.
 */
export const CoolingPicture = memo(function CoolingPicture({
  cooling,
  skin,
  body,
}: { cooling: Cooling; skin: number } & Parts<'body'>) {
  const id = useId();
  const [long, wide] = [body.height, body.width];
  const chip = -long * 0.24;
  return (
    <span className="parts-heat">
      <Painted
        name={`heat ${cooling.id} ${skin.toFixed(1)} ${long}`}
        width={174}
        height={130}
        paint={(c, w, h) => {
          const small = blank(58, 43);
          const picture = small.createImageData(58, 43);
          const reach = 16 + cooling.watts * 6;
          const peak = skin + 9 - cooling.watts * 0.55;
          const edge = 25 + (skin - 25) * Math.min(0.92, 0.12 + cooling.watts * 0.075);
          for (let j = 0; j < 43; j++)
            for (let i = 0; i < 58; i++) {
              const x = ((i + 0.5) / 58 - 0.5) * (long + 14) - chip;
              const y = ((j + 0.5) / 43 - 0.5) * (long + 14) * 0.75;
              const r = Math.hypot(x / (reach * 1.25), y / reach);
              const t = edge + (peak - edge) * Math.exp(-(r ** 1.7));
              const [red, green, blue] = glowOf(t);
              picture.data.set([red, green, blue, 255], (j * 58 + i) * 4);
            }
          small.putImageData(picture, 0, 0);
          c.imageSmoothingQuality = 'high';
          c.drawImage(small.canvas, 0, 0, w, h);
        }}
      />
      <svg
        viewBox={`${-long / 2 - 7} ${-(long + 14) * 0.375} ${long + 14} ${(long + 14) * 0.75}`}
        aria-hidden
      >
        <defs>
          <mask id={id}>
            <rect x="-200" y="-200" width="400" height="400" fill="#fff" />
            <rect
              x={-long / 2}
              y={-wide / 2}
              width={long}
              height={wide}
              rx={body.radius}
              fill="#000"
            />
          </mask>
        </defs>
        <rect
          className="parts-heat-around"
          x="-200"
          y="-200"
          width="400"
          height="400"
          mask={`url(#${id})`}
        />
        <g transform={`translate(${chip} 0)`}>
          <rect
            x="-7"
            y="-7"
            width="14"
            height="14"
            rx="1.5"
            fill="#00000050"
            stroke="#fff"
            strokeWidth="1.1"
          />
          <g className="parts-cooler">{COOLERS[cooling.id]}</g>
        </g>
      </svg>
    </span>
  );
});
