import { memo } from 'react';
import { edgeLayout } from '../../../design/layout';
import type { Hex, PhoneDesign } from '../../../design/types';
import { type Parts, whole } from './whole';

/** Room for the sound on either side, in millimetres. */
const AROUND = 38;

/** Where the sound comes out of this phone, lying on its side. */
export const SpeakerPicture = memo(function SpeakerPicture({
  body,
  details,
  inside,
  back,
  speakers,
}: Parts<'body' | 'details' | 'inside'> & {
  back: Hex;
  speakers: PhoneDesign['inside']['speakers'];
}) {
  const design = whole({ body, details, inside: { ...inside, speakers } });
  const [long, wide] = [body.height / 2, body.width / 2];
  const from = edgeLayout(design)
    .parts.filter((p) => p.kind === 'grille')
    .map((p) => ({ end: p.side === 'top' ? -1 : 1, y: -p.at }));
  // The second speaker of a pair is the one used for calls.
  if (speakers === 'stereo') from.push({ end: -1, y: 0 });
  return (
    <svg
      viewBox={`${-long - AROUND} ${-(long + AROUND) * 0.75} ${(long + AROUND) * 2} ${(long + AROUND) * 1.5}`}
      aria-hidden
    >
      <rect
        x={-long}
        y={-wide}
        width={long * 2}
        height={wide * 2}
        rx={body.radius}
        fill={back}
        stroke="#00000030"
      />
      <rect
        x={-long + 3}
        y={-wide + 3}
        width={long * 2 - 6}
        height={wide * 2 - 6}
        rx={Math.max(1, body.radius - 3)}
        fill="#17181c"
      />
      <g
        fill="none"
        stroke="var(--accent-line)"
        strokeWidth={speakers === 'loud' ? 7 : 4}
        strokeLinecap="round"
      >
        {from.map(({ end, y }) =>
          [10, 19, 28].map((r, i) => (
            <path
              key={`${end}${y}${r}`}
              opacity={1 - i * 0.25}
              d={`M${end * (long + r * 0.5)} ${y - r * 0.8}A${r} ${r} 0 0 ${end > 0 ? 1 : 0} ${end * (long + r * 0.5)} ${y + r * 0.8}`}
            />
          )),
        )}
      </g>
    </svg>
  );
});

/** What a tap feels like, as the motor moves. */
export const HapticPicture = memo(function HapticPicture({
  kind,
}: {
  kind: PhoneDesign['inside']['haptics'];
}) {
  const wave = (t: number) => {
    if (kind === 'none' || t < 0.12) return 0;
    const s = t - 0.12;
    // A spinning weight takes time to start and to stop. A precise motor does neither.
    return kind === 'basic'
      ? Math.min(1, s * 5) *
          Math.exp(-Math.max(0, s - 0.3) * 4) *
          Math.sin(s * 52) *
          (0.8 + 0.2 * Math.sin(s * 23))
      : Math.exp(-s * 13) * Math.sin(s * 46) * 1.3;
  };
  const line = Array.from(
    { length: 161 },
    (_, i) => `${6 + i * 0.55} ${(37.5 - wave(i / 160) * 26).toFixed(1)}`,
  );
  return (
    <svg viewBox="0 0 100 75" aria-hidden>
      <path d="M6 37.500H94" stroke="var(--line)" strokeWidth="1.500" />
      <path
        d={`M${line.join('L')}`}
        fill="none"
        stroke={kind === 'none' ? 'var(--muted)' : 'var(--accent-line)'}
        strokeWidth="2.600"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
});

const DROPS = [
  [18, 12],
  [34, 22],
  [66, 10],
  [82, 24],
  [25, 38],
  [76, 42],
  [12, 54],
  [88, 60],
] as const;

/** How wet it may get. */
export const WaterPicture = memo(function WaterPicture({
  kind,
  body,
  back,
}: { kind: PhoneDesign['inside']['water']; back: Hex } & Parts<'body'>) {
  const tall = 34;
  const w = (tall * body.width) / body.height;
  const under = kind === 'ip67' || kind === 'ip68';
  const y = kind === 'ip68' ? 33 : kind === 'ip67' ? 24 : 21;
  return (
    <svg viewBox="0 0 100 75" preserveAspectRatio="xMidYMid slice" aria-hidden>
      {under && (
        <path
          d="M0 12C8 9 16 9 25 12S42 15 50 12 67 9 75 12 92 15 100 12V75H0Z"
          fill="#3f9fc0"
          opacity="0.55"
        />
      )}
      <g transform={`rotate(${under ? 9 : 0} 50 ${y + tall / 2})`}>
        <rect
          x={50 - w / 2}
          y={y}
          width={w}
          height={tall}
          rx={(body.radius / body.height) * tall}
          fill={back}
          stroke="#00000040"
          strokeWidth="0.6"
        />
        <rect
          x={50 - w / 2 + 1}
          y={y + 1}
          width={w - 2}
          height={tall - 2}
          rx={(body.radius / body.height) * tall}
          fill="#17181c"
        />
      </g>
      {kind === 'splash' &&
        DROPS.map(([x, dy]) => (
          <path
            key={x}
            d={`M${x} ${dy}c3 4.500 4 6 4 8a4 4 0 0 1-8 0c0-2 1-3.500 4-8Z`}
            fill="#3f9fc0"
          />
        ))}
      {kind === 'none' && (
        <path
          d="M22 26c4 6 5.500 8 5.500 11a5.500 5.500 0 0 1-11 0c0-3 1.500-5 5.500-11ZM13 48 31 24"
          fill="none"
          stroke="var(--muted)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      )}
      {under && (
        <>
          <path
            d="M0 13.500C8 10.500 16 10.500 25 13.500S42 16.500 50 13.500 67 10.500 75 13.500 92 16.500 100 13.500V75H0Z"
            fill="#3f9fc0"
            opacity="0.3"
          />
          {[
            [72, 26, 1.8],
            [77, 18, 1.2],
            [70, 38, 1.3],
            [28, 30, 1.5],
            [24, 21, 1],
          ].map(([x, dy, r]) => (
            <circle key={x} cx={x} cy={dy} r={r} fill="none" stroke="#fff" strokeWidth="0.9" />
          ))}
          <path
            d={`M92 12V${kind === 'ip68' ? 70 : 41}M89 12H95M89 ${kind === 'ip68' ? 70 : 41}H95`}
            stroke="var(--ink)"
            strokeWidth="1.600"
            strokeLinecap="round"
          />
          <path
            d={kind === 'ip68' ? 'M89 26.500H93M89 41H93M89 55.500H93' : 'M89 26.500H93'}
            stroke="var(--ink)"
            strokeWidth="1.200"
          />
          {kind === 'ip68' && <path d="M0 71H100V75H0Z" fill="#c9b595" />}
        </>
      )}
    </svg>
  );
});
