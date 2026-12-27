import type { ReactNode } from 'react';
import type { BuyerId } from '../../../design/types';

/**
 * Five people, drawn with one pen: flat shapes, light from the left, and a darker
 * tone down the right of everything. They stand 120 wide and 124 tall.
 */
interface Skin {
  light: string;
  shade: string;
  /** Nose, ears and the lines of a smile. */
  line: string;
}
const HEAD = 'M37 50C37 28 47 20 60 20S83 28 83 50C83 68 74 83 60 83S37 68 37 50Z';

function Head({ skin, children }: { skin: Skin; children: ReactNode }) {
  return (
    <>
      <path d="M49 72H71V92C71 98 65 103 60 103S49 98 49 92Z" fill={skin.shade} />
      <circle cx="36" cy="54" r="5.4" fill={skin.light} />
      <circle cx="84" cy="54" r="5.4" fill={skin.shade} />
      <path d={HEAD} fill={skin.light} />
      <path
        d="M66 20.6C77 24 83 32 83 50 83 68 74 83 60 83 72 76 76 64 75 48 74.5 36 72 26 66 20.6Z"
        fill={skin.shade}
      />
      {children}
      <path
        d="M60.5 53C61 58 63.5 60.5 62.5 62.4 61.8 63.6 59.6 63.8 58.2 63"
        fill="none"
        stroke={skin.line}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </>
  );
}

const DARK = '#231c1c';

function Eyes({ y = 52.5, gap = 9.6 }: { y?: number; gap?: number }) {
  return (
    <g fill={DARK}>
      <ellipse cx={60 - gap} cy={y} rx="2.2" ry="2.7" />
      <ellipse cx={60 + gap} cy={y} rx="2.2" ry="2.7" />
      <circle cx={60.8 - gap} cy={y - 1} r="0.75" fill="#fff" />
      <circle cx={60.8 + gap} cy={y - 1} r="0.75" fill="#fff" />
    </g>
  );
}
const Line = ({
  d,
  colour = DARK,
  width = 2.2,
}: {
  d: string;
  colour?: string;
  width?: number;
}) => (
  <path
    d={d}
    fill="none"
    stroke={colour}
    strokeWidth={width}
    strokeLinecap="round"
    strokeLinejoin="round"
  />
);
const Shoulders = ({ light, shade }: { light: string; shade: string }) => (
  <>
    <path d="M6 124C8 104 24 97 46 92L60 104 74 92C96 97 112 104 114 124Z" fill={light} />
    <path d="M74 92C96 97 112 104 114 124H88C88 110 82 100 74 92Z" fill={shade} />
  </>
);

/** Student. Headphones, a blunt fringe and one bright strand. */
const Mina = () => (
  <>
    <path
      d="M30 52C28 22 42 11 60 11S92 22 90 52L92 84C84 90 76 88 74 80H46C44 88 36 90 28 84Z"
      fill="#26212b"
    />
    <Shoulders light="#5d86b4" shade="#456a95" />
    <Head skin={{ light: '#efbd98', shade: '#dea37d', line: '#b97a58' }}>
      <ellipse cx="46" cy="62" rx="4.4" ry="2.8" fill="#e58f77" opacity="0.65" />
      <ellipse cx="75" cy="62" rx="4" ry="2.8" fill="#d97f66" opacity="0.65" />
      <Eyes y={54} />
      <path
        d="M51 68.5C55 71 65 71 69 68.5 68.4 75 64.4 77.4 60 77.4S51.6 75 51 68.5Z"
        fill="#7a2c2c"
      />
      <path d="M52.4 69.3C56 71 64 71 67.6 69.3L67 71.6C63 73 57 73 53 71.6Z" fill="#fff" />
    </Head>
    <path
      d="M34 56C31 30 42 15 60 15S89 30 86 56C84 52 83.5 48 83 43.5 68 46.5 52 46.5 37 43.5 36.5 48 36 52 34 56Z"
      fill="#322b38"
    />
    <path
      d="M71 17C82 21 88 34 86 56 84 52 83.5 48 83 43.5 80 44.2 77 44.7 74 45 75.4 34 74.4 24 71 17Z"
      fill="#26212b"
    />
    <path d="M42 21C38 27 36.6 34 37 43.5L43.4 44.6C42.6 34 44.4 26 48.6 17.4Z" fill="#35c2b4" />
    <path
      d="M30 100C32 84 42 86 44 96M90 100C88 84 78 86 76 96"
      fill="none"
      stroke="#d9553f"
      strokeWidth="5"
      strokeLinecap="round"
    />
    <rect
      x="33"
      y="92"
      width="14"
      height="21"
      rx="6.5"
      fill="#f26f55"
      transform="rotate(-14 40 102)"
    />
    <rect
      x="73"
      y="92"
      width="14"
      height="21"
      rx="6.5"
      fill="#c94b37"
      transform="rotate(14 80 102)"
    />
    <circle cx="25" cy="113" r="3.4" fill="#ffd25e" />
  </>
);

