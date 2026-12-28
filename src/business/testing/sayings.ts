/** Everything the papers can say, in one list, for the tests that read all of it. */
import * as benchOpen from '../words/bench/open';
import * as benchWhy from '../words/bench/why';
import * as carryClose from '../words/carry/close';
import * as carryOpen from '../words/carry/open';
import * as carryWhy from '../words/carry/why';
import * as lidClose from '../words/lid/close';
import * as lidOpen from '../words/lid/open';
import * as lidWhy from '../words/lid/why';
import * as tallyClose from '../words/tally/close';
import * as tallyOpen from '../words/tally/open';
import { type Bank, textOf } from '../words/voice';

/** How each paper begins, by the kind of score it gives. */
export const beginnings: Record<string, { headlines: object; openings: object }> = {
  carry: carryOpen,
  tally: tallyOpen,
  bench: benchOpen,
  lid: lidOpen,
};

const isBank = (found: unknown): found is Bank => Array.isArray(found);
/** Every bank inside a module, however deep it lies. */
const banksIn = (found: unknown): Bank[] => {
  if (isBank(found)) return [found];
  return typeof found === 'object' && found ? Object.values(found).flatMap(banksIn) : [];
};
const textsOf = (found: unknown) => banksIn(found).flat().map(textOf);

const { headlines: warmHeads, openings: warmOpenings } = benchOpen.warm;
export const headlines = [
  ...Object.values(beginnings).flatMap((paper) => textsOf(paper.headlines)),
  ...textsOf(warmHeads),
];
export const sentences = [
  ...[carryOpen, tallyOpen, benchOpen, lidOpen].flatMap(({ openings, seasons }) => [
    ...textsOf(openings),
    ...textsOf(seasons),
  ]),
  ...textsOf(warmOpenings),
  ...[benchWhy, carryClose, carryWhy, lidClose, lidWhy, tallyClose].flatMap(textsOf),
];
export const sayings = [...headlines, ...sentences];
