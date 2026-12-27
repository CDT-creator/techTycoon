import type { CSSProperties } from 'react';
import { type Facts, flatAt } from '../../../design/engineering';
import { measure } from '../../kit';
import './power.css';

/** Beyond this many days nobody counts. */
const MOST = 4;
const NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday'];

/** The days ahead from seven on a Monday morning, and how far through them the battery gets. */
export function Days({ facts, year }: { facts: Facts; year: number }) {
  const { days, hours, usual } = facts;
  const [ours, theirs] = [flatAt(days), flatAt(usual.hours / usual.day)];
  const shown = Math.min(MOST, Math.max(2, ours.day + 1));
  /** The picture runs on through the nights, when the phone lies still. */
  const along = ({ day, hour }: typeof ours) => Math.min(1, (day + (hour - 7) / 24) / shown);
  return (
    <figure className="power-days">
      <div
        style={
          { '--gone': along(ours), '--usual': along(theirs), '--shown': shown } as CSSProperties
        }
      >
        <i />
        <b />
      </div>
      <ol>
        {NAMES.slice(0, shown).map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ol>
      <figcaption>
        Off the charger at 7am on Monday, it lasts until <strong>{ours.text}</strong>
        {ours.text === theirs.text
          ? `, like the usual phone of ${year}.`
          : `. The usual phone of ${year} stops at ${theirs.text}.`}{' '}
        <small>
          {days < 1
            ? `In ${year} people use up ${measure(usual.day, 0.1, 'hours')} in a day, and it holds ${measure(hours, 0.1)}.`
            : `In ${year} people use up ${measure(usual.day, 0.1)} of its ${measure(hours, 0.1, 'hours')} in a day.`}
        </small>
      </figcaption>
    </figure>
  );
}
