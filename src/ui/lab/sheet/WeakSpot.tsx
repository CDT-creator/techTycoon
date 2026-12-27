import { useMemo } from 'react';
import type { Fit } from '../../../design/buyers';
import type { ScoreId } from '../../../design/engineering';
import { stationOf } from '../../../design/stations';
import { figuresOf } from '../../design/figures';
import { useUnits } from '../../design/units';
import { scoreNames } from '../../device/phones';
import { HelpLine } from './HelpLine';
import { raises, raisesFit } from './helps';
import { called, fitWords, percent } from './people';
import { RemedyButton } from './RemedyButton';
import { MADE_AT, type SheetProps } from './sections';
import { StationLink } from './StationLink';

interface WeakSpotProps extends SheetProps {
  fit: Fit;
}

/** Above a wish by more than this, nobody notices. */
const LOST_ON_THEM = 20;
/** Less than this is written as nothing. */
const FELT = -0.05;

/** What lets a phone down most with its buyers, and the change that would do most about it. */
export function WeakSpot({ fit, design, edit, goTo }: WeakSpotProps) {
  const { lines, tastes, value } = fit;
  const worst = lines.reduce((a, b) => (b.effect < a.effect ? b : a));
  const minded = tastes.find((t) => t.effect < Math.min(worst.effect, FELT));
  const wasted = lines
    .filter((l) => l.ours - l.wanted > LOST_ON_THEM)
    .sort((a, b) => b.ours - b.wanted - (a.ours - a.wanted))[0];
  const spare = wasted && (
    <p>
      {scoreNames[wasted.score]} is {wasted.ours - wasted.wanted} points above their wish, and only
      the first {LOST_ON_THEM} count. That is money they will not notice.
    </p>
  );
  if (minded)
    return (
      <div className="flight-says">
        <h3>The weak spot is not a score</h3>
        <p>
          {minded.text} Nothing else puts {called(design.aim)} off as much.
        </p>
        <FitHelp {...{ design, edit }} />
        {spare}
      </div>
    );
  if (worst.effect > FELT)
    return (
      <div className="flight-says">
        <h3>There is no weak spot</h3>
        <p>
          No wish of {called(design.aim)} is missed by enough to matter. {fitWords(value)}.
        </p>
        {spare}
      </div>
    );
  const { score, wanted, ours, weight, effect } = worst;
  return (
    <div className="flight-says">
      <header>
        <h3>{scoreNames[score]} is the weak spot</h3>
        <StationLink to={MADE_AT[score]} goTo={goTo} />
      </header>
      <p>
        They hope for {wanted} and get {ours}. It counts for {percent(weight)} of their choice, so
        it takes {Math.abs(effect).toFixed(1)} off the fit.
      </p>
      <ScoreHelp {...{ score, design, edit }} />
      {spare}
    </div>
  );
}

type HelpProps = Pick<SheetProps, 'design' | 'edit'>;

function FitHelp({ design, edit }: HelpProps) {
  const units = useUnits();
  const help = useMemo(() => raisesFit(design, units), [design, units]);
  return help && <HelpLine {...{ help, design, edit }} />;
}

/** The change that would do most. Where the engineers have a remedy at that bench, it is theirs. */
function ScoreHelp({ score, design, edit }: HelpProps & { score: ScoreId }) {
  const units = useUnits();
  const known = figuresOf(design).problems.find(
    ({ level, group, title, fix }) =>
      fix && level !== 'tip' && stationOf(group, title) === MADE_AT[score],
  );
  const [help] = useMemo(
    () => (known ? [] : raises(score, design, units)),
    [known, score, design, units],
  );
  if (known) return <RemedyButton problem={known} name={design.name} edit={edit} />;
  return help && <HelpLine {...{ help, design, edit }} />;
}
