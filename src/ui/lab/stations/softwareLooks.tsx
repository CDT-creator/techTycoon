import { useMemo } from 'react';
import type { PhoneDesign } from '../../../design/types';
import { paintWallpaper } from '../../../three/phone/screen';
import { looks, lookOf } from './softwareVersions';

const WIDE = 60;
/** How tall screens were for their width when each look began. */
const TALL = [90, 107, 118, 124];

/** The four looks the system has had, on small screens with this phone's own wallpaper. */
export function Looks({ design }: { design: PhoneDesign }) {
  const { wallpaper, wallpaperColour } = design.display;
  const paper = useMemo(() => {
    const c = document.createElement('canvas');
    [c.width, c.height] = [120, 250];
    paintWallpaper(c.getContext('2d')!, 120, 250, wallpaper, wallpaperColour);
    return c.toDataURL('image/jpeg', 0.85);
  }, [wallpaper, wallpaperColour]);
  const now = lookOf(design.year);
  return (
    <ol className="looks" aria-label="How the lock screen has looked">
      {looks.map((look, i) => (
        <li key={look.name} data-now={i === now || undefined} data-later={i > now || undefined}>
          <svg viewBox="0 0 64 128" aria-hidden>
            <rect
              x="0.5"
              y={127 - TALL[i]! - 3.5}
              width="63"
              height={TALL[i]! + 3}
              rx={4 + i * 2}
              fill="#0b0c14"
              stroke="#fff"
              strokeOpacity="0.3"
            />
            {i <= now && (
              <svg
                x="2"
                y={125 - TALL[i]!}
                width={WIDE}
                height={TALL[i]}
                viewBox={`0 0 ${WIDE} ${TALL[i]}`}
              >
                <image
                  href={paper}
                  width={WIDE}
                  height={TALL[i]}
                  preserveAspectRatio="xMidYMid slice"
                />
                <Face look={i} tall={TALL[i]!} />
              </svg>
            )}
          </svg>
          <b>{i > now ? 'Not yet' : look.name}</b>
          <span className="figure">{look.from}</span>
        </li>
      ))}
    </ol>
  );
}

/** The clock and the way in, drawn the way each look draws them. */
function Face({ look, tall }: { look: number; tall: number }) {
  const clock = { x: WIDE / 2, textAnchor: 'middle', fill: '#fff' } as const;
  switch (look) {
    case 0:
      return (
        <>
          <rect width={WIDE} height="25" fill="#101218" opacity="0.62" />
          <rect width={WIDE} height="12.5" fill="#fff" opacity="0.16" />
          <text {...clock} y="16" fontSize="14" fontWeight="500">
            10:24
          </text>
          <rect y={tall - 19} width={WIDE} height="19" fill="#101218" opacity="0.62" />
          <rect
            x="5"
            y={tall - 15}
            width={WIDE - 10}
            height="11"
            rx="3"
            fill="#000"
            opacity="0.5"
          />
          <rect x="6" y={tall - 14} width="16" height="9" rx="2.500" fill="#e8eaee" />
          <path
            d={`M10 ${tall - 9.5}h7m-2.500-2.500 2.500 2.500-2.500 2.500`}
            fill="none"
            stroke="#555c6b"
            strokeWidth="1.300"
          />
        </>
      );
    case 1:
      return (
        <>
          <text {...clock} y="31" fontSize="21" fontWeight="400" letterSpacing="-0.8">
            10:24
          </text>
          <path
            d={`M26 ${tall - 7}l4-2 4 2`}
            fill="none"
            stroke="#fff"
            strokeWidth="1"
            strokeLinecap="round"
          />
        </>
      );
    case 2:
      return (
        <>
          <text {...clock} y="30" fontSize="18" fontWeight="550" letterSpacing="-0.5">
            10:24
          </text>
          <rect x="4" y="42" width={WIDE - 8} height="19" rx="3.500" fill="#fff" opacity="0.88" />
          <rect x="7.500" y="45.500" width="5" height="5" rx="1.300" fill="#5b6cc7" />
          <path
            d="M15 48H30M8 56.500H46"
            stroke="#1d1e21"
            strokeWidth="1.700"
            strokeLinecap="round"
            opacity="0.7"
          />
          <rect x="20" y={tall - 4} width="20" height="1.200" rx="0.600" fill="#fff" />
        </>
      );
    default:
      return (
        <>
          <text {...clock} y="33" fontSize="22" fontWeight="700" letterSpacing="-0.9">
            10:24
          </text>
          <circle cx="12" cy="45" r="5" fill="#fff" opacity="0.28" />
          <circle cx="24" cy="45" r="5" fill="#fff" opacity="0.28" />
          <rect x="32" y="40" width="22" height="10" rx="3" fill="#fff" opacity="0.28" />
          <circle cx="11" cy={tall - 12} r="4.500" fill="#12131a" opacity="0.5" />
          <circle cx={WIDE - 11} cy={tall - 12} r="4.500" fill="#12131a" opacity="0.5" />
          <rect x="20" y={tall - 4} width="20" height="1.200" rx="0.600" fill="#fff" />
        </>
      );
  }
}
