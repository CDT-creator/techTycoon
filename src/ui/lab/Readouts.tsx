import { memo, useEffect, useRef, useState } from 'react';
import { type Figures, typical } from '../../design/engineering';
import type { PhoneDesign } from '../../design/types';
import { figuresOf } from '../design/figures';
import { useUnits } from '../design/units';
import { measure, money } from '../kit';
import { type ObjectId, objects } from './objects';

export type ReadoutId = 'hours' | 'weight' | 'thickness' | 'heat' | 'speed' | 'space' | 'cost';

interface Readout {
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
}

/** What the design means in real units. It never leaves the screen. */
function readoutsOf(d: PhoneDesign, f: Figures, u: ReturnType<typeof useUnits>): Readout[] {
  const sign = (n: number, text: string) => `${n > 0 ? '+' : '−'}${text}`;
  const by = (step: number, unit: string) => (n: number) =>
    sign(n, measure(Math.abs(n), step, unit));
  return [
    {
      id: 'hours',
      label: 'of mixed use',
      picture: 'hours',
      value: f.battery.hours,
      text: f.battery.hours.toFixed(1),
      unit: 'hours',
      better: 1,
      over: f.battery.hours < typical(d.year).hours * 0.72,
      step: 0.05,
      change: by(0.1, 'h'),
    },
    {
      id: 'weight',
      label: 'in the hand',
      picture: 'weight',
      value: f.weight,
      text: u.weight(f.weight),
      better: -1,
      over: f.weight > 260,
      step: 0.5,
      change: (n) => sign(n, u.weight(Math.abs(n))),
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
    },
    {
      id: 'space',
      label: 'space used',
      picture: 'space',
      value: f.space.used,
      text: `${Math.round(f.space.used)}`,
      unit: `of ${Math.round(f.space.total)} cm³`,
      better: 0,
      over: f.space.used > f.space.total + 0.01,
      step: 0.05,
      change: by(0.1, 'cm³'),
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
    },
  ];
}

interface ReadoutsProps {
  design: PhoneDesign;
  /** The design a finger is resting on, shown before it is chosen. */
  peeked: PhoneDesign | null;
  onOpen(id: ReadoutId): void;
}

/** How long a change stays beside its figure. */
const FLASH = 2400;

export const Readouts = memo(function Readouts({ design, peeked, onOpen }: ReadoutsProps) {
  const units = useUnits();
  const now = readoutsOf(design, figuresOf(design), units);
  const ahead = peeked && readoutsOf(peeked, figuresOf(peeked), units);
  const changes = useChanges(now);
  return (
    <ul
      className="lab-readouts"
      aria-label="What this design means"
      data-peek={!!ahead || undefined}
    >
      {now.map((r, i) => {
        const shown = ahead?.[i] ?? r;
        const by = ahead ? shown.value - r.value : (changes.get(r.id) ?? 0);
        const moved = Math.abs(by) >= r.step;
        return (
          <li key={r.id} data-over={shown.over || undefined}>
            <button type="button" onClick={() => onOpen(r.id)}>
              <img src={objects[r.picture]} alt="" />
              <span>
                <b className="figure">
                  {shown.text}
                  {shown.unit && <small> {shown.unit}</small>}
                </b>
                <i>{shown.label}</i>
              </span>
              {moved && (
                <em
                  key={`${r.id}${by.toFixed(2)}`}
                  className="figure"
                  data-tone={r.better === 0 ? undefined : by * r.better > 0 ? 'good' : 'bad'}
                >
                  {r.change(by)}
                </em>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
});

/**
 * What the last change did to each figure. Moves that follow each other quickly,
 * as when a dial is dragged, count from where the first one began.
 */
function useChanges(now: Readout[]): Map<ReadoutId, number> {
  const from = useRef({ values: now, at: 0 });
  const last = useRef(now);
  const [changes, setChanges] = useState(new Map<ReadoutId, number>());
  const key = now.map((r) => r.value.toFixed(3)).join();
  useEffect(() => {
    const before = last.current;
    last.current = now;
    if (before === now || before.every((r, i) => r.value === now[i]!.value)) return undefined;
    if (performance.now() - from.current.at > 900) from.current = { values: before, at: 0 };
    from.current.at = performance.now();
    const start = from.current.values;
    setChanges(new Map(now.map((r, i) => [r.id, r.value - start[i]!.value])));
    const timer = setTimeout(() => setChanges(new Map()), FLASH);
    return () => clearTimeout(timer);
    // The key says when a figure has really moved.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return changes;
}
