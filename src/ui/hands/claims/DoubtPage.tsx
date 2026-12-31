import { ArrowLeft } from 'lucide-react';
import { type CSSProperties, useState } from 'react';
import { sound } from '../../../audio';
import {
  claimFigure,
  claimLine,
  type DoubtSheet,
  doubtSheet,
  type Proof,
  type Reply,
  toolFor,
} from '../../../business';
import type { ClaimKind, PhoneDesign } from '../../../design/types';
import { useGame } from '../../../state/store';
import { Button, Empty, IconButton } from '../../kit';
import { useRoom } from '../../lab/Backroom';
import '../../lab/lab.css';
import { objects } from '../../lab/objects';
import { dollars } from '../../project/costs';
import '../../project/frame.css';
import '../hands.css';
import './claims.css';
import { endOf, figuresOf, promiseOf, REPLIES } from './reply';

/**
 * What the lab or the phone itself has told exactly. Under water and at the plug nobody knows more than what has
 * held, so a line far beyond that may still be true.
 */
const MEASURED: readonly ClaimKind[] = ['fall', 'hours', 'nits'];
/** What the maker has seen of the phone, next to what somebody else says. */
const SEEN: Record<Proof, string> = {
  proved: 'You have seen it hold.',
  guess: 'Nobody here has ever tried it.',
  untrue: 'You printed more than anybody here had seen.',
};

/** Somebody has tried what is printed on a box, and says that it is not true. Three answers, once. */
export function DoubtPage({ design, onDone }: { design: PhoneDesign; onDone(): void }) {
  useRoom('newsroom');
  const business = useGame((s) => s.business);
  const [sheet] = useState(() => (business ? doubtSheet(business, design) : null));
  const [chosen, setChosen] = useState<Reply | null>(null);
  /** What came of the answer, once it has been given. */
  const [end, setEnd] = useState<ReturnType<typeof endOf> | null>(null);
  if (!sheet || !business)
    return (
      <div className="lab-gone">
        <Empty title="Nobody says a word" action={<Button onClick={onDone}>Go back</Button>}>
          The box of {design.name} is left in peace.
        </Empty>
      </div>
    );
  const answer = (reply: Reply) => {
    const { answerDoubt, seen } = useGame.getState();
    if (!answerDoubt(design.id, reply)) return sound('error');
    sound('success');
    const next = useGame.getState().business?.showing[0];
    if (next?.kind === 'claim' && next.design === design.id) seen(next);
    const { hurt } = useGame.getState().business!.products.find((p) => p.design === design.id)!;
    // Where the box was right, nobody stays away because of it.
    setEnd(
      endOf(
        sheet.answers.find((a) => a.id === reply)!,
        hurt!.keep === 1,
      ),
    );
  };
  const known = sheet.claim.proof === 'untrue' && MEASURED.includes(sheet.claim.kind);
  return (
    <div className="lab doubt">
      <header className="lab-bar">
        <IconButton label="Back" icon={ArrowLeft} word="Back" onClick={onDone} />
        <div>
          <h1 dir="auto">{design.name}</h1>
          <p className="figure">{sheet.week ? `Week ${sheet.week} in the shops` : 'Launch day'}</p>
        </div>
      </header>
      <Paper sheet={sheet} design={design} />
      <section className="lab-side stop-side" aria-labelledby="doubt-title" data-clear>
        {end ? (
          <End {...end} onDone={onDone} />
        ) : (
          <>
            <header className="tries-top">
              <h2 id="doubt-title">What do you say?</h2>
              <p>
                {SEEN[sheet.claim.proof]} Before this, the sale was heading for{' '}
                {dollars(sheet.before.profit)}.
              </p>
            </header>
            <div className="lab-side-body stop-body">
              <div className="stop-answers" role="radiogroup" aria-label="What do you say?">
                {sheet.answers.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    role="radio"
                    className="stop-answer"
                    aria-checked={chosen === card.id}
                    disabled={card.short}
                    onClick={() => {
                      sound('pick');
                      setChosen(card.id);
                    }}
                  >
                    <span className="stop-answer-pic">
                      <img src={objects[REPLIES[card.id].picture]} alt="" />
                    </span>
                    <span className="stop-answer-text">
                      <b>{REPLIES[card.id].name}</b>
                      <small>
                        {card.short
                          ? 'There is no money for the stickers.'
                          : promiseOf(card, known)}
                      </small>
                    </span>
                    <span className="stop-answer-price figure">
                      <b>{figuresOf(card, known)[0]}</b>
                      <small>{figuresOf(card, known)[1]}</small>
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <footer className="tries-foot">
              <p>
                {chosen ? 'It can be said only once.' : 'The figures say how the whole sale ends.'}
              </p>
              <Button kind="primary" disabled={!chosen} onClick={() => chosen && answer(chosen)}>
                {chosen ? REPLIES[chosen].go : 'Choose an answer'}
              </Button>
            </footer>
          </>
        )}
      </section>
    </div>
  );
}

/** What came of the answer. It is told here, because the garage has no words for it. */
function End({ title, text, lines, onDone }: ReturnType<typeof endOf> & { onDone(): void }) {
  return (
    <>
      <header className="tries-top">
        <h2 id="doubt-title">{title}</h2>
        <p>{text}</p>
      </header>
      <div className="lab-side-body stop-body" role="status">
        <dl className="doubt-ends">
          {lines.map(([figure, what]) => (
            <div key={what}>
              <dt>{what}</dt>
              <dd className="figure">{figure}</dd>
            </div>
          ))}
        </dl>
      </div>
      <footer className="tries-foot">
        <p />
        <Button kind="primary" onClick={onDone}>
          Back to the garage
        </Button>
      </footer>
    </>
  );
}

/** The cutting with a tape measure on it: what the box says, and what somebody got. */
function Paper({ sheet, design }: { sheet: DoubtSheet; design: PhoneDesign }) {
  const { claim, says } = sheet;
  const line = claimLine(claim, design);
  const share = Math.min(0.94, Math.max(0.12, says / claim.value));
  return (
    <figure className="doubt-paper">
      <small>The box says</small>
      <q>{line}</q>
      <div className="doubt-tape" aria-hidden>
        <i className="figure" style={{ left: `${share * 100}%` } as CSSProperties}>
          {claimFigure({ kind: claim.kind, value: says })}
        </i>
        <i className="figure" data-box style={{ left: '100%' }}>
          {claimFigure(claim)}
        </i>
      </div>
      <figcaption>
        <small>
          A reader has tried it at home and got {claimFigure({ kind: claim.kind, value: says })}.
          The letter came with a photograph, {toolFor(claim.kind)} and kind regards.
        </small>
      </figcaption>
    </figure>
  );
}
