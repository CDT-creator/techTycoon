import type { PhoneDesign } from '../../../design/types';
import { autumnOf, lookIn, looksBy } from '../../../design/selwick';
import { type Version, versionIn } from '../../../design/versions';
import { figuresOf } from '../../design/figures';
import { money } from '../../kit';
import { Plain } from '../Plain';
import type { StationProps } from '../station';
import { Looks, Miniature } from './softwareLooks';
import { APPS_REACH_BACK } from './softwareVersions';

/**
 * The looks of its lock screen, once there is more than one to compare. The only thing to decide
 * here is the promise, so until then the system stands above that.
 */
export const hasPast = (design: PhoneDesign) => looksBy(design).length > 1;

export function SystemPage({ design, expert }: StationProps) {
  const now = versionIn(design);
  return (
    <>
      <Selwick design={design} />
      <Looks design={design} />
      <p className="software-note">
        Selwick printed paper diaries before it made systems, and kept the ribbon. It grows longer
        as the day goes on, and a pull opens the phone.
      </p>
      <News version={now} when={`New in ${now.number}`} />
      {expert && <Before version={now} />}
    </>
  );
}

/** Whose system it is, and what it asks for each phone. */
export function Selwick({ design }: { design: PhoneDesign }) {
  const licence = figuresOf(design).cost.lines.find((l) => /licence/i.test(l.label))?.amount;
  return (
    <header className="selwick">
      <SelwickMark />
      <div>
        <h3>Selwick {versionIn(design).number}</h3>
        <p>The system you license, like nearly everybody else.</p>
      </div>
      {licence !== undefined && (
        <span>
          <b className="figure">{money(licence)}</b> a phone
        </span>
      )}
    </header>
  );
}

/** The system of a year with one look: what it is wrapped in, and what it brought. */
export function SelwickNow({ design }: { design: PhoneDesign }) {
  const now = versionIn(design);
  const look = lookIn(design);
  return (
    <>
      <Plain name={look.name} picture={<Miniature year={autumnOf(design)} design={design} />}>
        {look.about}
      </Plain>
      <News version={now} when={`New in ${now.number}`} />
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
        const old = versionIn({ year });
        return <News key={year} version={old} when={`Selwick ${old.number}, ${year}`} />;
      })}
    </>
  );
}
