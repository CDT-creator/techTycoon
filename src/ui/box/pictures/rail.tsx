import type { Company, Hex, PhoneDesign } from '../../../design/types';
import { mix, readable } from '../../../three/box/colour';
import { Mark } from '../Mark';
import { printedOn } from './paper';

/** Small live pictures for the row of sections, in the colours of the box. Drawn at 44 by 44. */

interface Inks {
  paper: Hex;
  shade: Hex;
  ink: Hex;
  inside: Hex;
  tray: Hex;
}
export function inksOf({ box }: PhoneDesign): Inks {
  const paper = printedOn(box.colour, box.stock);
  return {
    paper,
    shade: mix(paper, '#000000', 0.16),
    ink: readable(printedOn(box.accent, box.stock), paper, 1.35),
    inside: printedOn(box.inside, box.stock),
    tray: box.trayColour,
  };
}
interface IconProps {
  inks: Inks;
}

/** Three boxes in a row, the nearest in the player's colours. */
export const LooksIcon = ({ inks }: IconProps) => (
  <svg viewBox="0 0 44 44" aria-hidden>
    <rect x="21" y="5" width="16" height="25" rx="1.5" fill="#12452f" />
    <rect x="13.5" y="9" width="16" height="25" rx="1.5" fill="#ffc229" />
    <rect x="6" y="13" width="16" height="26" rx="1.5" fill={inks.paper} />
    <rect x="6" y="13" width="16" height="26" rx="1.5" className="box-hair" />
    <circle cx="14" cy="24" r="3.6" fill={inks.ink} />
  </svg>
);

/** A lid lifting off its base. */
export const BuildIcon = ({ inks }: IconProps) => (
  <svg viewBox="0 0 44 44" aria-hidden>
    <path d="M6 27 22 34.5V41L6 33.5Z" fill={inks.paper} />
    <path d="M38 27 22 34.5V41L38 33.5Z" fill={inks.shade} />
    <path d="M6 27 22 19.5 38 27 22 34.5Z" fill={inks.inside} />
    <path d="M6 12 22 19.5V25L6 17.5Z" fill={inks.paper} />
    <path d="M38 12 22 19.5V25L38 17.5Z" fill={inks.shade} />
    <path d="M6 12 22 4.5 38 12 22 19.5Z" fill={mix(inks.paper, '#ffffff', 0.18)} />
    <path d="M6 12 22 4.5 38 12v5.5L22 25 6 17.5Z M6 27v6.5L22 41l16-7.5V27" className="box-hair" />
  </svg>
);

/** A sheet with a corner turned up, on another. */
export const PaperIcon = ({ inks }: IconProps) => (
  <svg viewBox="0 0 44 44" aria-hidden>
    <rect x="11" y="5" width="25" height="30" rx="1.5" fill={inks.shade} />
    <path d="M7 9.5h25v18.5L22 39H7Z" fill={inks.paper} />
    <path
      d="M32 28 22 39c1.5-3 1.5-6 .5-9.5C26 30 29.5 29.5 32 28Z"
      fill={mix(inks.paper, '#000000', 0.3)}
    />
    <path d="M7 9.5h25v18.5L22 39H7Z" className="box-hair" />
  </svg>
);

/** The front of the box with a colour bar beside it, as printers use. */
export const PrintIcon = ({ inks, design }: IconProps & { design: PhoneDesign }) => (
  <svg viewBox="0 0 44 44" aria-hidden>
    <rect x="6" y="4" width="23" height="36" rx="1.5" fill={inks.paper} />
    <rect x="12" y="9" width="11" height="20" rx="2" fill={design.back.colour} />
    <path d="M9.5 35.5h8" stroke={inks.ink} strokeWidth="2.2" strokeLinecap="round" />
    <rect x="6" y="4" width="23" height="36" rx="1.5" className="box-hair" />
    {[inks.paper, inks.ink, inks.inside].map((colour, i) => (
      <g key={i}>
        <circle cx="37" cy={11 + i * 11} r="4" fill={colour} />
        <circle cx="37" cy={11 + i * 11} r="4" className="box-hair" />
      </g>
    ))}
  </svg>
);

/** The phone lying in its tray. */
export const InsideIcon = ({ inks, design }: IconProps & { design: PhoneDesign }) => (
  <svg viewBox="0 0 44 44" aria-hidden>
    <rect x="8" y="3" width="28" height="38" rx="2" fill={inks.inside} />
    <rect x="10.5" y="5.5" width="23" height="33" rx="1" fill={inks.tray} />
    <rect x="14.5" y="9" width="15" height="26" rx="3" fill={design.frame.colour} />
    <rect x="15.5" y="10" width="13" height="24" rx="2.2" fill="#111113" />
    {design.box.ribbon && <path d="M29.5 27.5h4v3.5l-2-.9-2 .9Z" fill={inks.ink} />}
    <rect x="8" y="3" width="28" height="38" rx="2" className="box-hair" />
  </svg>
);

/** A plug and its lead. */
export const ContentsIcon = ({ count }: { count: number }) => (
  <svg viewBox="0 0 44 44" aria-hidden>
    <path
      d="M12 15v11a9 9 0 0 0 18 0v-5a5 5 0 0 1 9 0v16"
      fill="none"
      stroke="var(--ink)"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    <rect x="7.5" y="8" width="9" height="11" rx="2.5" fill="var(--ink)" />
    <rect x="9.5" y="3" width="5" height="6" rx="1" fill="var(--muted)" />
    <circle cx="14" cy="36" r="7.5" fill="var(--panel-3)" />
    <text x="14" y="39.8" textAnchor="middle" className="box-count">
      {count}
    </text>
  </svg>
);

/** The sticker, with the company's own mark. */
export function SealIcon({ inks, company }: IconProps & { company: Company | null }) {
  const colour = readable(inks.ink, inks.paper, 1.25);
  const on = readable('#ffffff', colour, 1.8);
  return (
    <svg viewBox="0 0 44 44" aria-hidden>
      <circle cx="22" cy="22" r="17" fill={colour} />
      <circle cx="22" cy="22" r="14.5" fill="none" stroke={on} strokeWidth="0.9" />
      <Mark company={company} x="14" y="14" width="16" height="16" color={on} />
      <circle cx="22" cy="22" r="17" className="box-hair" />
    </svg>
  );
}
