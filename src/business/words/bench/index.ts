import { bugPoints, FAULT_POINTS, heatPoints } from '../../points';
import type { Story } from '../story';
import { bandOf, type Bank, together, type Voice } from '../voice';
import { headlines, openings, seasons, warm } from './open';
import { claims, factory, faults, heat, inItsFavour, memories, spotless, verdicts } from './why';

/** What cost most, first: the bugs, the heat, or what the factory let through. */
function mattersOf({ bugs, fault, skin, held }: Story): Bank[] {
  const lost: [Bank, number][] = [
    [faults, 1 - bugPoints(bugs.length)],
    [heat, 0.5 - heatPoints({ skin, held })],
    [factory, fault ? FAULT_POINTS : 0],
  ];
  return lost
    .filter(([, points]) => points > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([bank]) => bank);
}

/** Seven days on the bench: what went wrong, what did not, and whether to trust it. */
export const bench: Voice = (s, roll) => {
  const band = bandOf(s.parts.reliability, [1.8, 1.4, 1, 0.6]);
  /** At either end the opening has to say what it thinks. */
  const clear = band === 'top' || band === 'poor';
  const [first, second] = mattersOf(s);
  const end = together(verdicts[band], memories, first && band !== 'poor' && inItsFavour);
  const main = first ?? spotless;
  const rest = second && roll('second') < 0.4 ? second : end;
  const { tried } = s;
  // Not its faults brought the score down here, and not one word may sound as if they had.
  const heated = s.hot && s.bugs.length < 2 && band !== 'top' && band !== 'good';
  return {
    headline: heated ? warm.headlines : headlines[band],
    // A box that is wrong comes before anything else that went wrong.
    text: [
      heated ? warm.openings : together(openings[band], !clear && seasons),
      ...(!tried ? [main, rest] : tried.held ? [main, claims] : [claims, main]),
    ],
  };
};