/** Everyday. A good beard, a warm jumper and a gold star from somebody small. */
const Tom = () => (
  <>
    <Shoulders light="#d99a2f" shade="#b87d1f" />
    <Head skin={{ light: '#f2c6a6', shade: '#e1aa87', line: '#c07f60' }}>
      <path
        d="M36.6 50C38 57 41 60 45 62 50 64.6 55 64 60 64S70 64.6 75 62C79 60 82 57 83.4 50 85 72 76 92 60 92S35 72 36.6 50Z"
        fill="#9b5a35"
      />
      <path d="M75 62C79 60 82 57 83.4 50 85 72 76 92 60 92 71 85 76 74 75 62Z" fill="#80472a" />
      <Eyes y={50.5} />
      <Line d="M45.4 43.6C48 41.8 52 41.8 54.4 43.4" colour="#80472a" width={2.8} />
      <Line d="M65.6 43.4C68 41.8 72 41.8 74.6 43.6" colour="#80472a" width={2.8} />
      <path
        d="M52.6 70.6C57 73.6 63 73.6 67.4 70.6 66 76 63 77.6 60 77.6S54 76 52.6 70.6Z"
        fill="#f8efe6"
      />
    </Head>
    <path
      d="M36.4 50C34 32 40 17 56 14.6 72 12 86 22 83.8 50 82 44 81.4 38 78 33 70 31 62 33 54 29.6 48 32 40 36 36.4 50Z"
      fill="#6d4a35"
    />
    <path
      d="M68 15C80 18.6 85.4 30 83.8 50 82 44 81.4 38 78 33 75 32.2 72.6 32 70 31.8 71.6 26 71 20 68 15Z"
      fill="#573928"
    />
    <path
      d="M36.6 44C35.4 48 35.6 52 36.6 56L39.6 46ZM83.4 44C84.6 48 84.4 52 83.4 56L80.4 46Z"
      fill="#a9a29a"
    />
    <path d="M44 93C50 101 70 101 76 93L79 98C72 108 48 108 41 98Z" fill="#eab04a" />
    <Line d="M18 119H42M80 119H100M22 112H40M82 112H96" colour="#eab04a" width={1.6} />
    <path
      d="M91 100.4 93 104.6 97.6 105.2 94.2 108.4 95.2 113 91 110.6 86.8 113 87.8 108.4 84.4 105.2 89 104.6Z"
      fill="#ffe08a"
    />
  </>
);

