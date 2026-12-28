import type { CSSProperties } from 'react';
import { useAppSize } from '../../../app/turn';
import { partIn } from '../../lab/rooms';

/** The phones that people in the hall hold up, as shares of the picture of the stage. */
const HELD_UP = [
  [0.038, 0.73],
  [0.134, 0.8],
  [0.233, 0.71],
  [0.699, 0.72],
  [0.776, 0.8],
  [0.9, 0.735],
] as const;

/** Somebody in the dark takes a photograph, and then somebody else. */
export function Flashes({ when }: { when: 'some' | 'many' | null }) {
  const size = useAppSize();
  if (!when) return null;
  const often = when === 'many' ? 2 : 1;
  return (
    <div className="reveal-flashes" aria-hidden key={when}>
      {HELD_UP.flatMap(([x, y], i) =>
        Array.from({ length: often }, (_, n) => {
          const { left, top } = partIn([x, y, 1, 1], size);
          const wait = 0.5 + ((i * 7 + n * 4) % 11) * (when === 'many' ? 0.24 : 0.42);
          const style = { left, top, '--wait': `${wait}s` } as CSSProperties;
          return <i key={`${i} ${n}`} style={style} />;
        }),
      )}
    </div>
  );
}
