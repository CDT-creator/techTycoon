import { type CSSProperties, useMemo } from 'react';
import type { Figures } from '../../design/engineering';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { money, SectionHeading } from '../kit';
import { whenWas } from './dates';

/** What each phone costs to build, dearest part first. */
export function Costs({ cost }: { cost: Figures['cost'] }) {
  const lines = useMemo(() => [...cost.lines].sort((a, b) => b.amount - a.amount), [cost]);
  const most = lines[0]!.amount || 1;
  return (
    <section className="device-section">
      <SectionHeading title="What it costs to make" />
      <p className="device-total">
        <strong className="figure">{money(cost.total)}</strong>
        <span>in parts and labour for each phone</span>
      </p>
      <ul className="device-costs">
        {lines
          .filter((l) => l.amount > 0)
          .map((l) => (
            <li key={l.label} style={{ '--at': l.amount / most } as CSSProperties}>
              <span>{l.label}</span>
              <span className="figure">{money(l.amount)}</span>
              <i />
            </li>
          ))}
      </ul>
    </section>
  );
}

const SHOWN = 6;

/** When it was made, and what has been done to it since. */
export function History({ design }: { design: PhoneDesign }) {
  const diary = useGame((s) => s.diary);
  const done = diary.filter((e) => e.designId === design.id).slice(0, SHOWN);
  const now = Date.now();
  const { createdAt, updatedAt, year } = design;
  return (
    <section className="device-section">
      <SectionHeading title="History" />
      <dl className="device-specs">
        <div>
          <dt>Started</dt>
          <dd>{whenWas(createdAt, now)}</dd>
        </div>
        <div>
          <dt>Last changed</dt>
          <dd>{updatedAt - createdAt < 1000 ? 'Not since' : whenWas(updatedAt, now)}</dd>
        </div>
        <div>
          <dt>Built with</dt>
          <dd>The technology of {year}</dd>
        </div>
      </dl>
      {done.length > 0 && (
        <ol className="device-diary">
          {done.map((e) => (
            <li key={e.key}>
              <span>{e.text}</span>
              <time dateTime={new Date(e.at).toISOString()}>{whenWas(e.at, now)}</time>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
