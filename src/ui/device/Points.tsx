import { Minus, Plus } from 'lucide-react';
import { Icon, SectionHeading } from '../kit';
import type { Point, Points as Found } from './pointsOf';

/** What the figures already say for it and against it, long before any reviewer has one. */
export function Points({ points }: { points: Found }) {
  return (
    <section className="device-section">
      <SectionHeading title="Strong and weak points" />
      <List title="Strong points" tone="good" points={points.strong} />
      <List title="Weak points" tone="bad" points={points.weak} />
    </section>
  );
}

interface ListProps {
  title: string;
  tone: 'good' | 'bad';
  points: Point[];
}

function List({ title, tone, points }: ListProps) {
  return (
    <div className="device-points" data-tone={tone}>
      <h3>
        <Icon of={tone === 'good' ? Plus : Minus} size={18} />
        {title}
      </h3>
      <ul>
        {points.map((p) => (
          <li key={p.title}>
            <strong>{p.title}.</strong>
            {p.detail && <span>{p.detail}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
