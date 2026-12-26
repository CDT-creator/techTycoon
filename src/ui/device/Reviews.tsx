import { Minus, Plus } from 'lucide-react';
import { Icon, SectionHeading } from '../kit';
import type { Remark, Review } from './reviews';

/** What critics would write, in their own order: praise, then complaints. */
export function Reviews({ review }: { review: Review }) {
  return (
    <section className="device-section">
      <SectionHeading title="What reviewers would say" />
      <Remarks title="The best of it" tone="good" remarks={review.best} />
      <Remarks title="The worst of it" tone="bad" remarks={review.worst} />
    </section>
  );
}

function Remarks({
  title,
  tone,
  remarks,
}: {
  title: string;
  tone: 'good' | 'bad';
  remarks: Remark[];
}) {
  return (
    <div className="device-remarks" data-tone={tone}>
      <h3>
        <Icon of={tone === 'good' ? Plus : Minus} size={18} />
        {title}
      </h3>
      <ul>
        {remarks.map((r) => (
          <li key={r.title}>
            <strong>{r.title}.</strong>
            {r.detail && <span>{r.detail}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
