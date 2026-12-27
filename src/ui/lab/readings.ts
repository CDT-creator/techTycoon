import { typical } from '../../design/engineering';
import { HEAVY } from '../../design/engineering/problems/remedies';
import type { PhoneDesign } from '../../design/types';
import { figuresOf } from '../design/figures';
import type { unitsFor } from '../design/units';
import { measure, money } from '../kit';
import type { ObjectId } from './objects';

export type ReadoutId = 'hours' | 'weight' | 'thickness' | 'heat' | 'speed' | 'space' | 'cost';

export interface Reading {
  id: ReadoutId;
  label: string;
  picture: ObjectId;
  /** The plain number, for working out what changed. */
  value: number;
  text: string;
  /** Said after the number, smaller. */
  unit?: string;
  /** Which way is welcome: more, less or neither. */
  better: 1 | -1 | 0;
  /** Past its limit. */
  over: boolean;
  /** Changes smaller than this are not worth a flash. */
  step: number;
  change(by: number): string;
  /** The same change in words, for ears: "15 grams heavier". */
  said(by: number): string;
}

/** What a design means in real units. */
export function readingsOf(d: PhoneDesign, u: ReturnType<typeof unitsFor>): Reading[] {
  const f = figuresOf(d);
  const sign = (n: number, text: string) => `${n > 0 ? '+' : '−'}${text}`;
  const by = (step: number, unit: string) => (n: number) =>
    sign(n, measure(Math.abs(n), step, unit));
  const than = (words: [more: string, less: string], text: (n: number) => string) => (n: number) =>
    `${text(Math.abs(n))} ${n > 0 ? words[0] : words[1]}`;
  // Two whole numbers can look alike while one is too much for the other.
  const over = f.space.used > f.space.total + 0.01;
  const tight = over || f.space.total - f.space.used < 1;
  const room = (n: number) => measure(n, tight ? 0.1 : 1);
  return [
    {
      id: 'hours',
      label: 'of mixed use',
      picture: 'hours',
      value: f.battery.hours,
      text: f.battery.hours.toFixed(1),
      unit: 'hours',
      better: 1,
      over: f.battery.days < 1,
      step: 0.05,
      change: by(0.1, 'h'),
      said: (n) => `${measure(Math.abs(n), 0.1)} ${n > 0 ? 'more' : 'fewer'} hours of use`,
    },
    {
      id: 'weight',
      label: 'in the hand',
      picture: 'weight',
      value: f.weight,
      text: u.weight(f.weight),
      better: -1,
      over: f.weight > typical(d.year).weight * HEAVY,
      step: 0.5,
      change: (n) => sign(n, u.weight(Math.abs(n))),
      said: than(['heavier', 'lighter'], u.weight),
    },
    {
      id: 'thickness',
      label: f.thinnest > d.body.thickness + 0.05 ? `Needs ${u.thick(f.thinnest)}` : 'thick',
      picture: 'thickness',
      value: d.body.thickness,
      text: u.thick(d.body.thickness),
      better: -1,
      over: f.thinnest > d.body.thickness + 0.05,
      step: 0.05,
      change: (n) => sign(n, u.thick(Math.abs(n))),
      said: than(['thicker', 'thinner'], u.thick),
    },
    {
      id: 'heat',
      label: 'at the back',
      picture: 'heat',
      value: f.heat.skin,
      text: `${Math.round(f.heat.skin)}`,
      unit: '°C',
      better: -1,
      over: f.heat.skin > 45,
      step: 0.5,
      change: by(1, '°C'),
      said: than(['warmer', 'cooler'], (n) =>
        measure(n, 1, Math.round(n) === 1 ? 'degree' : 'degrees'),
      ),
    },
    {
      id: 'speed',
      label: 'of speed held',
      picture: 'speed',
      value: f.heat.held * 100,
      text: `${Math.round(f.heat.held * 100)}%`,
      better: 1,
      over: f.heat.held < 0.7,
      step: 0.5,
      change: by(1, '%'),
      said: than(['more speed held', 'less speed held'], (n) => measure(n, 1, '%')),
    },
    {
      id: 'space',
      label: 'space used',
      picture: 'space',
      value: f.space.used,
      text: room(f.space.used),
      unit: `of ${room(f.space.total)} cm³`,
      better: 0,
      over,
      step: 0.05,
      change: by(0.1, 'cm³'),
      said: than(['more space used', 'less space used'], (n) =>
        measure(n, 0.1, 'cubic centimetres'),
      ),
    },
    {
      id: 'cost',
      label: 'to make one',
      picture: 'cost',
      value: f.cost.total,
      text: money(f.cost.total),
      better: -1,
      over: false,
      step: 0.005,
      change: (n) => sign(n, money(Math.abs(n))),
      said: than(['dearer to make', 'cheaper to make'], money),
    },
  ];
}

/**
 * What a change did, said once: "15 g heavier, 1.8 hours more of use. The insides do
 * not fit." Only the figures that moved, and what has gone past its limit with it.
 */
export function sayChange(before: Reading[], after: Reading[]): string {
  const moved = after.flatMap((r, i) => {
    const by = r.value - before[i]!.value;
    return Math.abs(by) >= r.step ? r.said(by) : [];
  });
  const past = after.filter((r, i) => r.over && !before[i]!.over).map((r) => LIMITS[r.id]);
  return [moved.length ? `${moved.join(', ')}.` : '', ...past].filter(Boolean).join(' ');
}
const LIMITS: Record<ReadoutId, string> = {
  hours: 'It does not last long enough now.',
  weight: 'It is heavy for its year now.',
  thickness: 'The body is too thin for it now.',
  heat: 'It gets too hot now.',
  speed: 'It slows down too much now.',
  space: 'The insides no longer fit.',
  cost: '',
};
