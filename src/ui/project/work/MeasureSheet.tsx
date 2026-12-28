import { sound } from '../../../audio';
import type { Measured } from '../../../business';
import { useWords } from '../useJob';
import { Instrument } from './instruments';
import './measure.css';
import { useProgress } from './useProgress';

interface MeasureSheetProps {
  lines: readonly Measured[];
  /** The line that is being measured. Those after it are still empty. */
  now: number;
  /** How long that takes, in milliseconds. */
  takes: number;
  /** The line that is open once all have been measured. */
  open: Measured['id'];
  onOpen(id: Measured['id']): void;
}

/** The sheet of the lab: each figure of the drawing board, and beside it the same one measured. */
export function MeasureSheet({ lines, now, takes, open, onOpen }: MeasureSheetProps) {
  const words = useWords();
  const done = now >= lines.length;
  return (
    <ol className="measured" aria-label="Measured in the lab">
      {lines.map((line, i) => {
        const { id, name, drawn, measured, worry } = line;
        const state = i > now ? 'ahead' : i === now ? 'now' : 'done';
        const wide = done ? id === open : i === now;
        return (
          <li key={id} data-state={state} data-worst={(done && worry > 0 && wide) || undefined}>
            <button
              type="button"
              disabled={!done}
              aria-expanded={done ? wide : undefined}
              onClick={() => {
                sound('tap');
                onOpen(id);
              }}
            >
              <span>{name}</span>
              {!wide && (
                <>
                  <small className="figure">{words(drawn)}</small>
                  <b
                    className="figure"
                    data-tone={state === 'done' && worry > 0.12 ? 'bad' : undefined}
                  >
                    {state === 'done' ? words(measured) : ''}
                  </b>
                </>
              )}
            </button>
            {wide && <Reading line={line} takes={done ? 0 : takes} />}
          </li>
        );
      })}
    </ol>
  );
}

/** "39.2 °C" counted up to a share of it: "20.4 °C". */
export const counted = (text: string, share: number) =>
  text.replace(/\d+(\.\d+)?/, (number, decimals?: string) =>
    (Number(number) * share).toFixed(decimals ? decimals.length - 1 : 0),
  );

/** The line that is open: the instrument at work, the figure it has reached, and what that means. */
function Reading({ line, takes }: { line: Measured; takes: number }) {
  const t = useProgress(takes);
  const words = useWords();
  const { id, value, mark, drawn, measured, says } = line;
  // Heat and speed begin at what they are when the phone lies on a table.
  const share =
    id === 'held' ? (value + (1 - value) * (1 - t)) / value : id === 'hours' ? t : 1 - (1 - t) ** 3;
  return (
    <div className="reading">
      <Instrument {...{ id, value, mark, t }} />
      <div>
        <p>
          <b className="figure">{t < 1 ? counted(words(measured), share) : words(measured)}</b>
          <small>drawn as {words(drawn)}</small>
        </p>
        <span data-hidden={t < 1 || undefined}>{words(says)}</span>
      </div>
    </div>
  );
}
