import { ChevronDown } from 'lucide-react';
import { useMemo, useState } from 'react';
import { sound } from '../../audio';
import { type Lesson, lessonsOf, type Place, productOf } from '../../business';
import type { StationId } from '../../design/stations';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { Icon } from '../kit';
import { useWords } from '../project/useJob';

type OnBench = Extract<Place, { at: 'lab' }>;
export interface BenchLesson extends Lesson {
  place: OnBench;
}
const onBench = (lesson: Lesson): lesson is BenchLesson =>
  lesson.id !== 'good' && lesson.place.at === 'lab';

/** What the phone that this one follows has taught about the benches. Empty for a phone that follows none. */
export function useLessons(design: PhoneDesign): BenchLesson[] {
  const product = useGame((s) => (design.after ? productOf(s.business, design.after) : undefined));
  const before = useGame((s) => product && s.designs.find((d) => d.id === product.design));
  return useMemo(
    () => (product && before ? lessonsOf(product, before).filter(onBench) : []),
    [product, before],
  );
}

interface LastTimeProps {
  station: StationId;
  page: string;
  design: PhoneDesign;
}

/**
 * The lesson that belongs to this page of the bench. It is one line until it is asked: a phone held sideways
 * has no height to give away.
 */
export function LastTime({ station, page, design }: LastTimeProps) {
  const [open, setOpen] = useState(false);
  const words = useWords();
  const name = useGame((s) => s.designs.find((d) => d.id === design.after)?.name);
  const lesson = useLessons(design).find(
    ({ place }) => place.bench === station && (place.page ?? page) === page,
  );
  if (!lesson) return null;
  return (
    <button
      type="button"
      className="lab-lesson"
      aria-expanded={open}
      onClick={() => {
        sound('tick');
        setOpen(!open);
      }}
    >
      <span>
        <b>{name}: </b>
        {words(open ? `${lesson.text} ${lesson.cure}` : lesson.text)}
      </span>
      <Icon of={ChevronDown} size={16} />
    </button>
  );
}
