import { ArrowRight, Hand, MousePointer2 } from 'lucide-react';
import { type ComponentProps, createContext, type ReactNode, useContext, useMemo } from 'react';
import type { Cents } from '../../business';
import { sound } from '../../audio';
import { Button, Icon, type Peek, PeekContext, RestingContext, usePeek } from '../kit';
import { groupKeys, useStable } from '../kit/shared';
import { daysText, dollars } from './costs';
import type { Choice } from './useChoice';

/** Resting only tells which answer it is about. What it would do is worked out by whoever shows it. */
const peek: Peek = { show: () => {}, stop: () => {} };
const ChoiceContext = createContext<Choice | null>(null);

interface AnswersProps<Id extends string> {
  choice: Choice<Id>;
  /** Names the group for screen readers. */
  label: string;
  children: ReactNode;
}

/** A few answers under each other. Resting on one tries it, a tap keeps it. */
export function Answers<Id extends string>({ choice, label, children }: AnswersProps<Id>) {
  const { picked, shown, rest, pick } = choice;
  const onRest = useStable((id: string | null) => rest(id as Id | null));
  const onPick = useStable((id: string) => pick(id as Id));
  const value = useMemo<Choice>(
    () => ({ picked, shown, rest: onRest, pick: onPick }),
    [picked, shown, onRest, onPick],
  );
  return (
    <PeekContext value={peek}>
      <RestingContext value={onRest}>
        <ChoiceContext value={value}>
          <div
            className="stop-answers"
            role="radiogroup"
            aria-label={label}
            onKeyDown={(e) => groupKeys(e)}
          >
            {children}
          </div>
        </ChoiceContext>
      </RestingContext>
    </PeekContext>
  );
}

export interface AnswerProps {
  id: string;
  /** What it is, in a few words: "A body of 13.3 mm". */
  title: string;
  /** What it means, in one plain line. */
  says?: ReactNode;
  picture?: ReactNode;
  /** Between the words and the price, such as a small picture of what it leads to. */
  aside?: ReactNode;
  /** Days it moves the launch. Left out where days are not at stake. */
  days?: number;
  money?: Cents;
  /** Why it cannot be taken now, such as "The bank will not lend that much". */
  refused?: string | null;
  /** More about it, under the words. */
  children?: ReactNode;
}

/** One answer: its picture, its words, and what it costs in days and money. */
export function Answer(p: AnswerProps) {
  const { id, title, says, picture, aside, days, money, refused, children } = p;
  const { picked, shown, pick } = useContext(ChoiceContext)!;
  const take = () => {
    if (refused) return;
    sound('pick');
    pick(id);
  };
  const { skipClick, ...rest } = usePeek(take, id);
  const on = picked === id;
  return (
    <button
      type="button"
      role="radio"
      data-item
      className="stop-answer"
      aria-checked={on}
      aria-disabled={refused ? true : undefined}
      data-shown={shown === id || undefined}
      tabIndex={on || picked === null ? 0 : -1}
      {...rest}
      onClick={() => !skipClick?.() && take()}
    >
      {picture && (
        <span className="stop-answer-pic" aria-hidden>
          {picture}
        </span>
      )}
      <span className="stop-answer-text">
        <b>{title}</b>
        {(refused ?? says) && <small>{refused ?? says}</small>}
        {children}
      </span>
      {aside && <span className="stop-answer-aside">{aside}</span>}
      {(days !== undefined || money !== undefined) && (
        <span className="stop-answer-price figure">
          {days !== undefined && (
            <span data-tone={days > 0 ? 'bad' : days < 0 ? 'good' : undefined}>
              {daysText(days)}
            </span>
          )}
          {money !== undefined && <span>{money ? dollars(money) : 'No cost'}</span>}
        </span>
      )}
    </button>
  );
}

/** Whether the player points with something that can hover, such as a mouse. */
const mouse = globalThis.matchMedia?.('(hover: hover) and (pointer: fine)').matches;

interface DecideProps extends ComponentProps<'button'> {
  /** False until one of the answers has been tapped. Until then its place says how to try them. */
  ready?: boolean;
}

/** The one button that decides. A decision cannot be undone, so the button says what it does. */
export function Decide({ ready = true, children, ...rest }: DecideProps) {
  if (!ready)
    return (
      <p className="stop-hint">
        <Icon of={mouse ? MousePointer2 : Hand} size={16} />
        {mouse
          ? 'Point at one to try it. Click to choose.'
          : 'Rest a finger to try one. Tap to choose.'}
      </p>
    );
  return (
    <Button kind="primary" wide iconEnd={ArrowRight} {...rest}>
      {children}
    </Button>
  );
}
