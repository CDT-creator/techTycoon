import type { Bug, LabChoice, LabSheet, Range } from '../../../business';

// prettier-ignore
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
/** "Four", "13". */
export const inWords = (n: number) => NUMBERS[n] ?? String(n);
export const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

/** "2 to 6", "up to 3", or one number when both ends are the same. */
export const span = ({ low, high }: Pick<Range, 'low' | 'high'>) =>
  low === high ? `${low}` : low ? `${low} to ${high}` : `up to ${high}`;

/** "Four bugs have a name". */
export function namedTitle(known: readonly Bug[]): string {
  const { length } = known;
  if (!length) return 'Nothing left with a name';
  return length === 1 ? 'One bug has a name' : `${capital(inWords(length))} bugs have a name`;
}

/** What became of the last round, and what may still be in there. */
export function hiddenLine({ hidden, round, mended }: LabSheet): string {
  const again = round > 1 ? `${capital(inWords(mended))} mended since last time. ` : '';
  if (!hidden.high) return `${again}Nobody thinks that there are more.`;
  if (hidden.high === 1) return `${again}${hidden.low ? 'One more is' : 'One more may be'} hiding.`;
  return hidden.low
    ? `${again}Another ${span(hidden)} are hiding.`
    : `${again}${capital(span(hidden))} more may be hiding.`;
}

export const GRAVE: Record<Bug['grave'], string> = {
  1: 'a nuisance',
  2: 'annoying',
  3: 'serious',
};

export const TITLES: Record<LabChoice['id'], string> = {
  rush: 'Rush it out',
  plan: 'On plan',
  round: 'Another round',
};
/** On the button that decides. */
export const DECIDE: Record<LabChoice['id'], string> = {
  rush: 'Out with it, bugs and all',
  plan: 'Mend what has a name, and on',
  round: 'Back into the lab',
};
/** Said in the garage afterwards. */
export const DECIDED: Record<LabChoice['id'], string> = {
  rush: 'Out of the lab, bugs and all.',
  plan: 'Every bug with a name is mended.',
  round: 'Back in the lab for another round.',
};

/** "2 to 6 bugs left", as an answer leaves the phone. */
export const bugsLeft = (bugs: Range) =>
  bugs.high === 0
    ? 'No bug that anybody knows of'
    : `${span(bugs)} ${bugs.high === 1 ? 'bug' : 'bugs'} left`;
