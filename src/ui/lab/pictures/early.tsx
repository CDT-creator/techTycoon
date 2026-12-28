import type { Hex } from '../../../design/types';

/** The phone from behind with its lid set aside, and the battery where a thumb can get at it. */
export function OpenBackPicture({ back, frame }: { back: Hex; frame: Hex }) {
  return (
    <svg viewBox="0 0 100 75" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <g transform="rotate(-8 40 40)">
        <rect x="16" y="-8" width="46" height="92" rx="9" fill={frame} />
        <rect x="19" y="-5" width="40" height="86" rx="7" fill="#1b1c20" />
        <circle cx="39" cy="8" r="5" fill="#0a0a0c" stroke="#5c6068" strokeWidth="1.4" />
        <rect x="23" y="22" width="32" height="42" rx="3" fill="#e9e6de" />
        <path d="M28 31H46M28 36H40" stroke="#8b8d92" strokeWidth="2" strokeLinecap="round" />
        <path d="M29 22V18M34 22V18M39 22V18" stroke="#c9a55a" strokeWidth="2.4" />
      </g>
      <g transform="rotate(16 74 40)">
        <rect x="57" y="2" width="42" height="88" rx="8" fill="#000" opacity="0.28" />
        <rect
          x="55"
          y="0"
          width="42"
          height="88"
          rx="8"
          fill={back}
          stroke="#00000040"
          strokeWidth="0.8"
        />
        <circle
          cx="76"
          cy="13"
          r="5.4"
          fill="var(--panel-2)"
          stroke="#00000055"
          strokeWidth="0.8"
        />
      </g>
    </svg>
  );
}

/** A dial for stations, with the needle on one that comes in well. */
export function RadioPicture() {
  return (
    <svg viewBox="0 0 100 75" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <rect width="100" height="75" fill="#efe7d3" />
      <path
        d={Array.from({ length: 21 }, (_, i) => `M${10 + i * 4} 40V${i % 5 ? 46 : 51}`).join('')}
        stroke="#4b3f2c"
        strokeWidth="1.1"
      />
      <path d="M8 40H92" stroke="#4b3f2c" strokeWidth="1.4" />
      {[88, 93, 98, 103, 108].map((n, i) => (
        <text
          key={n}
          x={10 + i * 20}
          y="33"
          textAnchor="middle"
          fontSize="9.5"
          fontWeight="600"
          fill="#4b3f2c"
        >
          {n}
        </text>
      ))}
      <path d="M57 16V60" stroke="#d8452e" strokeWidth="2.4" strokeLinecap="round" />
      <text x="50" y="68" textAnchor="middle" fontSize="8" fontWeight="700" fill="#d8452e">
        FM
      </text>
    </svg>
  );
}
