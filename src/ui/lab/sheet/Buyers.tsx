import { type CSSProperties, useState } from 'react';
import { sound } from '../../../audio';
import type { Fit, FitLine } from '../../../design/buyers';
import type { ScoreId, Taste } from '../../../design/engineering';
import type { PhoneDesign } from '../../../design/types';
import { figuresOf } from '../../design/figures';
import { scoreNames } from '../../device/phones';
import { cx, ReasonList } from '../../kit';
import { Face } from './Face';
import { bestFor, called, fitFor, MOST_FIT, percent } from './people';
import type { SheetProps } from './sections';
import { points, Tastes } from './Tastes';
import { useAim } from './useAim';
import { WeakSpot } from './WeakSpot';

/** Seven scores beside what the buyers want, what they mind besides, and what lets them down most. */
export function Buyers({ design, edit, goTo }: SheetProps) {
  const { ask, dialog } = useAim(design);
  const [open, setOpen] = useState<ScoreId | null>(null);
  const fit = fitFor(design, design.aim);
  const { scores } = figuresOf(design);
  const ranked = [...fit.lines].sort((a, b) => b.weight - a.weight);
  return (
    <>
      <div className="flight-buyers">
        <button type="button" className="flight-who" onClick={ask}>
          <span>
            <Face id={design.aim} />
          </span>
          <b className="figure">
            {fit.value.toFixed(1)}
            <small> of {MOST_FIT}</small>
          </b>
          <small>
            Fit for {called(design.aim)}. {elsewhere(design, fit)}
          </small>
        </button>
        {dialog}
        <ul className="flight-scores">
          {ranked.map((line) => (
            <li key={line.score}>
              <Score
                line={line}
                open={open === line.score}
                onToggle={() => {
                  sound('tap');
                  setOpen(open === line.score ? null : line.score);
                }}
              />
              {open === line.score && <ReasonList reasons={scores[line.score].reasons} />}
            </li>
          ))}
        </ul>
      </div>
      <p className="flight-key" aria-hidden>
        <span>
          <i className="flight-ours" /> this phone
        </span>
        <span>
          <i className="flight-want" /> their wish
        </span>
        <span>
          <i className="flight-short" /> short of it
        </span>
        <span>Thick bars count most</span>
      </p>
      <Beyond tastes={fit.tastes} />
      <WeakSpot fit={fit} {...{ design, edit, goTo }} />
      <p className="flight-note">
        This is not a review score, and there cannot be one yet. Fit is only one part of it. The
        rest needs a tested phone and a price, and {design.name} has neither.
      </p>
    </>
  );
}

/** Clearly better, and not by a rounding error. */
const CLEARLY = 0.2;
/** The way to another group, and which one it is when the phone was meant for the wrong people. */
function elsewhere(design: PhoneDesign, fit: Fit): string {
  const best = bestFor(design);
  const theirs = fitFor(design, best);
  return theirs.exact - fit.exact > CLEARLY
    ? `It suits ${called(best)} better, at ${theirs.value.toFixed(1)}. Tap to aim there.`
    : 'Tap to aim elsewhere.';
}

/** Likes and dislikes that no score looks at, the price among them. */
function Beyond({ tastes }: { tastes: Taste[] }) {
  if (!tastes.length) return null;
  const total = tastes.reduce((sum, { effect }) => sum + effect, 0);
  return (
    <section className="flight-beyond">
      <h3>
        Beyond the scores <small className="figure">{points(total)} of fit</small>
      </h3>
      <Tastes tastes={tastes} />
    </section>
  );
}

function Score({ line, open, onToggle }: { line: FitLine; open: boolean; onToggle(): void }) {
  const { score, ours, wanted, weight, effect } = line;
  const short = ours < wanted;
  const style = {
    '--ours': percent(Math.min(ours, wanted) / 100),
    '--from': percent(Math.min(ours, wanted) / 100),
    '--by': percent(Math.abs(ours - wanted) / 100),
    '--want': percent(wanted / 100),
    // From a hairline for what hardly counts to a slab for what decides the sale.
    '--thick': `${Math.round(4 + Math.min(1, weight / 0.36) * 11)}px`,
  } as CSSProperties;
  return (
    <button type="button" aria-expanded={open} className="flight-score" onClick={onToggle}>
      <span>{scoreNames[score]}</span>
      <small className="figure">{percent(weight)}</small>
      <span className="flight-track" style={style}>
        <i className="flight-ours" />
        <i className={cx(short ? 'flight-short' : 'flight-spare')} />
        <i className="flight-want" />
      </span>
      <b className="figure" data-short={effect < -0.05 || undefined}>
        {ours}
        <span className="visually-hidden"> out of 100, and they want {wanted}</span>
      </b>
    </button>
  );
}
