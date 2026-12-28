import { X } from 'lucide-react';
import { type CSSProperties, useEffect, useRef } from 'react';
import { useBack } from '../../app/back';
import { IconButton } from '../kit';
import { type ObjectId, objects } from '../lab/objects';
import type { StoryLine } from '../lab/sheet/stories';
import '../lab/sheet/tale.css';

/** Where a figure comes from: a sentence, and the lines it is made of. */
export interface Story {
  picture: ObjectId;
  /** The figure itself, large: "$2,475,000". */
  figure: string;
  /** What it is, after the figure: "in the bank". */
  about: string;
  says: string;
  heading?: string;
  lines?: readonly StoryLine[];
}

/** Takes the place of the question while it is read, as the stories of the lab do. */
export function StoryPanel({ story, onClose }: { story: Story; onClose(): void }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current!.focus({ preventScroll: true }), [story]);
  useBack(onClose);
  useEffect(() => {
    const keys = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', keys);
    return () => removeEventListener('keydown', keys);
  }, [onClose]);
  const { picture, figure, about, says, heading, lines = [] } = story;
  const most = Math.max(...lines.map((l) => l.amount), 0.01);
  return (
    <aside className="tale" aria-label={`${figure} ${about}`}>
      <header>
        <img src={objects[picture]} alt="" />
        <h2 ref={title} tabIndex={-1}>
          <span className="figure">{figure}</span> {about}
        </h2>
        <IconButton label="Close" icon={X} onClick={onClose} />
      </header>
      <p>{says}</p>
      {lines.length > 0 && (
        <div className="tale-body">
          <section>
            <h3>{heading}</h3>
            <ul className="tale-lines stop-lines">
              {lines.map((l) => (
                <li key={l.label} data-kind={l.kind}>
                  <span>{l.label}</span>
                  <i style={{ '--share': l.amount / most } as CSSProperties} />
                  <b className="figure">{l.text}</b>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </aside>
  );
}
