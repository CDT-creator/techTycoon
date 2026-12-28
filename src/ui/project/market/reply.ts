import type { Range } from '../../../business';
import type { BuyerId } from '../../../design/types';

type Mood = 'worse' | 'same' | 'better';

/** What one of them says after a week with it. True of any phone in any year. */
const SAID: Record<BuyerId, Record<Mood, string>> = {
  students: {
    better: 'I showed it to my flat. I had to ask for it back.',
    same: 'It is fine. My mum would call it fine as well.',
    worse: 'I would buy it if the other one was sold out.',
  },
  everyday: {
    better: 'It did what I asked. I told my brother.',
    same: 'It is a phone. It rings. I am not unhappy.',
    worse: 'My old one had its faults, but I knew them.',
  },
  creators: {
    better: 'I stopped taking notes and started using it.',
    same: 'I can work with it. I can work with most things.',
    worse: 'I kept putting it down. That is never a good sign.',
  },
  power: {
    better: 'I went looking for something to complain about and ran out of evening.',
    same: 'It measures about as well as it reads.',
    worse: 'I liked it more on paper.',
  },
  business: {
    better: 'Nobody in the office rang me about it. That is praise.',
    same: 'It will do. I have signed for worse.',
    worse: 'Three meetings in, somebody asked for the old ones back.',
  },
};

const moodOf = ({ middle }: Range): Mood =>
  middle > 0.04 ? 'better' : middle < -0.04 ? 'worse' : 'same';

export const replyOf = (group: BuyerId, word: Range) => SAID[group][moodOf(word)];

/** The same as a figure: what it means for the forecast. */
export function meaningOf(word: Range): string {
  const mood = moodOf(word);
  return mood === 'same'
    ? 'They rate it just as the reviewers will, give or take a tenth of a point.'
    : `They rate it about ${Math.abs(word.middle).toFixed(1)} ${mood} than the reviewers will.`;
}
