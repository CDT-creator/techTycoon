import { useState } from 'react';
import type { Cents, Range } from '../../../business';
import { sound } from '../../../audio';
import { measure } from '../../kit';
import type { Bill } from './bill';
import { type Story, StoryPanel } from '../Story';
import { MoneyPicture } from './MoneyPicture';
import { about, crowd } from './say';

/** The right and the upper edge of the money picture. They stay the same while something is tried. */
export interface Scale {
  most: number;
  top: Cents;
}

interface ResultProps {
  bill: Bill;
  phones: Range;
  scale: Scale;
  /** What is left in the end, as expected. */
  profit: Cents;
  /** On what condition: "with just the right order". */
  when: string;
  /** One line about what is being tried. */
  says: string;
  /** How it adds up, for a tap. */
  story(): Story;
}

/** What a choice comes to: money out against phones sold in small, and the sum in words. */
export function Result({ bill, phones, scale, profit, when, says, story }: ResultProps) {
  const [asked, setAsked] = useState(false);
  const won = profit >= 0;
  return (
    <>
      <button
        type="button"
        className="market-result"
        onClick={() => {
          sound('tap');
          setAsked(true);
        }}
      >
        <MoneyPicture
          bill={bill}
          phones={phones}
          most={scale.most}
          top={scale.top}
          words={{ paid: 'paid', earned: 'comes in' }}
          label={`${crowd(phones.middle)} phones wanted. ${
            bill.back === null
              ? 'The money never comes back.'
              : `The money is back after ${measure(bill.back)}.`
          }`}
        />
        <span aria-live="polite">
          <span>
            <b className="figure" data-won={won}>
              {about(Math.abs(profit))}
            </b>{' '}
            {won ? 'profit' : 'lost'}
            <i>, {when}</i>
          </span>
          <span>{says}</span>
        </span>
      </button>
      {asked && <StoryPanel story={story()} onClose={() => setAsked(false)} />}
    </>
  );
}
