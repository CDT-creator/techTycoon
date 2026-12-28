import type { ScoreParts } from '../types';

/** Four papers, each with an eye for one part of the score. */
export type PaperId = 'carry' | 'tally' | 'bench' | 'lid';

export interface Paper {
  id: PaperId;
  name: string;
  /** Under its head, on every issue. */
  motto: string;
  part: keyof ScoreParts;
}

/** In the order in which they come in, which is that of the parts. */
export const papers: readonly Paper[] = [
  { id: 'carry', name: 'Daily Carry', motto: 'One phone, one pocket, one week', part: 'fit' },
  {
    id: 'tally',
    name: 'The Tally',
    motto: 'What things cost, and what they are worth',
    part: 'value',
  },
  {
    id: 'bench',
    name: 'Bench Nine',
    motto: 'Bought in a shop, tested till it breaks',
    part: 'reliability',
  },
  { id: 'lid', name: 'Lid Off', motto: 'Things, and how they are made', part: 'design' },
];
