import { total } from '../maths';
import type { Score, ScoreId } from '../types';
import { say } from '../words';

const WEIGHTS: Record<ScoreId, number> = {
  speed: 0.16,
  screen: 0.17,
  camera: 0.17,
  battery: 0.16,
  build: 0.13,
  comfort: 0.11,
  extras: 0.1,
};
/** Best first: from 80, from 60, from 45 and below that. */
const VERDICT: Record<ScoreId, [string, string, string, string]> = {
  speed: ['It is very fast', 'It is quick enough', 'It is a little slow', 'It is slow'],
  screen: [
    'The screen is a pleasure to look at',
    'The screen is good',
    'The screen is ordinary',
    'The screen lets it down',
  ],
  camera: [
    'The camera is a reason to buy it',
    'The camera is good',
    'The camera is ordinary',
    'The camera is a weak spot',
  ],
  battery: [
    'The battery lasts and lasts',
    'The battery is good for a full day',
    'The battery just gets through the day',
    'The battery will not last the day',
  ],
  build: [
    'It is beautifully made',
    'It is well made',
    'It is made to an ordinary standard',
    'It feels cheaply made',
  ],
  comfort: [
    'It is lovely to hold',
    'It is comfortable to hold',
    'It is a little awkward to hold',
    'It is awkward to hold',
  ],
  extras: [
    'It is full of useful extras',
    'It has the extras people use',
    'It is short on extras',
    'It leaves out things people use',
  ],
};
/** The score of a phone nobody complains about. */
const FAIR = 60;

export function overallOf(scores: Record<ScoreId, Score>, year: number): Score {
  const ids = Object.keys(WEIGHTS) as ScoreId[];
  const value = Math.round(total(ids.map((id) => scores[id].value * WEIGHTS[id])));
  const notable = ids
    .map((id) => ({ id, effect: Math.round((scores[id].value - FAIR) * WEIGHTS[id]) }))
    .sort((p, q) => Math.abs(q.effect) - Math.abs(p.effect))
    .filter((p, i) => i < 2 || (i < 6 && p.effect !== 0));
  const base = value - total(notable.map((p) => p.effect));
  const reasons = notable.map(({ id, effect }) => {
    const [great, good, plain, poor] = VERDICT[id];
    const { value: points } = scores[id];
    const verdict = say(points, [80, great], [FAIR, good], [45, plain], [0, poor]);
    return { text: `${verdict}: ${points} for ${id}.`, effect };
  });
  reasons.push({ text: `Where a fair phone of ${year} starts.`, effect: base });
  return { value, reasons: reasons.sort((p, q) => q.effect - p.effect) };
}
