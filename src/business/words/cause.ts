import type { Line } from '../types';
import { SCORE_WORD } from '../verdict/places';
import { upper } from './grammar';
import type { Paper } from './papers';
import type { Story } from './story';

const usd = (n: number) => `$${n.toLocaleString('en-GB')}`;

/** The one line behind a mark, with its number. A tap on the mark shows the whole sum, so this is short. */
export function causeOf(part: Paper['part'], { weak, product, review }: Story): Line {
  const { cause } = review.parts[part];
  if (part === 'fit' && weak.effect < 0) {
    const { score, ours, wanted } = weak;
    return { ...cause, text: `${upper(SCORE_WORD[score])}: ${ours}, and they ask for ${wanted}.` };
  }
  if (part === 'value')
    return { ...cause, text: `${usd(product.price)} asked, and ${usd(product.fair)} is fair.` };
  return cause;
}
