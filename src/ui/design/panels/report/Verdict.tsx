import { useState } from 'react';
import type { Figures, ScoreId } from '../../../../design/engineering';
import type { PhoneDesign } from '../../../../design/types';
import { Button, ReasonList, ScoreDial } from '../../../kit';

const HEADLINES: [least: number, text: (year: number) => string][] = [
  [86, (year) => `Among the very best of ${year}`],
  [76, (year) => `One of the good ones of ${year}`],
  [66, () => 'A phone people will like'],
  [54, () => 'A fair phone, with room to grow'],
  [40, () => 'Hard to recommend as it is'],
  [0, () => 'Not one to show the neighbours'],
];

export const headlineFor = (score: number, year: number) =>
  HEADLINES.find(([least]) => score >= least)![1](year);

/** The one-line answer, with the reasons a tap away. */
export function Verdict({ design, figures }: { design: PhoneDesign; figures: Figures }) {
  const [why, setWhy] = useState(false);
  const { overall, scores, problems } = figures;
  const ranked = (Object.entries(scores) as [ScoreId, { value: number }][]).sort(
    ([, a], [, b]) => b.value - a.value,
  );
  const [best, worst] = [ranked[0]!, ranked[ranked.length - 1]!];
  const stopped = problems.some((p) => p.level === 'stop');
  return (
    <section className="design-verdict">
      <ScoreDial value={overall.value} label="Overall" size={124} />
      <div>
        <h2>{stopped ? 'It cannot be built yet' : headlineFor(overall.value, design.year)}</h2>
        <p>
          Strongest on {best[0]}, with {best[1].value}. Weakest on {worst[0]}, with {worst[1].value}
          .
        </p>
        <Button size="s" aria-expanded={why} onClick={() => setWhy(!why)}>
          {why ? 'Hide the reasons' : `Why ${overall.value}?`}
        </Button>
      </div>
      {why && <ReasonList reasons={overall.reasons} />}
    </section>
  );
}
