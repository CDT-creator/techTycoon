import type { Modem } from '../../../design/catalog/types';

/** The generation as the adverts say it: "4G+ with satellite" is 4G+. */
const sign = ({ name }: Modem) => /\dG\+?/.exec(name)?.[0] ?? name;

/** A mast, with one more wave for each step the network has come. */
export function MastPicture({ modem }: { modem: Modem }) {
  const waves = Math.round((modem.generation - 1.4) * 1.3);
  return (
    <svg viewBox="0 0 100 75" aria-hidden>
      <path d="M8 67H44" stroke="#000" strokeOpacity="0.28" strokeWidth="3" strokeLinecap="round" />
      <path
        d="M17 66 26 27 35 66M20 53H32M22.500 42H29.500M20 53 29.500 42M32 53 22.500 42M17 66 32 53M35 66 20 53"
        fill="none"
        stroke="var(--ink)"
        strokeOpacity="0.85"
        strokeWidth="1.700"
        strokeLinejoin="round"
      />
      <circle cx="26" cy="22" r="3.800" fill="var(--ink)" />
      <g fill="none" stroke="var(--glow)" strokeWidth="2.900" strokeLinecap="round">
        {Array.from({ length: waves }, (_, i) => {
          const r = 10 + i * 7;
          return (
            <path
              key={i}
              opacity={1 - i * 0.12}
              d={`M${26 + r * 0.8} ${22 - r * 0.6}A${r} ${r} 0 0 1 ${26 + r * 0.8} ${22 + r * 0.6}`}
            />
          );
        })}
      </g>
      <text x="93" y="66" textAnchor="end" fontSize="21" fontWeight="700" fill="var(--ink)">
        {sign(modem)}
      </text>
      {modem.id.endsWith('atellite') && (
        <g transform="translate(83 14) rotate(-28)" fill="var(--ink)">
          <rect x="-3.500" y="-4.500" width="7" height="9" rx="1.500" />
          <path d="M-14-3.500H-5.500V3.500H-14ZM5.500-3.500H14V3.500H5.500Z" />
        </g>
      )}
    </svg>
  );
}
