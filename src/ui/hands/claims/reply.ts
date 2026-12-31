import type { Reply, ReplyCard } from '../../../business';
import type { ObjectId } from '../../lab/objects';
import { dollars } from '../../project/costs';

const count = (n: number) => Math.round(Math.abs(n)).toLocaleString('en-GB');

export const REPLIES: Record<Reply, { name: string; picture: ObjectId; go: string }> = {
  own: { name: 'Own up', picture: 'review', go: 'Print the stickers' },
  silent: { name: 'Say nothing', picture: 'hourglass', go: 'Look the other way' },
  insist: { name: 'Insist', picture: 'campaign', go: 'Stand by the box' },
};

/** What an answer does, before it is given. `known` when the maker has seen for themselves that the box is wrong. */
export function promiseOf({ id, back, mended, mistrust, wrong }: ReplyCard, known: boolean) {
  const watched = mistrust && mistrust.launches > 1 ? 'next two phones' : 'next phone';
  switch (id) {
    case 'own':
      return mended
        ? `A sticker on every box, and ${count(mended)} mended for nothing. Shops look twice at your ${watched}.`
        : `A sticker on every box before anybody buys one. Shops look twice at your ${watched}.`;
    case 'silent':
      return `It smoulders. ${back ? `${count(back)} come back, and shops` : 'Shops'} look twice at your ${watched}.`;
    case 'insist': {
      const told = `it is told everywhere${wrong!.back ? `, and ${count(wrong!.back)} come back` : ''}`;
      return known
        ? `You know that it is wrong. Soon ${told}.`
        : `If the box is right, the story dies. If not, ${told}.`;
    }
  }
}

/** The two figures of an answer: how the sale ends, and what goes with that. */
export function figuresOf({ profit, wrong, money }: ReplyCard, known: boolean): [string, string] {
  if (wrong)
    return known
      ? [dollars(wrong.profit), `${dollars(profit)} by a miracle`]
      : [dollars(profit), `or ${dollars(wrong.profit)}`];
  return [dollars(profit), money ? `${dollars(money)} now` : 'nothing now'];
}

type Outcome = Omit<ReplyCard, 'id' | 'wrong'>;
/** What came of it, once it has been said. `right` when somebody tried it again, and it held. */
export function endOf({ wrong, ...card }: ReplyCard, right: boolean) {
  const end: Outcome = wrong && !right ? wrong : card;
  const { back, mended, fans, profit, mistrust } = end;
  const [title, text] = {
    own: [
      'The stickers are on',
      'Most people shrugged and kept the phone. A maker who says so is rare enough.',
    ],
    silent: ['It smoulders', 'Nobody has asked again. Everybody who looks for the phone finds it.'],
    insist: right
      ? ['It held', 'Somebody filmed it again, and the box was right. The story is over.']
      : ['Now everybody has tried it', 'It was filmed again, by many people, and it did not hold.'],
  }[card.id];
  const lines: [figure: string, what: string][] = [
    [dollars(profit), 'is where the sale is heading now'],
    ...(back ? [[count(back), 'phones came back'] as [string, string]] : []),
    ...(mended ? [[count(mended), 'phones mended for nothing'] as [string, string]] : []),
    ...(fans ? [[count(fans), fans > 0 ? 'fans lost' : 'fans won'] as [string, string]] : []),
    ...(mistrust
      ? [
          [
            mistrust.launches > 1 ? 'Your next two' : 'Your next',
            'will be looked at twice by shops and reviewers',
          ] as [string, string],
        ]
      : []),
  ];
  return { title: title!, text: text!, lines };
}