/** Creator. Locs tied up high, wire glasses and a camera on a woven strap. */
const Ayo = () => (
  <>
    <Shoulders light="#3f7a5c" shade="#2f6049" />
    <path d="M46 92 60 104 74 92 71 88H49Z" fill="#f1e6d2" />
    <path d="M42 28C36 14 44 4 54 7 56 0 68 0 69 7 80 4 86 15 78 28Z" fill="#2a2022" />
    <Head skin={{ light: '#84513a', shade: '#6c3f2d', line: '#4b291d' }}>
      <Eyes y={53} />
      <Line d="M45 43.6C48 41.4 52 41.6 54.6 43" colour="#2a2022" width={2.4} />
      <Line d="M65.4 43C68 41.6 72 41.4 75 43.6" colour="#2a2022" width={2.4} />
      <Line d="M53.6 71.4C57.4 74.4 63.6 74.2 67.6 70.2" colour="#3f1f17" width={2.3} />
      <circle
        cx="49.6"
        cy="53.4"
        r="8.4"
        fill="#fff"
        fillOpacity="0.1"
        stroke="#e9c46a"
        strokeWidth="1.8"
      />
      <circle
        cx="70.4"
        cy="53.4"
        r="8.4"
        fill="#fff"
        fillOpacity="0.1"
        stroke="#e9c46a"
        strokeWidth="1.8"
      />
      <Line
        d="M58 52C59.2 50.8 60.8 50.8 62 52M41.2 52 36.4 50.4M78.8 52 83.6 50.4"
        colour="#e9c46a"
        width={1.8}
      />
    </Head>
    <path
      d="M36.4 47C35 32 43 17.6 60 17.6S85 32 83.6 47C81 40 78 36.4 73 33.4 65 30 55 30 47 33.4 42 36.4 39 40 36.4 47Z"
      fill="#2a2022"
    />
    <Line
      d="M47 31C48 26 50 22 53 18M56 29.6C56.4 25 57 21.6 58.4 17.8M65 29.8C64.8 25 64.2 21.6 63.2 17.8M74 32.6C73 27 71 22.6 68.4 18.6M50 12C54 15.6 66 15.6 70 11.6"
      colour="#4a3a3a"
      width={1.7}
    />
    <path d="M28 98 56 124H66L36 95.4Z" fill="#e06a4a" />
    <path d="M92 98 64 124H54L84 95.4Z" fill="#c9553a" />
    <Line
      d="M36 101 40.6 98.6M43 107.4 47.6 105M50 114 54.6 111.6M84 101 79.4 98.6M77 107.4 72.4 105M70 114 65.4 111.6"
      colour="#ffd98a"
      width={2}
    />
    <rect x="43" y="113" width="34" height="14" rx="3" fill="#23262a" />
    <circle cx="60" cy="121" r="6.6" fill="#3b4148" stroke="#8b949c" strokeWidth="1.6" />
  </>
);

/** Power user. Freckles, a cycling cap with the peak up and somewhere to be. */
const Rhys = () => (
  <>
    <path
      d="M34 56C27 52 27 43 32 40 28 33 33 26 40 27H80C87 26 92 33 88 40 93 43 93 52 86 56Z"
      fill="#cc6a33"
    />
    <Shoulders light="#7d6be0" shade="#6252c2" />
    <path
      d="M14 112C30 104 44 104 60 111 76 104 90 104 106 112L109 118.6C92 110.6 76 110.6 60 118 44 110.6 28 110.6 11 118.6Z"
      fill="#f4f0ff"
    />
    <Head skin={{ light: '#f7d0b4', shade: '#e8b494', line: '#c98a68' }}>
      <Eyes y={54} />
      <Line d="M45.6 46C48.6 44 52 44.4 54.4 46.4" colour="#b85a28" width={2.6} />
      <Line d="M65.6 45C68 42.6 72 42.4 74.6 44.4" colour="#b85a28" width={2.6} />
      <g fill="#d08c66">
        {[
          [44, 62],
          [47.4, 60],
          [49, 63.6],
          [52, 61.4],
          [68, 61.4],
          [71, 63.8],
          [73, 60.2],
          [76, 62.6],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="0.95" />
        ))}
      </g>
      <path
        d="M50 68.6C56 70.4 64 70 71 66.4 71 73.6 66 78 60.4 78S51.2 74.6 50 68.6Z"
        fill="#7a2c2c"
      />
      <path d="M51 69.4C57 71 64 70.4 70 67.6L69.6 70.4C64 72.8 57 73.2 52 71.8Z" fill="#fff" />
    </Head>
    <path d="M35 42C33 24 44 13 60 13S87 24 85 42C70 36 50 36 35 42Z" fill="#f4f0ff" />
    <path
      d="M67 13.6C80 17 86.4 27 85 42 81 40.4 77.4 39.3 73.6 38.5 75 29 73 20 67 13.6Z"
      fill="#d6cdf5"
    />
    <path d="M54 13.4H66L67.6 37.4C62 36.9 58 36.9 52.4 37.4Z" fill="#ff8a4c" />
    <path d="M39 41C44 29 50 26.4 60 26.4S76 29 81 41C68 36.4 52 36.4 39 41Z" fill="#5b4bbd" />
    <Line d="M42 39.4C54 35.6 66 35.6 78 39.4" colour="#3f3391" width={2.2} />
  </>
);

