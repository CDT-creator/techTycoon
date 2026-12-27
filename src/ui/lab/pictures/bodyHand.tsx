import { type ReactNode, useId } from 'react';

/**
 * A right hand of ordinary size round a phone, in millimetres. The phone's lower right
 * corner is at 0, 0 and stays in the palm, so a wider phone pushes the fingertips back
 * and a taller one grows out of reach, as they do in life.
 */
const PALM =
  'M-50 60C-54 36-64 26-68 2C-72-24-66-58-60-80L-8-92C8-80 20-62 25-40C31-20 30 2 27 20C24 34 26 46 28 60Z';
const THUMB =
  'M25-14C26-34 19-52 9-67C1-79-9-88-19-91.500C-27-94-33-89-31-82C-29-75-20-70-13-60C-6-50-3-38-3-24C-3-12 1-2 9 1C18 3 24-2 25-14Z';
const NAIL =
  'M-19-88.500C-24-90-28.500-87.500-28-83.500C-27-80-22-78-19-80C-16-82-15.500-87-19-88.500Z';
/** Lines where the thumb bends. */
const CREASE = 'M-7-66C-3-69 1-71 5-70M-1-30C6-34 15-34 22-30';
/** Little finger to index: how high each lies, how thick it is and how far it wraps round. */
const FINGERS = [
  { y: -19, thick: 14, reach: 70 },
  { y: -36, thick: 16, reach: 80 },
  { y: -54, thick: 17, reach: 84 },
  { y: -73, thick: 16.5, reach: 81 },
];
/** Where the thumb turns, and how far its tip gets without shuffling the phone. */
const TURN = { x: 10, y: -32, reach: 112 };

interface HandProps {
  width: number;
  height: number;
  /** The phone itself, drawn between the palm and the fingertips. */
  children: ReactNode;
}

export function Hand({ width, height, children }: HandProps) {
  const id = useId();
  const far = `M${-width}${-height}h${width}v${height}h${-width}Z`;
  const { x, y, reach } = TURN;
  const near = `M${x - reach} ${y}a${reach} ${reach} 0 1 0 ${reach * 2} 0a${reach} ${reach} 0 1 0 ${-reach * 2} 0Z`;
  return (
    <>
      <path d={PALM} className="hand-skin" />
      {children}
      <clipPath id={`${id}p`}>
        <path d={far} />
      </clipPath>
      <pattern
        id={`${id}h`}
        width="5"
        height="5"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(45)"
      >
        <path d="M0 0V5" className="hand-hatch" />
      </pattern>
      {/* What the thumb cannot get to. */}
      <g clipPath={`url(#${id}p)`}>
        <path d={far + near} fillRule="evenodd" fill={`url(#${id}h)`} />
        <path d={near} className="hand-arc" />
      </g>
      {FINGERS.map((f) => {
        const over = Math.max(0, Math.min(26, f.reach - width));
        const left = -width - 8.5;
        return (
          <rect
            key={f.y}
            x={left}
            y={f.y - f.thick / 2}
            width={8.5 + over}
            height={f.thick}
            rx={f.thick / 2}
            className="hand-skin"
            transform={`rotate(6 ${left} ${f.y})`}
          />
        );
      })}
      <path d={THUMB} className="hand-skin" />
      <path d={NAIL + CREASE} className="hand-nail" />
    </>
  );
}
