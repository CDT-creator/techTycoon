import type { ReactNode } from 'react';
import type { Modem } from '../../../design/catalog/types';

/** The generation as the adverts say it: "4G+ with satellite" is 4G+. */
const sign = ({ name }: Modem) => /\dG\+?/.exec(name)?.[0] ?? name;

const GROUND = 67;
/** Where most masts stand and how high they reach. */
const X = 63;
const TOP = 28;

/** A mast of crossed steel. A small one stands for a cheap radio. */
function Mast({ x = X, top = TOP }: { x?: number; top?: number }) {
  const tall = GROUND - top;
  const at = (share: number, side: number) =>
    `${x + side * (1.2 + 7.5 * share)} ${top + tall * share}`;
  const steps = [0.1, 0.4, 0.68, 1];
  const braces = steps
    .slice(1)
    .map((s, i) => `M${at(steps[i]!, -1)}L${at(s, 1)}M${at(steps[i]!, 1)}L${at(s, -1)}`);
  return (
    <>
      <path
        d={`M${at(1, -1)}L${x} ${top}L${at(1, 1)}${braces.join('')}`}
        fill="none"
        stroke="var(--ink)"
        strokeOpacity="0.85"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx={x} cy={top - 4} r="3.4" fill="var(--ink)" />
    </>
  );
}

/** Waves on both sides of a mast. Far apart they carry a long way, close together they carry more. */
function Waves({ from = [X, TOP - 4], radii, thick = 2.8 }: WavesProps) {
  const [x, y] = from;
  return (
    <g fill="none" stroke="var(--glow)" strokeWidth={thick} strokeLinecap="round">
      {radii.map((r, i) =>
        [-1, 1].map((side) => (
          <path
            key={`${r}${side}`}
            opacity={1 - i * 0.17}
            d={`M${x + side * r * 0.8} ${y - r * 0.6}A${r} ${r} 0 0 ${side > 0 ? 1 : 0} ${x + side * r * 0.8} ${y + r * 0.6}`}
          />
        )),
      )}
    </g>
  );
}
interface WavesProps {
  from?: [number, number];
  radii: number[];
  thick?: number;
}

const HILLS = 'M0 67C14 52 24 50 34 58C44 48 60 46 74 57C84 50 94 52 100 58V67Z';
const HOUSE = 'M8 67V56L16 49L24 56V67ZM80 67V57L87 51L94 57V67Z';
const TOWN = 'M4 67V53H15V46H26V58H33V67ZM71 67V55H79V41H90V50H97V67Z';
const PEAK = 'M0 67L24 34L36 47L52 24L84 67Z';
const land = (d: string) => <path d={d} fill="var(--ink)" opacity="0.2" />;

/** The radio part of a first try: large, and hot enough to warm a pocket. */
const oven = (
  <>
    <circle cx="86" cy="45" r="16" fill="#ff6a2e" opacity="0.28" />
    <rect x="76" y="37" width="20" height="17" rx="2.5" fill="#ff7a3c" />
    <rect x="80" y="41" width="12" height="9" rx="1" fill="#7a1d08" />
    <path
      d="M80 33C78 30 82 28 80 25M86 33C84 30 88 28 86 25M92 33C90 30 94 28 92 25"
      fill="none"
      stroke="#ff9a5c"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </>
);
const phone = (x: number, y: number) => (
  <rect x={x - 4} y={y - 8} width="8" height="15" rx="1.8" fill="var(--ink)" />
);
const satellite = (
  <g transform="translate(76 15) rotate(-24)" fill="var(--ink)">
    <rect x="-4" y="-5" width="8" height="10" rx="1.6" />
    <path d="M-18-4H-6.5V4H-18ZM6.5-4H18V4H6.5Z" />
  </g>
);
const beam = (
  <path
    d="M71 23L56 40"
    stroke="var(--glow)"
    strokeWidth="2.8"
    strokeLinecap="round"
    strokeDasharray="0.1 5.4"
  />
);

