import { together, type Voice } from '../voice';
import { beside, memories, news, purses, verdicts } from './close';
import { type Asking, headlines, openings, seasons } from './open';

/** Per cent above a fair price from which on it is called something worse. */
const askingOf = (by: number, gap: number): Asking => {
  if (gap <= 0) return by <= -5 ? 'less' : 'fair';
  return by < 13 ? 'dear' : by < 32 ? 'steep' : 'wild';
};

/** What it costs, what it is worth, and what stands beside it. */
export const tally: Voice = (s, roll) => {
  const asking = askingOf(s.by, s.gap);
  const open = together(openings[asking], seasons);
  const end = together(verdicts[asking], memories, purses, news);
  return {
    headline: headlines[asking],
    text:
      roll('beside') < 0.75
        ? [open, beside, end]
        : [open, together(purses, memories, news), together(beside, verdicts[asking])],
  };
};
