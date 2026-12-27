import type { ScoreId } from '../../design/engineering';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { figuresOf } from '../design/figures';
import { unitsFor } from '../design/units';
import { scoreNames } from '../device/phones';
import { type Effect, measure, signed } from '../kit';

interface Weighed extends Effect {
  /** How much it matters next to the others. 1 is worth a word. */
  worth: number;
}

/** What people notice about a phone, and how large a change has to be before they do. */
const NOTICED = { hours: 0.5, weight: 6, heat: 2, speed: 5, thinnest: 0.4, score: 2 };

/**
 * What a change gives and takes most, apart from money, which is said beside it. At
 * most one of each, so that a card has room for them, and nothing nobody would notice.
 */
export function effectsOf(from: PhoneDesign, to: PhoneDesign): Effect[] {
  const [a, b] = [figuresOf(from), figuresOf(to)];
  const weigh = (by: number, size: number, better: 1 | -1, text: string): Weighed => ({
    text,
    good: by * better > 0,
    worth: Math.abs(by) / size,
  });
  const hours = b.battery.hours - a.battery.hours;
  const weight = b.weight - a.weight;
  const heat = b.heat.skin - a.heat.skin;
  const speed = (b.heat.held - a.heat.held) * 100;
  const needs = Math.max(0, b.thinnest - to.body.thickness);
  const all: Weighed[] = [
    weigh(
      hours,
      NOTICED.hours,
      1,
      signed(hours, (n) => measure(n, 0.1, 'h')),
    ),
    weigh(
      weight,
      NOTICED.weight,
      -1,
      signed(weight, unitsFor(useGame.getState().settings.units).weight),
    ),
    weigh(
      heat,
      NOTICED.heat,
      -1,
      signed(heat, (n) => measure(n, 1, '°C')),
    ),
    weigh(speed, NOTICED.speed, 1, `${signed(speed, (n) => measure(n, 1, '%'))} held`),
    weigh(needs, NOTICED.thinnest, -1, 'Does not fit'),
    ...(Object.keys(scoreNames) as ScoreId[]).map((id) => {
      const by = b.scores[id].value - a.scores[id].value;
      return weigh(by, NOTICED.score, 1, `${scoreNames[id]} ${signed(by)}`);
    }),
  ];
  const most = (good: boolean) =>
    all
      .filter((e) => e.good === good && e.worth >= 1)
      .reduce<Weighed | null>((best, e) => (best && best.worth >= e.worth ? best : e), null);
  return [most(true), most(false)].flatMap((e) => (e ? { text: e.text, good: e.good } : []));
}
