import { memo } from 'react';
import { makerMark } from '../../../three/phone/board';
import { blank } from './painted';

const marks = new Map<string, string>();
/** The maker's mark as a stencil, so it takes the colour of what it is on. */
export function MakerMark({ maker, size }: { maker: string; size: number }) {
  let url = marks.get(maker);
  if (!url) {
    const c = blank(96, 96);
    c.scale(96, 96);
    c.fillStyle = c.strokeStyle = '#000';
    makerMark(c, maker);
    marks.set(maker, (url = `url(${c.canvas.toDataURL()})`));
  }
  return (
    <i
      className="parts-mark"
      style={{ width: size, height: size, maskImage: url, WebkitMaskImage: url }}
      aria-hidden
    />
  );
}

export const gigabytes = (gb: number) =>
  gb < 1 ? `${gb * 1024} MB` : gb >= 1024 ? `${gb / 1024} TB` : `${gb} GB`;

/** Memory is made of thin slices, stacked. More of them hold more. */
export const MemoryPicture = memo(function MemoryPicture({
  kind,
  gb,
}: {
  kind: 'ram' | 'storage';
  gb: number;
}) {
  const [least, most] = kind === 'ram' ? [0.125, 24] : [0.5, 2048];
  const count = 1 + Math.round((Math.log2(gb / least) / Math.log2(most / least)) * 7);
  const [top, left, right] =
    kind === 'ram' ? ['#2e3036', '#17181c', '#212228'] : ['#35506e', '#1c2c3e', '#26394f'];
  const y = (i: number) => 52 - i * 4.6;
  return (
    <svg viewBox="0 0 100 82" aria-hidden>
      <path d="M50 78 10 58 50 38 90 58Z" fill="#000" opacity="0.13" />
      {Array.from({ length: count }, (_, i) => (
        <g key={i} transform={`translate(50 ${y(i)})`}>
          <path d="M-34 0V3.4L0 20.4V17Z" fill={left} />
          <path d="M34 0V3.4L0 20.4V17Z" fill={right} />
          <path d="M-34 0 0-17 34 0 0 17Z" fill={top} />
          <path d="M-34 0 0 17 34 0" fill="none" stroke="#d6ae5e" strokeWidth="0.7" opacity="0.8" />
        </g>
      ))}
      <text
        transform={`translate(50 ${y(count - 1)}) matrix(0.89 0.445 -0.89 0.445 0 0)`}
        textAnchor="middle"
        y="4"
        fontSize="12"
        fontWeight="700"
        fill="#fff"
      >
        {gigabytes(gb)}
      </text>
    </svg>
  );
});
