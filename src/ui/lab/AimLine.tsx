import { ChevronDown } from 'lucide-react';
import { useAppSize } from '../../app/turn';
import type { Fit } from '../../design/buyers';
import type { StationId } from '../../design/stations';
import type { PhoneDesign } from '../../design/types';
import { scoreNames } from '../device/phones';
import { cx, Icon, signed } from '../kit';
import { MADE_HERE } from './ScoreSums';
import './sheet/aimLine.css';
import { Face } from './sheet/Face';
import { called, capital, fitFor, MOST_FIT } from './sheet/people';
import { useAim } from './sheet/useAim';
import { useTrying } from './trying';
import { useChanges } from './useChanges';

interface AimLineProps {
  station: StationId;
  design: PhoneDesign;
}

/** On a phone held sideways the line shares its row with the switch beside it, so it is shorter. */
const LOW = 400;
const NARROW = 900;
/** Points of Fit from which something they mind has a line of its own, whatever the bench. */
const WEIGHTY = 0.1;
const mindedMost = ({ tastes }: Fit) => tastes.find((t) => t.effect <= -WEIGHTY);

/** What a change that is being tried makes them like or mind, if they had no word for it before. */
const newIn = (before: Fit, after: Fit) =>
  after.tastes.find((t) => !before.tastes.some((old) => old.text === t.text));

/** What the buyers this phone is for want from this bench, how near it is, and what puts them off. */
export function AimLine({ station, design }: AimLineProps) {
  const { ask, dialog } = useAim(design);
  const tried = useTrying((s) => s.phone);
  const { aim } = design;
  const { width, height } = useAppSize();
  const low = height < LOW;
  // Looks have no score of their own, so there it is the phone as a whole.
  const score = MADE_HERE[station];
  const read = ({ value, lines }: Fit) => {
    const line = lines.find((l) => l.score === score);
    return line ? { ours: line.ours, wanted: line.wanted } : { ours: value, wanted: null };
  };
  const fit = fitFor(design, aim);
  const next = tried ? fitFor(tried, aim) : fit;
  const now = read(fit);
  const shown = read(next);
  const [change] = useChanges([now.ours]);
  const by = tried ? shown.ours - now.ours : change!;
  const written = (n: number) => (score ? `${Math.round(n)}` : n.toFixed(1));
  const moved = Math.abs(by) >= (score ? 0.5 : 0.05);
  const met = shown.wanted !== null && shown.ours >= shown.wanted;
  const name = score ? scoreNames[score] : 'Fit';
  const group = capital(called(aim));
  // Its row comes and goes with real changes only, so nothing slides from under a finger. A
  // change that would cure it strikes it out.
  const minded = mindedMost(fit);
  const still = mindedMost(next);
  const news = tried && !minded ? newIn(fit, next) : undefined;
  return (
    <>
      <button type="button" className="lab-aim" data-met={met || undefined} onClick={ask}>
        <Face id={aim} round />
        <span>
          {!news && `${name} `}
          <b className="figure">{written(shown.ours)}</b>
          {moved && (
            <em className="figure" data-tone={by > 0 ? 'good' : 'bad'}>
              {signed(by, written)}
            </em>
          )}
          {news ? (
            <span className={cx('aim-news', news.effect < 0 && 'aim-off')}>{news.text}</span>
          ) : shown.wanted === null ? (
            ` of ${MOST_FIT}${low ? '' : ` for ${called(aim)}`}.`
          ) : low && width < NARROW ? (
            `, wish ${shown.wanted}`
          ) : (
            `. ${moved || low ? 'They' : group} want ${shown.wanted}.`
          )}
          <span className="visually-hidden"> Choose who it is for</span>
        </span>
        {/* While a finger rests there is more to say, and nothing to open. */}
        {!news && <Icon of={ChevronDown} size={13} />}
      </button>
      {minded && (
        <p className="lab-minded aim-off" data-cured={!still || undefined}>
          {(still ?? minded).text}
        </p>
      )}
      {dialog}
    </>
  );
}
