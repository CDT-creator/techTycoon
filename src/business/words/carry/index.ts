import { bandOf, together, type Voice } from '../voice';
import { advice, memories, praise, rivals } from './close';
import { headlines, openings, seasons } from './open';
import { remarks, spotless, troubles } from './why';

/** Points short of a wish that nobody would notice, and that are worth no more than a remark. */
const UNSEEN = 2;
const REMARK = 8;
/** And so little Fit is lost that these buyers would not call it a fault. */
const HARDLY = -0.1;

/** One phone, one week: how it was, where it falls short, and whether to buy it. */
export const carry: Voice = (s, roll) => {
  const band = bandOf(s.parts.fit, [3.3, 2.7, 2, 1]);
  const { score, short, effect } = s.weak;
  const trouble =
    short <= UNSEEN ? spotless : short <= REMARK || effect > HARDLY ? remarks : troubles[score];
  const good = s.strong && band !== 'poor' && praise[s.strong];
  const last = together(advice[band], rivals, memories);
  const open = together(openings[band], band !== 'top' && band !== 'poor' && seasons);
  // A phone that is liked is praised before it is blamed. Any other may still be good at something.
  const liked = band === 'top' || band === 'good';
  return {
    headline: headlines[band],
    text:
      good && roll('praise') < (liked ? 0.6 : 0.4) ? [open, good, trouble] : [open, trouble, last],
  };
};
