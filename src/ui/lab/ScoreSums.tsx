import type { ScoreId } from '../../design/engineering';
import type { StationId } from '../../design/stations';
import type { PhoneDesign } from '../../design/types';
import { figuresOf } from '../design/figures';
import { scoreNames } from '../device/phones';
import { ReasonList, type ReasonListProps } from '../kit';
import { called, fitFor, MOST_FIT, WISHES_MET } from './sheet/people';
import { inHundredths, points } from './sheet/Tastes';

/** The score each bench does most for. Looks have none: they are free play. */
export const MADE_HERE: Record<StationId, ScoreId | null> = {
  drawing: 'comfort',
  materials: 'build',
  display: 'screen',
  optics: 'camera',
  core: 'speed',
  power: 'battery',
  features: 'extras',
  software: 'extras',
  brand: null,
};

/**
 * For those who want to see the sum: every reason behind the score of a bench, in
 * points. The brand desk has none, so it shows how the phone suits its buyers instead.
 */
export function ScoreSums({ station, design }: { station: StationId; design: PhoneDesign }) {
  const score = MADE_HERE[station];
  if (!score) return <FitSums design={design} />;
  const { value, reasons } = figuresOf(design).scores[score];
  return (
    <Sums
      what={`the ${scoreNames[score].toLowerCase()} score`}
      total={`${value}`}
      reasons={reasons}
    />
  );
}

function FitSums({ design }: { design: PhoneDesign }) {
  const { exact, lines, tastes } = fitFor(design, design.aim);
  const scores = lines.map(({ score, ours, wanted, effect }) => ({
    text: `${scoreNames[score]}: ${ours}, and they want ${wanted}.`,
    effect,
  }));
  const reasons = [...scores, ...tastes].sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect));
  const end =
    exact < 0
      ? ', and no phone gets less than 0'
      : exact > MOST_FIT
        ? `, and ${MOST_FIT} is the most there is`
        : '';
  return (
    <Sums
      what={`the fit for ${called(design.aim)}`}
      total={exact < 0 ? points(exact) : inHundredths(exact)}
      start={`Meeting every wish exactly makes ${WISHES_MET}${end}. From there:`}
      reasons={reasons}
      format={inHundredths}
    />
  );
}

interface SumsProps extends ReasonListProps {
  what: string;
  total: string;
  /** What the sum begins with, where that is not nothing. */
  start?: string;
}

const Sums = ({ what, total, start, ...list }: SumsProps) => (
  <section className="lab-sums">
    <h3>
      How {what} comes to <b className="figure">{total}</b>
    </h3>
    {start && <p>{start}</p>}
    <ReasonList {...list} />
  </section>
);
