import type { Topic } from '../../types';
import type { Story } from '../story';
import { bandOf, type Bank, together, type Voice } from '../voice';
import { memories, verdicts } from './close';
import { headlines, openings, seasons } from './open';
import { boxes, liked, minded, plain } from './why';

/** A box is worth a word where the phone is not. */
const BOX: readonly Topic[] = ['lid', 'opening', 'contents'];

/** What stands out for good: the cause of the mark where that is a good one, or else anything it does well. */
function praiseFor({ good, review }: Story): Bank {
  const { about, effect } = review.parts.design.cause;
  if (effect > 0 && about && !BOX.includes(about)) return liked[about] ?? plain;
  const own = good.filter((topic) => !BOX.includes(topic));
  if (own.length) return together(...own.map((topic) => liked[topic]));
  return together(plain, ...good.map((topic) => liked[topic]));
}
/** What did most harm to the look, or what is missing from the box. */
function blameFor({ review, missing }: Story): Bank | undefined {
  const { about, effect } = review.parts.design.cause;
  return effect < 0 && about ? minded[about] : missing.length ? minded.contents : undefined;
}

/** The look of it, the feel of it, the box it came in, and whether anybody did it first. */
export const lid: Voice = (s, roll) => {
  const band = bandOf(s.parts.design, [0.8, 0.6, 0.4, 0.3]);
  const clear = band === 'top' || band === 'poor';
  const praise = praiseFor(s);
  const blame = blameFor(s);
  const end = together(verdicts[band], memories, !s.good.includes('opening') && boxes);
  // A phone that is liked is praised before it is blamed, and any other the other way round. What the
  // mark came from is always one of the two.
  const liking = band === 'top' || band === 'good';
  const [first, second] = !blame
    ? [praise, end]
    : liking
      ? [praise, blame]
      : [blame, roll('second') < 0.6 ? praise : end];
  return {
    headline: headlines[band],
    text: [together(openings[band], !clear && seasons), first, second],
  };
};
