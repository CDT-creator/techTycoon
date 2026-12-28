import type { PhoneDesign, Unlock } from '../../design/types';

const WATER = '#3f9fc0';
/** The phone stands in the middle of 80 by 80, this tall and with its head here. */
const TALL = 46;
const TOP = 15;
const FOOT = TOP + TALL;
const MIDDLE = 38;

/** Everything that opens a phone, as it is drawn on or beside the screen. */
const LOCKS: Record<Unlock, 'code' | 'finger' | 'key' | 'button' | 'face'> = {
  pin: 'code',
  home: 'button',
  rear: 'finger',
  side: 'key',
  underScreen: 'finger',
  face: 'face',
  faceAndUnder: 'face',
};

/**
 * What the extras of a phone come to, in one small drawing: how deep it may go, how loud
 * it is, how it opens, and what can be plugged in or pressed.
 */
export function PresetExtras({ phone }: { phone: PhoneDesign }) {
  const { body, back, inside, details } = phone;
  const wide = (TALL * body.width) / body.height;
  const [left, right] = [MIDDLE - wide / 2, MIDDLE + wide / 2];
  const round = (body.radius / body.height) * TALL;
  return (
    <svg viewBox="0 0 80 80" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <Water kind={inside.water} />
      <g fill="none" stroke="var(--glow)" strokeWidth="1.8" strokeLinecap="round">
        {details.headphone && (
          <path d={`M${left + 5} ${FOOT + 7}V${FOOT + 9}Q${left + 5} 75 ${left - 8} 75H-4`} />
        )}
        {details.headphone && <path strokeWidth="4" d={`M${left + 5} ${FOOT}V${FOOT + 5}`} />}
        {details.sideKey !== 'none' && (
          <path strokeWidth="3.4" d={`M${left - 0.6} ${TOP + 9}V${TOP + 14}`} />
        )}
        <Buzz kind={inside.haptics} {...{ left, right }} />
        <Sound speakers={inside.speakers} at={right - 6} />
      </g>
      <rect
        x={left}
        y={TOP}
        width={wide}
        height={TALL}
        rx={round}
        fill={back.colour}
        stroke="#00000055"
        strokeWidth="0.8"
      />
      <rect
        x={left + 1.4}
        y={TOP + 1.4}
        width={wide - 2.8}
        height={TALL - 2.8}
        rx={Math.max(1, round - 1.4)}
        fill="#17181c"
      />
      <Lock kind={LOCKS[inside.unlock]} right={right} />
    </svg>
  );
}

function Water({ kind }: { kind: PhoneDesign['inside']['water'] }) {
  if (kind === 'none') return null;
  if (kind === 'splash')
    return [
      [11, 20],
      [15, 45],
      [67, 14],
      [70, 38],
    ].map(([x, y]) => (
      <path key={x} d={`M${x} ${y}c3 4.5 4 6 4 8a4 4 0 0 1-8 0c0-2 1-3.5 4-8Z`} fill={WATER} />
    ));
  // Up to the waist, or right under.
  const y = kind === 'ip67' ? 36 : 8;
  return (
    <path
      d={`M0 ${y}q10-4 20 0t20 0t20 0t20 0V80H0Z`}
      fill={WATER}
      opacity={kind === 'ip67' ? 0.6 : 0.75}
    />
  );
}

/** One wave for the speaker at the foot, a second one for a pair, and doubled for four. */
function Sound({ speakers, at }: { speakers: PhoneDesign['inside']['speakers']; at: number }) {
  const rings = speakers === 'quad' || speakers === 'loud' ? [5, 9, 13] : [5, 9];
  return (
    <>
      {rings.map((r) => (
        <path
          key={r}
          d={`M${at - r * 0.8} ${FOOT + r * 0.6}A${r} ${r} 0 0 0 ${at + r * 0.8} ${FOOT + r * 0.6}`}
        />
      ))}
      {(speakers === 'stereo' || speakers === 'quad') &&
        rings.map((r) => (
          <path
            key={r}
            d={`M${MIDDLE - r * 0.8} ${TOP - r * 0.6}A${r} ${r} 0 0 1 ${MIDDLE + r * 0.8} ${TOP - r * 0.6}`}
          />
        ))}
    </>
  );
}

function Buzz({
  kind,
  left,
  right,
}: {
  kind: PhoneDesign['inside']['haptics'];
  left: number;
  right: number;
}) {
  if (kind === 'none') return null;
  const steps = kind === 'precise' ? [4, 8] : [4];
  return steps.flatMap((by) =>
    [left - by, right + by].map((x) => (
      <path key={x} opacity="0.8" d={`M${x} ${TOP + 20}l1.5 3l-3 4l3 4l-1.5 3`} />
    )),
  );
}

function Lock({ kind, right }: { kind: (typeof LOCKS)[Unlock]; right: number }) {
  const line = {
    fill: 'none',
    stroke: '#f7f3ec',
    strokeWidth: 1.4,
    strokeLinecap: 'round',
  } as const;
  switch (kind) {
    case 'code':
      return [30, 36, 42].flatMap((y) =>
        [-5, 0, 5].map((x) => (
          <circle key={`${x} ${y}`} cx={MIDDLE + x} cy={y} r="1.5" fill="#f7f3ec" />
        )),
      );
    case 'button':
      return <circle cx={MIDDLE} cy={FOOT - 5} r="2.8" {...line} />;
    case 'key':
      return <path d={`M${right + 0.6} ${TOP + 13}V${TOP + 21}`} {...line} strokeWidth="3.4" />;
    case 'finger':
      return (
        <path
          {...line}
          d={`M${MIDDLE - 5} 46v-3a5 5 0 0 1 10 0v2M${MIDDLE - 2.4} 47v-4a2.4 2.4 0 0 1 4.8 0v4M${MIDDLE} 43v5`}
        />
      );
    case 'face':
      return (
        <path
          {...line}
          d={`M${MIDDLE - 6} 32v-3h3M${MIDDLE + 6} 32v-3h-3M${MIDDLE - 6} 40v3h3M${MIDDLE + 6} 40v3h-3M${MIDDLE - 2.4} 38.5q2.4 1.6 4.8 0M${MIDDLE - 2.4} 34v0M${MIDDLE + 2.4} 34v0`}
        />
      );
  }
}
