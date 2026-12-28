import type { CSSProperties } from 'react';
import type { Range } from '../../../business';
import './band.css';

/** The stretch of the scale that a few forecasts share, in whole points, so that they can be told apart. */
export function scaleFor(scores: readonly Range[]): Pick<Range, 'low' | 'high'> {
  const low = Math.max(0, Math.floor(Math.min(...scores.map((s) => s.low)) - 0.4));
  const high = Math.min(10, Math.ceil(Math.max(...scores.map((s) => s.high)) + 0.4));
  return { low, high };
}

interface ScoreBandProps {
  score: Range;
  scale: Pick<Range, 'low' | 'high'>;
}

/** The score as anybody can know it now: from here to there, with a notch for every whole point. */
export function ScoreBand({ score, scale }: ScoreBandProps) {
  const points = scale.high - scale.low;
  const at = (n: number) => (n - scale.low) / points;
  const style = {
    '--low': at(score.low),
    '--middle': at(score.middle),
    '--high': at(score.high),
    '--points': points,
  } as CSSProperties;
  return (
    <span className="band" style={style}>
      <b className="figure">{scoreText(score)}</b>
      <i />
      <small aria-hidden>
        <span>{scale.low}</span>
        <span>{scale.high}</span>
      </small>
    </span>
  );
}

/** "6.6 to 7.6". */
export const scoreText = ({ low, high }: Range) =>
  low.toFixed(1) === high.toFixed(1) ? low.toFixed(1) : `${low.toFixed(1)} to ${high.toFixed(1)}`;
