import type { Hex, PhoneDesign } from '../../../design/types';

/** A cat in one line. The same cat, whether a pen or a thumb drew it. */
const CAT =
  'M92 88C84 74 88 56 100 50 98 44 97 36 98 30L106 36C110 34 115 34 119 36L127 30C128 37 127 44 125 49 134 56 142 66 143 80 150 80 158 76 158 68 158 62 152 60 149 64M143 80C143 84 142 87 140 88H92';
const FACE =
  'M107 43V43.100M118 43V43.100M110.500 47.500C111.500 49 113.500 49 114.500 47.500M103 46 94 45M122 46 131 45';

/** What it is, for anybody unsure. */
const NAME =
  'M200 60C196 55 186 57 186 66 186 74 196 74 201 69 205 61 214 56 218 60 210 56 204 62 205 68 206 74 214 74 218 68L219 60C218 68 219 74 224 73 230 68 234 56 236 46 233 58 231 72 237 73 241 73 245 70 248 65M229 56H243';

/** A page of notes on the phone: neat with a pen, less so with a thumb. */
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
          key={stylus ? 'pen' : 'thumb'}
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
        {stylus ? <Pen colour={keyColour} /> : <Thumb />}
      </svg>
      <figcaption>{stylus ? 'With a pen' : 'With a thumb'}</figcaption>
    </figure>
  );
}

function Thumb() {
  return (
    <g strokeLinecap="round" fill="none">
      <path d="M176 90 214 142" stroke="#9d643f" strokeWidth="40" />
      <path d="M176 90 214 142" stroke="#d9a07a" strokeWidth="37.500" />
      <path d="M170 82 177 91.500" stroke="#f3cbb0" strokeWidth="19" />
      <path d="M187 114C193 108 199 105 206 104" stroke="#b67a55" strokeWidth="1.400" />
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
