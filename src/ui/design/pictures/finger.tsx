export const LIT = 'rgba(255,255,255,0.92)';

const FINGER = [
  'M-3 2.6C-3.4-1-2.4-3.6 0-3.6S3.6-1 3 3',
  'M-1.6 3.6C-2-.4-1.6-2.1 0-2.1S1.9-.4 1.5 4',
  'M0 4.2C.2 1.4 0 .6 0-.6',
];
export function Finger({
  x,
  y,
  size = 1,
  colour = LIT,
}: {
  x: number;
  y: number;
  size?: number;
  colour?: string;
}) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${size})`}
      fill="none"
      stroke={colour}
      strokeWidth="0.7"
      strokeLinecap="round"
    >
      {FINGER.map((d) => (
        <path key={d} d={d} />
      ))}
    </g>
  );
}
