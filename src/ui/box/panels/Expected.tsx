import { Check, Plus } from 'lucide-react';
import type { PhoneDesign } from '../../../design/types';
import { inline } from '../../design/words';
import { Icon, SectionHeading } from '../../kit';
import { expectations, habitOf, has } from '../expected';
import { ThingPhoto } from '../pictures/pictures';

interface ExpectedProps {
  design: PhoneDesign;
  onAdd(id: string): void;
}

/** What people in the phone's year look for in the box, and whether they will find it. */
export function Expected({ design, onAdd }: ExpectedProps) {
  const { year } = design;
  const list = expectations(design);
  return (
    <section className="design-stack">
      <SectionHeading title={`What buyers expect in ${year}`} hint={habitOf(year)} />
      <ul className="box-expected">
        {list.map((e) => {
          const there = has(design, e);
          const shown = e.any.find((id) => design.box.contents.includes(id)) ?? e.any[0]!;
          return (
            <li
              key={e.id}
              data-there={there || undefined}
              data-must={e.weight === 'must' || undefined}
            >
              <span className="box-expected-pic" aria-hidden>
                <ThingPhoto id={shown} />
              </span>
              <span className="box-expected-text">
                <strong>{e.name}</strong>
                <small>{e.why}</small>
              </span>
              {there ? (
                <span className="box-expected-tick">
                  <Icon of={Check} size={18} />
                  <span className="visually-hidden">It is in the box</span>
                </span>
              ) : (
                <button type="button" onClick={() => onAdd(e.any[0]!)}>
                  <Icon of={Plus} size={18} />
                  Add
                  <span className="visually-hidden"> {inline(e.name)}</span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
