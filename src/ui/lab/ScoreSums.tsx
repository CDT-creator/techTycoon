import type { ScoreId } from '../../design/engineering';
import type { StationId } from '../../design/stations';
import type { PhoneDesign } from '../../design/types';
import { figuresOf } from '../design/figures';
import { scoreNames } from '../device/phones';
import { measure, ReasonList, type ReasonListProps } from '../kit';
import { called, fitFor, WISHES_MET } from './sheet/people';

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
  return <Sums what={scoreNames[score].toLowerCase()} total={`${value}`} reasons={reasons} />;
}

function FitSums({ design }: { design: PhoneDesign }) {
  const { value, lines } = fitFor(design, design.aim);
  const reasons = lines
    .toSorted((a, b) => Math.abs(b.effect) - Math.abs(a.effect))
    .map(({ score, ours, wanted, effect }) => ({
      text: `${scoreNames[score]} is ${ours} and they want ${wanted}.`,
      effect,
    }));
  return (
    <Sums
      what={`the fit for ${called(design.aim)}`}
      total={value.toFixed(1)}
      start={`Granting every wish to the point makes ${WISHES_MET}. From there:`}
      reasons={reasons}
      format={(n) => measure(n, 0.01)}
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
