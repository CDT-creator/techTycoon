import { useState } from 'react';
import { sound } from '../../../audio';
import { screenBox } from '../../../design/layout';
import { type Look, lookIn, looks } from '../../../design/selwick';
import type { PhoneDesign } from '../../../design/types';
import type { Show } from '../../../three/phone/screen';
import { paintFace } from '../../../three/phone/screenFace';
import { ordinary, paintLockScreen } from '../../design/pictures/lockScreen';
import { Painted } from '../../design/pictures/painted';
import { useShow } from './displayShow';

/** As wide as a miniature gets while there are few of them. */
const WIDE = 64;

/**
 * Every look the system has had so far, painted by the same hand as the phone. A tap puts
 * one on the phone on the bench, for as long as the page is open.
 */
export function Looks({ design }: { design: PhoneDesign }) {
  const now = lookIn(design.year);
  const [tried, setTried] = useState<Look | null>(null);
  // The phone may be moved to another year meanwhile.
  const look = tried && tried.from < now.from ? tried : now;
  const show: Show = {
    name: `look ${look.id}`,
    paint: (c, w, h, { inside, ...phone }) => {
      // None of the older looks knew a finger could be read through the screen.
      const then = { ...phone, year: look.from, inside: { ...inside, unlock: 'pin' as const } };
      c.drawImage(paintFace(then, w, h).canvas, 0, 0);
    },
  };
  useShow(look === now ? null : show);
  const next = looks.find(({ from }) => from > design.year);
  return (
    <>
      <div className="looks" role="radiogroup" aria-label="How the lock screen has looked">
        {looks
          .filter(({ from }) => from <= design.year)
          .map((l) => (
            <button
              key={l.id}
              type="button"
              role="radio"
              aria-checked={l === look}
              onClick={() => {
                if (l === look) return;
                sound('tick');
                setTried(l);
              }}
            >
              <Miniature year={l === now ? design.year : l.from} design={design} />
              <b>{l.name}</b>
              <span className="figure">{l.from}</span>
            </button>
          ))}
        {next && (
          <p className="looks-next">
            <b>Not yet</b>
            <span className="figure">{next.from}</span>
          </p>
        )}
      </div>
      <p className="software-say">{look.about}</p>
      {look !== now && (
        <p className="software-note">
          Only to look at. A phone of {design.year} is sold with {now.name}.
        </p>
      )}
    </>
  );
}

/** The look of a year on an ordinary phone of that year. */
function Miniature({ year, design }: { year: number; design: PhoneDesign }) {
  const { wallpaper, wallpaperColour } = design.display;
  const phone = ordinary(year, wallpaper, wallpaperColour);
  const { width, height, radius } = screenBox(phone);
  const round = radius + 3;
  return (
    <span
      className="looks-phone"
      style={{ borderRadius: `${(round / width) * 100}% / ${(round / height) * 100}%` }}
    >
      <Painted
        name={`look ${year} ${wallpaper} ${wallpaperColour}`}
        width={WIDE}
        height={Math.round((WIDE * height) / width)}
        paint={(c, w, h) => paintLockScreen(c, phone, w, h)}
      />
    </span>
  );
}
