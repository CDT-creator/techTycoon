import type { Company, PhoneDesign } from '../../../design/types';
import { figuresOf } from '../../design/figures';

/** Longest line that fits at the foot of the back. */
export const LONGEST_PRINT = 80;
export const LONGEST_NAME = 24;
export const LONGEST_TAGLINE = 60;

/** Lines for the foot of the back, for when nothing comes to mind. */
export const printIdeas = (company: Company | null, year: number) =>
  [
    ...(company
      ? [
          `Designed by ${company.name}. Dropped by you.`,
          `If found, please ring ${company.founder}`,
          `Model A1 ${company.name} ${year}`,
        ]
      : []),
    'No user serviceable parts inside. Several interesting ones.',
    `Made in small numbers, ${year}`,
    'Do not open. We mean it this time.',
    'Assembled with care on a Tuesday',
  ].map((line) => line.slice(0, LONGEST_PRINT));

export const nameIdeas = [
  'Kestrel',
  'Pocket Rocket',
  'Biscuit',
  'Number Nine',
  'Lantern',
  'Marmalade',
  'Plainsong',
  'Otter',
  'Teatime',
  'Paperweight',
  'Humbug',
  'Foxglove',
  'Dynamo',
  'Skylark',
  'Mint Condition',
  'Bramble',
  'Half Moon',
  'Semaphore',
  'Quiet One',
  'Tugboat',
];

const PRAISE: Record<string, string[]> = {
  speed: ['Waits for nobody', 'Faster than your fingers'],
  screen: ['Everything, brighter', 'A window, not a mirror'],
  camera: ['Remembers it better than you do', 'For people who take the photo'],
  battery: ['Still awake when you are not', 'Leave the charger at home'],
  build: ['Made to be put down hard', 'Survives you'],
  comfort: ['Forget it is there', 'Fits the hand you have'],
  extras: ['It does that as well', 'One more thing, several times over'],
};
const ANY = [
  'A phone. A good one.',
  'Answers when you call',
  'Better than it needs to be',
  'Nothing to explain',
];

/** Taglines that at least point at what the phone does best. */
export function taglineIdeas(design: PhoneDesign): string[] {
  const best = Object.entries(figuresOf(design).scores)
    .sort(([, a], [, b]) => b.value - a.value)
    .slice(0, 3);
  return [...best.flatMap(([id]) => PRAISE[id] ?? []), ...ANY];
}
