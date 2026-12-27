import type { Hex, PhoneDesign } from '../../../design/types';

/** A cat in one line. The same cat, whether a pen or a finger drew it. */
const CAT =
  'M92 88C84 74 88 56 100 50 98 44 97 36 98 30L106 36C110 34 115 34 119 36L127 30C128 37 127 44 125 49 134 56 142 66 143 80 150 80 158 76 158 68 158 62 152 60 149 64M143 80C143 84 142 87 140 88H92';
const FACE =
  'M107 43V43.100M118 43V43.100M110.500 47.500C111.500 49 113.500 49 114.500 47.500M103 46 94 45M122 46 131 45';

/** What it is, for anybody unsure. */
const NAME =
  'M200 60C196 55 186 57 186 66 186 74 196 74 201 69 205 61 214 56 218 60 210 56 204 62 205 68 206 74 214 74 218 68L219 60C218 68 219 74 224 73 230 68 234 56 236 46 233 58 231 72 237 73 241 73 245 70 248 65M229 56H243';

/** A page of notes on the phone: neat with a pen, less so with a finger. */
export function Notepad({ design }: { design: PhoneDesign }) {
  const { details, frame, front } = design;
  const { stylus, keyColour } = details;
  return (
    <figure className="notepad" data-pen={stylus || undefined}>
      <svg viewBox="0 0 328 104" aria-hidden>
        <rect x="18" y="12" width="292" height="150" rx="16" fill={frame.colour} />
        <rect x="21" y="15" width="286" height="144" rx="13" fill={front.colour} />
        <rect x="34" y="20" width="260" height="130" rx="4" fill="#f6f1e4" />
        <path d="M34 44H294M34 66H294M34 88H294" stroke="#c9d5d8" strokeWidth="0.8" />
        <g
          key={stylus ? 'pen' : 'finger'}
          transform="translate(18 0)"
          className="notepad-ink"
          fill="none"
          stroke="#25324f"
          strokeWidth={stylus ? 1.7 : 6}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path
            d={CAT}
            pathLength="100"
            transform={stylus ? undefined : 'translate(6 2) skewX(-5)'}
          />
          <path d={FACE} pathLength="100" strokeWidth={stylus ? 1.7 : 4} />
          {stylus && <path d={NAME} pathLength="100" strokeWidth="1.5" />}
        </g>
        {stylus ? <Pen colour={keyColour} /> : <Hand />}
      </svg>
      <figcaption>{stylus ? 'With the pen' : 'With a finger'}</figcaption>
    </figure>
  );
}

/** A right hand from behind, its first finger at 0, 0 and pointing up before it is turned. */
const HAND = {
  palm: 'M-9 60C-17 74-20 92-19 140H62C63 108 62 86 53 66C44 56 4 52-9 60Z',
  /** Three fingers folded away, the little one first so that the others overlap it. */
  folded: [
    'M37 88C36 76 37 64 38 58C41 50 51 51 53 59C55 68 55 78 54 90',
    'M23 86C22 70 22 58 23.500 51C26 43 38 43 40 51C41.500 60 41 74 40 88',
    'M8 84C7 66 7 54 8.500 46C11 37 23.500 37 25.500 46C27 56 26 72 25.500 86',
  ],
  finger:
    'M-9.500 74C-10.500 60-8.500 50-9.200 40C-10.300 34-9 24-8.300 9C-7.500-3 7.500-3 8.300 9C9 24 10.300 34 9.200 40C8.500 50 10.500 60 10 74',
  thumb: 'M-19 112C-31 100-33 84-26 72C-21 64-12 67-12.500 76C-13 86-9 94-3 102',
  nail: 'M-5 4.500C-5-.500 5-.500 5 4.500V10C5 13.500-5 13.500-5 10Z',
  creases:
    'M-5 25C-2 26.500 2 26.500 5 25M-5.500 28C-2 29.500 2 29.500 5.500 28M-5 47.500C-2 49 2 49 5 47.500',
};

function Hand() {
  return (
    <g transform="translate(171 80) rotate(-46) scale(1.15)" className="notepad-hand">
      <path d={HAND.palm} />
      {HAND.folded.map((d) => (
        <path key={d} d={d} />
      ))}
      <path d={HAND.thumb} />
      <path d={HAND.finger} />
      <path d={HAND.nail} className="notepad-nail" />
      <path d={HAND.creases} fill="none" />
    </g>
  );
}

function Pen({ colour }: { colour: Hex }) {
  return (
    <g transform="translate(267 66) rotate(38)">
      <path d="M0 0 3.500-10H-3.500Z" fill="#23262a" />
      <rect x="-4" y="-74" width="8" height="64" rx="1.500" fill={colour} />
      <rect x="-4" y="-74" width="2.600" height="64" fill="#fff" opacity="0.35" />
      <rect x="1.800" y="-74" width="2.200" height="64" fill="#000" opacity="0.25" />
      <rect x="-1.200" y="-34" width="2.400" height="13" rx="1" fill="#000" opacity="0.35" />
    </g>
  );
}

/** A till, and this phone held over it. */
export function TillPicture({ body, colour }: { body: PhoneDesign['body']; colour: Hex }) {
  const tall = 26;
  const wide = (tall * body.width) / body.height;
  return (
    <svg viewBox="0 0 62 46" aria-hidden>
      <path d="M8 46V31A3 3 0 0 1 11 28H39A3 3 0 0 1 42 31V46Z" fill="#23262a" />
      <rect x="12" y="32" width="26" height="8" rx="1.500" fill="#9fd8c4" />
      <g fill="none" stroke="var(--glow)" strokeWidth="1.800" strokeLinecap="round">
        <path d="M21 25A5 5 0 0 1 29 25" />
        <path d="M17.500 21A10 10 0 0 1 32.500 21" opacity="0.6" />
      </g>
      <rect
        x="34"
        y="2"
        width={wide}
        height={tall}
        rx="2.600"
        fill={colour}
        stroke="#000"
        strokeOpacity="0.35"
        strokeWidth="0.8"
        transform="rotate(58 40 14)"
      />
    </svg>
  );
}
