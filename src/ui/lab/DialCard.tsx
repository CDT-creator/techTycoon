import type { ReactNode } from 'react';
import { type Band, type DialId, priceOf, valueOf, withValue } from '../../design/market';
import type { PhoneDesign } from '../../design/types';
import { figuresOf } from '../design/figures';
import { useUnits } from '../design/units';
import { measure, money, signed } from '../kit';
import { classesOf, standingOf } from './dialMaths';

/** Dials on which nobody is ahead, only larger. */
const LARGEST: Partial<Record<DialId, string>> = {
  width: 'widest',
  height: 'tallest',
  bump: 'tallest',
};

interface DialCardProps {
  design: PhoneDesign;
  dial: DialId;
  band: Band;
  /** The company's own phone before this one. */
  last: PhoneDesign | null;
  less?: boolean;
  format(value: number): string;
  onPick(value: number): void;
}

/** Who is ahead on this dial, and what it would take to stand beside them. */
export function DialCard({ design, dial, band, last, less, format, onPick }: DialCardProps) {
  const { weight, thick } = useUnits();
  const costs = (value: number) => {
    const next = withValue(dial, value)(design);
    const { cost, weight: grams, hours, thicker } = priceOf(design, next);
    return [
      Math.abs(cost) >= 0.05 && signed(cost, money),
      Math.abs(grams) >= 0.5 && `${grams > 0 ? '+' : '−'}${weight(Math.abs(grams))}`,
      Math.abs(hours) >= 0.05 && signed(hours, (n) => measure(n, 0.1, 'h')),
      thicker > 0.05 && `needs a body of ${thick(figuresOf(next).thinnest)}`,
    ]
      .filter(Boolean)
      .join(', ');
  };
  const row = (key: string, value: number, words: ReactNode, level: string) => (
    <button key={key} type="button" onClick={() => onPick(value)}>
      <span>{words}</span>
      <small>
        {costs(value) || (value === valueOf(dial, design) ? level : 'Changes no other figure')}
      </small>
    </button>
  );
  // Nobody leads with nothing at all.
  const leader = band.leader?.value ? band.leader : null;
  return (
    <div className="dial-card">
      {leader &&
        row(
          'leader',
          leader.value,
          <>
            <i className="dial-rival" />
            {leaderWords(
              <b>
                {leader.company.name} {leader.phone.name}
              </b>,
              format(leader.value),
              LARGEST[dial],
              standingOf(valueOf(dial, design), leader.value, band.top, less),
            )}
          </>,
          'You are level with it',
        )}
      {last &&
        row(
          'last',
          valueOf(dial, last),
          <>
            <i className="dial-last" />
            Your <b>{last.name}</b> had {format(valueOf(dial, last))}
          </>,
          'The same as this one',
        )}
      {classesOf(band).map(({ value, called }) =>
        row(
          called,
          value,
          <>
            <b>
              {called} class of {design.year}
            </b>{' '}
            {dial === 'wireless' && !value ? 'goes without' : format(value)}
          </>,
          'Where you are',
        ),
      )}
    </div>
  );
}

function leaderWords(
  rival: ReactNode,
  amount: string,
  largest: string | undefined,
  { first, behind }: ReturnType<typeof standingOf>,
): ReactNode {
  if (largest)
    return first ? (
      <>
        Nobody is {largest === 'widest' ? 'wider' : 'taller'}. Next is {rival} with {amount}
      </>
    ) : (
      <>
        The {largest} is {rival} with {amount}
      </>
    );
  if (first)
    return (
      <>
        You lead. Next is {rival} with {amount}
      </>
    );
  if (behind)
    return (
      <>
        The best rival is {rival} with {amount}, below the top class
      </>
    );
  return (
    <>
      {rival} leads with {amount}
    </>
  );
}
