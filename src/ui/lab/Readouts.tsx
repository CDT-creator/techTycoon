import { memo, useEffect, useRef, useState } from 'react';
import type { PhoneDesign } from '../../design/types';
import { useUnits } from '../design/units';
import { objects } from './objects';
import { type Reading, type ReadoutId, readingsOf, sayChange } from './readings';
import { useChanges } from './useChanges';

export type { ReadoutId } from './readings';

interface ReadoutsProps {
  design: PhoneDesign;
  /** The design a finger is resting on, shown before it is chosen. */
  peeked: PhoneDesign | null;
  onOpen(id: ReadoutId): void;
}

/** What the design means in real units. It never leaves the screen. */
export const Readouts = memo(function Readouts({ design, peeked, onOpen }: ReadoutsProps) {
  const units = useUnits();
  const now = readingsOf(design, units);
  const ahead = peeked && readingsOf(peeked, units);
  const changes = useChanges(now.map((r) => r.value));
  return (
    <>
      <ul
        className="lab-readouts"
        aria-label="What this design means"
        data-peek={!!ahead || undefined}
      >
        {now.map((r, i) => {
          const shown = ahead?.[i] ?? r;
          const by = ahead ? shown.value - r.value : changes[i]!;
          return (
            <li key={r.id} data-over={shown.over || undefined}>
              <button type="button" data-figure={r.id} onClick={() => onOpen(r.id)}>
                <img src={objects[r.picture]} alt="" />
                <span>
                  <b className="figure">
                    {shown.text}
                    {shown.unit && <small> {shown.unit}</small>}
                  </b>
                  <i>{shown.label}</i>
                </span>
                {Math.abs(by) >= r.step && (
                  <em
                    key={by.toFixed(2)}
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
      <Said readings={ahead ?? now} />
    </>
  );
});

/** Milliseconds without a further change before it is put into words. */
const QUIET = 1000;

/** Says what a change did to the phone, for those who cannot see the figures flash. */
function Said({ readings }: { readings: Reading[] }) {
  const last = useRef(readings);
  const [words, setWords] = useState('');
  const key = readings.map((r) => r.text).join();
  useEffect(() => {
    const timer = setTimeout(() => {
      const change = sayChange(last.current, readings);
      last.current = readings;
      if (change) setWords(change);
    }, QUIET);
    return () => clearTimeout(timer);
    // The key says when a figure has moved.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return (
    <p className="visually-hidden" aria-live="polite">
      {words}
    </p>
  );
}