/** What sets each radio apart: how far it carries, how much, and what it asks for. */
const SCENES: Record<string, ReactNode> = {
  '2g': [land(HILLS), <Mast />, <Waves radii={[13]} />],
  '2gFast': [land(HILLS), <Mast />, <Waves radii={[10, 16]} />],
  '3g': [land(HOUSE), <Mast />, <Waves radii={[10, 18]} />],
  '3gFast': [land(HOUSE), <Mast />, <Waves radii={[9, 14.5, 20]} />],
  '4gFirst': [<Mast x={50} />, <Waves from={[50, TOP - 4]} radii={[9, 15]} />, oven],
  '4g': [land(TOWN), <Mast />, <Waves radii={[9, 17, 25]} />],
  // Two signals, joined in one phone.
  '4gPlus': [
    <Mast x={18} top={40} />,
    <Mast x={86} top={30} />,
    <path
      d="M24 35C34 32 40 38 45 45M80 25C68 24 58 34 55 44"
      fill="none"
      stroke="var(--glow)"
      strokeWidth="3"
      strokeLinecap="round"
    />,
    phone(50, 56),
  ],
  '4gBasic': [land(TOWN), <Mast top={41} />, <Waves from={[X, 37]} radii={[9, 16]} thick={2} />],
  '5gFirst': [land(TOWN), <Mast x={46} />, <Waves from={[46, TOP - 4]} radii={[9]} />, oven],
  '5g': [land(TOWN), <Mast />, <Waves radii={[8, 14, 20, 26]} />],
  // A box on a lamp post: a great deal, as far as the corner.
  '5gWide': [
    <path
      d="M84 67V24C84 17 78 16 73 16"
      fill="none"
      stroke="var(--ink)"
      strokeWidth="2.6"
      strokeLinecap="round"
    />,
    <path d="M71 27L36 41V65L71 35Z" fill="var(--glow)" opacity="0.25" />,
    <path
      d="M69 28.500L40 43M69 30.500L40 48.500M69 32.500L40 54M69 34L40 60"
      stroke="var(--glow)"
      strokeWidth="2.2"
      strokeLinecap="round"
    />,
    <rect x="70" y="22" width="11" height="17" rx="2" fill="var(--ink)" />,
    phone(30, 54),
  ],
  '5gBasic': [
    land(TOWN),
    <Mast top={41} />,
    <Waves from={[X, 37]} radii={[8, 13.5, 19]} thick={2} />,
  ],
  '5gSatellite': [land(PEAK), satellite, beam, phone(50, 54)],
  // There and back before you notice.
  '5gPlus': [
    land(TOWN),
    <Mast />,
    <path
      d="M10 36H40M33 30L40 36L33 42M40 49H10M17 43L10 49L17 55"
      fill="none"
      stroke="var(--glow)"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />,
    <Waves radii={[9, 15]} />,
  ],
  '5gPlusSatellite': [
    land(PEAK),
    satellite,
    beam,
    phone(50, 54),
    <path
      d="M10 36H34A3 3 0 0 1 37 39V49A3 3 0 0 1 34 52H31V58L24 52H10A3 3 0 0 1 7 49V39A3 3 0 0 1 10 36Z"
      fill="var(--glow)"
    />,
  ],
};

/** The network a radio speaks to, and what it is like to live with. */
export function MastPicture({ modem }: { modem: Modem }) {
  return (
    <svg viewBox="0 0 100 75" aria-hidden>
      <path d={`M0 ${GROUND}H100V75H0Z`} fill="#000" opacity="0.22" />
      {[SCENES[modem.id]].flat().map((part, i) => (
        <g key={i}>{part}</g>
      ))}
      <text x="7" y="21" fontSize="18" fontWeight="700" fill="var(--ink)">
        {sign(modem)}
      </text>
    </svg>
  );
}
