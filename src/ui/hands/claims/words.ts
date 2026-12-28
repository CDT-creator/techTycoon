import {
  type Business,
  claimFigure,
  claimLine,
  doubtOf,
  type Proof,
  type Seen,
} from '../../../business';
import type { ClaimKind, PhoneDesign } from '../../../design/types';
import type { ObjectId } from '../../lab/objects';

export const KIND_WORDS: Record<ClaimKind, { name: string; asks: string; picture: ObjectId }> = {
  fall: { name: 'A fall', asks: 'From how high does it get up again?', picture: 'weight' },
  water: { name: 'Water', asks: 'How long can it lie in the pool?', picture: 'space' },
  hours: { name: 'Hours of use', asks: 'How long does a full battery last?', picture: 'hours' },
  plugs: { name: 'The plug', asks: 'How often will it go in and out?', picture: 'power' },
  nits: { name: 'Brightness', asks: 'How much light does the screen give?', picture: 'display' },
};

/** How a line stands. It is said once, beside the figures, and the maker decides. */
export const PROOF_WORDS: Record<Proof, string> = {
  proved: 'Somebody has seen it',
  guess: 'Nobody has tried it yet',
  untrue: 'More than anybody has seen',
};

/** What has been seen of a phone, in as few words as fit beside the box. */
export function knownText({ held, gave }: Seen, write: (n: number) => string): string {
  if (held === undefined && gave === undefined) return 'nothing yet';
  if (gave === undefined) return `held ${write(held!)}`;
  if (held === undefined) return `not ${write(gave)}`;
  return held === gave ? write(held) : `held ${write(held)}, not ${write(gave)}`;
}

/** One sentence for the list in the garage, about a line on the box that somebody doubts. */
export function doubtLine(business: Business, design: PhoneDesign): string {
  const product = business.products.find((p) => p.design === design.id);
  const doubt = product && doubtOf(product, design, business.seed);
  if (!doubt) return '';
  const { claim, says } = doubt;
  const line = claimLine(claim, design);
  return `The box says “${line}”. Somebody measured ${claimFigure({ kind: claim.kind, value: says })}.`;
}
