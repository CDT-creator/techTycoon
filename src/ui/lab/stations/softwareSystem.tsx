import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { sound } from '../../../audio';
import { figuresOf } from '../../design/figures';
import { Icon, money } from '../../kit';
import { objects } from '../objects';
import type { StationProps } from '../station';
import { Looks } from './softwareLooks';
import { APPS_REACH_BACK, isWritten, type Version, versionIn } from './softwareVersions';

export function SystemPage({ design, expert }: StationProps) {
  const { year } = design;
  const now = versionIn(year);
  const licence = figuresOf(design).cost.lines.find((l) => /licence/i.test(l.label))?.amount;
  return (
    <>
      <header className="selwick">
        <SelwickMark />
        <div>
          <h3>Selwick {now.number}</h3>
          <p>The system you license, like nearly everybody else.</p>
        </div>
        {licence !== undefined && (
          <span>
            <b className="figure">{money(licence)}</b> a phone
          </span>
        )}
      </header>
      <Looks design={design} />
      <p className="software-note">
        Selwick printed paper diaries before it made systems, and kept the ribbon. It grows longer
        as the day goes on, and a pull opens the phone.
      </p>
      <News version={now} when={`New in ${now.number}`} />
      {isWritten(year + 1) && (
        <p className="software-note">
          Selwick {now.number + 1} arrives in September. A phone you still support has to be fitted
          to it.
        </p>
      )}
      {expert && <Before version={now} />}
      <OwnSystem />
    </>
  );
}

/** The maker's mark, invented like the maker: a diary ribbon folded into an S. */
function SelwickMark() {
  return (
    <svg className="selwick-mark" viewBox="0 0 60 60" aria-hidden>
      <defs>
        <linearGradient id="selwick" x1="0" x2="0.4" y1="0" y2="1">
          <stop offset="0" stopColor="#6d7bf2" />
          <stop offset="1" stopColor="#40369f" />
        </linearGradient>
      </defs>
      <rect width="60" height="60" rx="15" fill="url(#selwick)" />
      <path d="M17 24 28 13 46 36 35 47Z" fill="#d3b98a" />
      <path d="M28 13H49L44 18.500 49 24H17Z" fill="#fff6e2" />
      <path d="M35 47H11L16 41.500 11 36H46Z" fill="#fff6e2" />
    </svg>
  );
}

function News({ version, when }: { version: Version; when: string }) {
  return (
    <div className="software-news">
      <small>{when}</small>
      <b>{version.title}</b>
      <p>{version.about}</p>
    </div>
  );
}

/** The versions that apps still care about. */
function Before({ version }: { version: Version }) {
  const back = Array.from({ length: APPS_REACH_BACK }, (_, i) => version.year - 1 - i).filter(
    (year) => version.number - (version.year - year) >= 1,
  );
  if (!back.length) return null;
  return (
    <>
      <h3>Apps still run on</h3>
      {back.map((year) => {
        const old = versionIn(year);
        return <News key={year} version={old} when={`Selwick ${old.number}, ${year}`} />;
      })}
    </>
  );
}

/** Kept in the same drawer as everything else that is not here yet, with the honest reason. */
function OwnSystem() {
  const [open, setOpen] = useState(false);
  return (
    <div className="k-later" data-open={open || undefined}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          sound(open ? 'close' : 'lock');
          setOpen(!open);
        }}
      >
        <img src={objects.locked} alt="" />
        <span>
          <b>Not yet</b>
          <small>Your own system</small>
        </span>
        <Icon of={ChevronDown} size={18} />
      </button>
      {open && (
        <p className="software-later">
          Writing a system of your own comes in a later version of the game. No research card opens
          it, so do not go looking for one.
        </p>
      )}
    </div>
  );
}