/** Business. A silver streak, glasses where she can find them, and a pen that works. */
const Farah = () => (
  <>
    <circle cx="60" cy="13.4" r="11.4" fill="#2e2527" />
    <Shoulders light="#23675f" shade="#184f49" />
    <path d="M47 91 60 119 73 91 66 88H54Z" fill="#f3ead9" />
    <path
      d="M46 91.6 37 97 47 109 42 112.6 58.6 124H60V119ZM74 91.6 83 97 73 109 78 112.6 61.4 124H60V119Z"
      fill="#2f8076"
    />
    <Head skin={{ light: '#d29b70', shade: '#ba8157', line: '#8f5a38' }}>
      <Eyes y={53.4} />
      <Line d="M44.8 45.4C47.6 42.8 52 42.6 54.8 44.4" colour="#2e2527" width={2.4} />
      <Line d="M65.2 42.6C68 39.8 72.6 39.8 75.4 43" colour="#2e2527" width={2.4} />
      <path
        d="M52.4 70.6C55.4 69 58 68.6 60 69.4 62 68.6 64.6 69 67.6 70.2 65.4 74.4 62.6 75.4 60 75.4S54.6 74.4 52.4 70.6Z"
        fill="#a8433c"
      />
      <Line d="M52.8 70.8C57 71.8 63 71.8 67.4 70.4" colour="#7c2b28" width={1.3} />
    </Head>
    <path
      d="M36 54C33 34 40 15 60 15S87 34 84 54C82.4 44 78 34 68 27.6 58 35 42 38 36 54Z"
      fill="#2e2527"
    />
    <path d="M52 16C44 21 40 30 38.6 44 45 36 57 34 65.4 29 62 26 60 24 58.4 18Z" fill="#c9c4c0" />
    <Line d="M55 17.6C49 23 45 30 43.4 38.4" colour="#96908c" width={1.4} />
    <g fill="none" stroke="#f0b55a" strokeWidth="2.1">
      <rect
        x="39.6"
        y="19"
        width="17"
        height="10.6"
        rx="5"
        transform="rotate(-8 48 24)"
        fill="#fff"
        fillOpacity="0.2"
      />
      <rect
        x="63.4"
        y="19"
        width="17"
        height="10.6"
        rx="5"
        transform="rotate(8 72 24)"
        fill="#fff"
        fillOpacity="0.2"
      />
      <path d="M56.6 22.4C58.6 20.8 61.4 20.8 63.4 22.4" />
    </g>
    <circle cx="36" cy="63.6" r="3" fill="#f0b55a" />
    <circle cx="84" cy="63.6" r="3" fill="#d1963c" />
    <path d="M85 109 101 107.6 101.8 124H86Z" fill="#1c5852" />
    <Line d="M92.4 101 93 108.4" colour="#f0b55a" width={2.6} />
  </>
);

const people: Record<BuyerId, () => ReactNode> = {
  students: Mina,
  everyday: Tom,
  creators: Ayo,
  power: Rhys,
  business: Farah,
};

/** The face of a group of buyers. `round` is the small one beside a name. */
export function Face({ id, round = false }: { id: BuyerId; round?: boolean }) {
  const Person = people[id];
  return (
    <svg
      className={round ? 'aim-dot' : 'aim-face'}
      viewBox={round ? '27 10 66 66' : '0 -4 120 128'}
      preserveAspectRatio="xMidYMax meet"
      aria-hidden
    >
      <Person />
    </svg>
  );
}
