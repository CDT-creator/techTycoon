import type { Piece } from '../../../business';
import { PaperMark } from '../PaperMark';

interface MarksProps {
  pieces: readonly Piece[];
  /** The one that lies open, and the last one that has come in. */
  at: number;
  known: number;
  /** Opens a review again. */
  onOpen(at: number): void;
}

/** The four papers down the side, each with what it gave as soon as it has come in. */
export function Marks({ pieces, at, known, onOpen }: MarksProps) {
  return (
    <ol className="papers-marks" aria-label="What they gave">
      {pieces.map(({ paper, part, mark }, i) => {
        const here = i <= known;
        return (
          <li key={paper.id} data-paper={paper.id} data-here={here || undefined}>
            <button
              type="button"
              disabled={!here || i === at}
              aria-current={i === at || undefined}
              onClick={() => onOpen(i)}
            >
              <PaperMark id={paper.id} />
              <span>
                <b className="figure">{here ? mark.toFixed(1) : '\u00a0'}</b>
                <small>
                  {here ? `of ${part.most} for ` : ''}
                  {here ? part.name : paper.name}
                </small>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
