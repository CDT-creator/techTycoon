import { type CSSProperties, useMemo, useState } from 'react';
import { sound } from '../../../audio';
import type { FitLine } from '../../../design/buyers';
import type { ScoreId } from '../../../design/engineering';
import { figuresOf } from '../../design/figures';
import { useUnits } from '../../design/units';
import { scoreNames } from '../../device/phones';
import { cx, ReasonList } from '../../kit';
import { Face } from './Face';
import { HelpLine } from './HelpLine';
import { raises } from './helps';
import { called, fitFor, fitWords, MOST_FIT } from './people';
import { MADE_AT, type SheetProps } from './sections';
import { StationLink } from './StationLink';
import { useAim } from './useAim';

/** Seven scores beside what the buyers want, and the one that lets them down most. */
export function Buyers({ design, goTo }: SheetProps) {
  const { ask, dialog } = useAim(design);
  const [open, setOpen] = useState<ScoreId | null>(null);
  const { value, lines } = fitFor(design, design.aim);
  const { scores } = figuresOf(design);
  const ranked = [...lines].sort((a, b) => b.weight - a.weight);
  return (
    <>
      <div className="flight-buyers">
        <button type="button" className="flight-who" onClick={ask}>
          <span>
            <Face id={design.aim} />
          </span>
          <b className="figure">
            {value.toFixed(1)}
            <small> of {MOST_FIT}</small>
          </b>
          <small>Fit for {called(design.aim)}. Tap to aim elsewhere.</small>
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
      <WeakSpot lines={ranked} fit={value} {...{ design, goTo }} />
      <p className="flight-note">
        This is not a review score, and there cannot be one yet. Fit is only one part of it. The
        rest needs a tested phone and a price, and {design.name} has neither.
      </p>
    </>
  );
}

const percent = (n: number) => `${Math.round(n * 100)}%`;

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

interface WeakSpotProps extends Pick<SheetProps, 'design' | 'goTo'> {
  lines: FitLine[];
  fit: number;
}

/** Above a wish by more than this, nobody notices. */
const LOST_ON_THEM = 20;

function WeakSpot({ lines, fit, design, goTo }: WeakSpotProps) {
  const units = useUnits();
  const worst = lines.reduce((a, b) => (b.effect < a.effect ? b : a));
  const [help] = useMemo(() => raises(worst.score, design, units), [worst.score, design, units]);
  const wasted = lines
    .filter((l) => l.ours - l.wanted > LOST_ON_THEM)
    .sort((a, b) => b.ours - b.wanted - (a.ours - a.wanted))[0];
  const spare = wasted && (
    <p>
      {scoreNames[wasted.score]} is {wasted.ours - wasted.wanted} points above their wish, and only
      the first {LOST_ON_THEM} count. That is money they will not notice.
    </p>
  );
  if (worst.effect > -0.005)
    return (
      <div className="flight-says">
        <h3>There is no weak spot</h3>
        <p>
          Every wish of {called(design.aim)} is met. {fitWords(fit)}.
        </p>
        {spare}
      </div>
    );
  const name = scoreNames[worst.score];
  return (
    <div className="flight-says">
      <header>
        <h3>{name} is the weak spot</h3>
        <StationLink to={MADE_AT[worst.score]} goTo={goTo} />
      </header>
      <p>
        They hope for {worst.wanted} and get {worst.ours}. It counts for {percent(worst.weight)} of
        their choice, so it takes {Math.abs(worst.effect).toFixed(1)} off the fit.
      </p>
      {help && <HelpLine help={help} design={design} />}
      {spare}
    </div>
  );
}
