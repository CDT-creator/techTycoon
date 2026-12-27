import type { Facts } from '../../../design/engineering';
import type { PhoneDesign } from '../../../design/types';
import { type BodyShape, bodyShape } from '../../../three/phone/shape';
import { factsOf, figuresOf } from '../../design/figures';
import { layer, path, type Point, steps } from '../../design/pictures/EdgeSectionPaths';
import { useUnits } from '../../design/units';
import './body.css';
import {
  BatteryArt,
  BoardArt,
  CameraArt,
  Metals,
  PortArt,
  SocketArt,
  StylusArt,
} from './bodyStackParts';

type Need = keyof Facts['needs'];

/** Everything that stands between the glass and the back, from one end of the phone to the other. */
const COLUMNS: { id: Need; label: string; width: number; Art: typeof BoardArt }[] = [
  { id: 'camera', label: 'Camera', width: 52, Art: CameraArt },
  { id: 'layers', label: 'Board', width: 64, Art: BoardArt },
  { id: 'space', label: 'Battery', width: 0, Art: BatteryArt },
  { id: 'stylus', label: 'Stylus', width: 38, Art: StylusArt },
  { id: 'socket', label: 'Socket', width: 42, Art: SocketArt },
  { id: 'port', label: 'Port', width: 40, Art: PortArt },
];
const WIDE = 300;
/** Where the parts begin and end, and where the shell does. */
const [LEFT, RIGHT] = [20, WIDE - 20];
const RIM = 3;
const TOP = 9;
/** Height for the cut itself, in the units of the drawing. */
const DEEP = 104;
const COVER = 0.8;
/** Lengths are squeezed against heights, or the rounded ends would crowd out the parts. */
const SQUEEZE = 0.5;
const REACH = 12;

/**
 * The phone lying face up and cut from top to bottom. Heights are to scale, lengths are
 * not: what each part needs hangs from the glass, and the deepest one sets the body.
 */
export function StackDrawing({ design }: { design: PhoneDesign }) {
  const facts = factsOf(design);
  const { thick } = useUnits();
  const { needs, usual, lensReach, lenses } = facts;
  const { thickness } = design.body;
  const { bump, colour: plate } = design.camera;
  const { thinnest } = figuresOf(design);
  const front = lensReach - Math.max(...lenses.map((l) => l.depth));
  // Room for a thick phone of the year, so that the drawing only shrinks for a very thick one.
  const deep = Math.max(usual.thickness * 1.25, thickness + bump, thinnest + bump) + 0.4;
  const scale = DEEP / deep;
  const y = (mm: number) => TOP + mm * scale;

  const shown = COLUMNS.filter((c) => needs[c.id] > 0);
  const free = RIGHT - LEFT - shown.reduce((sum, c) => sum + c.width, 0);
  const limit = shown.reduce((a, b) => (needs[b.id] > needs[a.id] ? b : a)).id;
  const over = thinnest > thickness + 0.01;
  const columns = shown.map((c, i) => ({
    ...c,
    width: c.width || free,
    x: LEFT + shown.slice(0, i).reduce((sum, b) => sum + (b.width || free), 0),
  }));
  return (
    <div className="stack">
      <svg
        viewBox={`0 0 ${WIDE} ${TOP + DEEP + 33}`}
        role="img"
        aria-label={`Cut from front to back. ${shown.map((c) => `${c.label} needs ${thick(needs[c.id])}`).join(', ')}.`}
      >
        <Metals />
        {bump > 0 && (
          <rect
            x={LEFT + 1}
            y={y(thickness) - 6}
            width={columns[0]!.width - 2}
            height={bump * scale + 6}
            rx="4"
            fill={plate}
            className="stack-line"
          />
        )}
        <Shell design={design} front={front} scale={scale} />
        {columns.map(({ id, Art, ...at }) => {
          // Lenses may look out through the bump. The rest stops short of the back.
          const end = id === 'camera' ? needs[id] + bump : needs[id] - COVER;
          const [width, height] = [at.width - 5, Math.max(3, (end - front) * scale - 1.5)];
          return (
            <svg
              key={id}
              x={at.x + 2.5}
              y={y(front) + 1}
              width={width}
              height={height}
              className="stack-part"
              data-over={needs[id] > thickness + 0.01 || undefined}
            >
              <Art {...{ width, height, design, facts, scale }} />
            </svg>
          );
        })}
        <path d={`M2 ${y(thinnest)}H298`} className="stack-least" data-over={over || undefined} />
        {columns.map((c) => (
          <g
            key={c.id}
            className="stack-name"
            data-limit={c.id === limit || undefined}
            data-over={(c.id === limit && over) || undefined}
            transform={`translate(${c.x + c.width / 2} ${TOP + DEEP + 15})`}
          >
            <text>{c.label}</text>
            <text y="14" className="figure">
              {/* The columns are narrow, so only the one that decides says in what it is counted. */}
              {c.id === limit ? thick(needs[c.id]) : thick(needs[c.id]).split('\u00a0')[0]}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

/** Glass, screen, back and the frame at both ends, with the true curve of this phone's edges. */
function Shell({ design, front, scale }: { design: PhoneDesign; front: number; scale: number }) {
  const shape = bodyShape(design);
  const { half, frontZ, backZ } = shape;
  const y = (z: number) => TOP + (half - z) * scale;
  const x = (inset: number) => RIM + inset * scale * SQUEEZE;
  const line = (from: number, z: (inset: number) => number, sink = 0): Point[] => {
    const left = steps(from, REACH).map((i): Point => [x(i), y(z(i)) + sink]);
    return [...left, ...[...left].reverse().map(([at, h]): Point => [WIDE - at, h])];
  };
  const start = (points: BodyShape['back']) => Math.min(...points.map((p) => p.inset));
  const glass = front * 0.42 * scale;
  const rim = path(shape.frame.map((p): Point => [x(p.inset), y(p.z)]));
  return (
    <>
      <path d={path([...line(1, frontZ), ...line(1, backZ).reverse()])} className="stack-air" />
      <path
        d={layer(line(start(shape.back), backZ), -COVER * scale)}
        fill={design.back.colour}
        className="stack-line"
      />
      <path d={layer(line(1.6, frontZ, glass), front * scale - glass)} fill="#1b1d22" />
      <path d={layer(line(1.6, frontZ, glass), 2.2)} fill={design.display.wallpaperColour} />
      <path
        d={layer(line(start(shape.glass), frontZ), glass)}
        fill="url(#stack-glass)"
        className="stack-line"
      />
      <path d={rim} fill={design.frame.colour} className="stack-line" />
      <path
        d={rim}
        fill={design.frame.colour}
        className="stack-line"
        transform={`translate(${WIDE} 0) scale(-1 1)`}
      />
    </>
  );
}
