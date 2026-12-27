import { type PointerEvent, useRef, useState } from 'react';
import { boxOf, point } from '../../../app/turn';
import { catalog } from '../../../design/catalog';
import type { Company, LogoPlace, PhoneDesign } from '../../../design/types';
import { monogram } from '../../../three/logo';
import { Lenses } from '../../design/pictures/phone';
import './body.css';
import { BackPattern } from './bodyBack';

type Spot = Exclude<LogoPlace, 'none'>;
/** Millimetres across at a size of 100%, as the 3D phone prints it. */
const SIZE: Record<Spot, number> = { centre: 16, upper: 14, lower: 9, side: 8 };
const MARGIN = 3;

/** Middle of the logo for each place, in millimetres from the middle of the back, y down. */
function spotsOf({ width, height, radius }: PhoneDesign['body']): Record<Spot, [number, number]> {
  const foot = height / 2 - 13;
  return {
    centre: [0, 0],
    upper: [0, -height / 4],
    lower: [0, foot],
    side: [-width / 2 + 9 + radius * 0.25, foot],
  };
}

interface LogoBoardProps {
  design: PhoneDesign;
  company: Company | null;
  onPlace(place: LogoPlace): void;
}

/** The whole back, small. The logo can be dragged from place to place, or a place tapped. */
export function LogoBoard({ design, company, onPlace }: LogoBoardProps) {
  const { body, brand, frame } = design;
  const { width, height, radius } = body;
  const spots = spotsOf(body);
  const [drag, setDrag] = useState<[number, number] | null>(null);
  const start = useRef({ x: 0, y: 0 });
  const [wide, tall] = [width + MARGIN * 2, height + MARGIN * 2];
  const toMm = (e: PointerEvent<HTMLElement>): [number, number] => {
    const box = boxOf(e.currentTarget);
    const at = point(e);
    return [
      ((at.x - box.left) / box.width - 0.5) * wide,
      ((at.y - box.top) / box.height - 0.5) * tall,
    ];
  };
  const nearest = ([x, y]: [number, number]) =>
    (Object.keys(spots) as Spot[]).reduce((a, b) =>
      Math.hypot(spots[b][0] - x, spots[b][1] - y) < Math.hypot(spots[a][0] - x, spots[a][1] - y)
        ? b
        : a,
    );
  const aimed = drag && nearest(drag);
  const [x, y] = drag ?? (brand.place === 'none' ? [0, 0] : spots[brand.place]);
  const size = SIZE[aimed ?? (brand.place === 'none' ? 'centre' : brand.place)] * brand.size * 1.25;
  const view = `${-wide / 2} ${-tall / 2} ${wide} ${tall}`;
  return (
    <div
      className="logo-board"
      style={{ aspectRatio: `${wide} / ${tall}` }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = point(e);
      }}
      onPointerMove={(e) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
        const at = point(e);
        if (drag || Math.hypot(at.x - start.current.x, at.y - start.current.y) > 6)
          setDrag(toMm(e));
      }}
      onPointerUp={(e) => {
        setDrag(null);
        onPlace(nearest(toMm(e)));
      }}
      onPointerCancel={() => setDrag(null)}
      aria-hidden
    >
      <svg viewBox={view}>
        <rect
          x={-width / 2}
          y={-height / 2}
          width={width}
          height={height}
          rx={radius}
          fill={frame.colour}
        />
      </svg>
      <BackPattern design={design} inset={2.4} view={[wide, tall]} />
      <svg viewBox={view}>
        <Lenses design={design} />
        {(Object.keys(spots) as Spot[]).map((id) => (
          <circle
            key={id}
            cx={spots[id][0]}
            cy={spots[id][1]}
            r="6.500"
            className="logo-spot"
            data-on={id === (aimed ?? brand.place) || undefined}
          />
        ))}
        {(brand.place !== 'none' || drag) && (
          <g
            transform={`translate(${x - size / 2} ${y - size / 2}) scale(${size / 100})`}
            color={inkOf(brand)}
          >
            <Mark company={company} />
          </g>
        )}
      </svg>
    </div>
  );
}

/** The company's mark on a 100 by 100 square, in the colour of the text around it. */
function Mark({ company }: { company: Company | null }) {
  const logo = catalog.logos.find((l) => l.id === company?.logo);
  if (logo) return <path d={logo.path} fill="currentColor" />;
  return (
    <text x="50" y="50" className="logo-letters">
      {monogram(company?.name ?? '')}
    </text>
  );
}

/** What the ink, metal or cut of a logo looks like without a photograph. */
const inkOf = ({ finish, colour }: PhoneDesign['brand']) =>
  finish === 'engraved' ? 'rgb(0 0 0 / 0.38)' : colour;

/** Stands in for a photograph of the logo until there is one. */
export const LogoSketch = ({
  design,
  company,
}: {
  design: PhoneDesign;
  company: Company | null;
}) => (
  <svg viewBox="-85 -58 270 216" style={{ color: inkOf(design.brand) }} aria-hidden>
    <Mark company={company} />
  </svg>
);

export const LogoMark = ({ company }: { company: Company | null }) => (
  <svg viewBox="0 0 100 100" className="logo-mark" aria-hidden>
    <Mark company={company} />
  </svg>
);
