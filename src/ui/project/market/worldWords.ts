import {
  type Business,
  dateOn,
  HEARD,
  type Job,
  monthName,
  type Outlook,
  shortDate,
} from '../../../business';
import { percent } from './say';

/** "on 14 March", and only the month while nobody has said the day. */
function whenOf(day: number, { opened, day: today }: Business): string {
  const date = dateOn(opened, day);
  if (day <= today) return `since ${shortDate(date)}`;
  return day - today <= HEARD ? `on ${shortDate(date)}` : `in ${monthName(date.month)}`;
}

/** The new phone of a rival that takes most of a sale, in a sentence. Empty where none does. */
export function rivalLine({ newcomers }: Outlook, { business }: Job): string {
  const [worst] = newcomers.toSorted((a, b) => b.takes - a.takes);
  if (!worst) return '';
  const { rival, day, takes } = worst;
  const when = whenOf(day, business);
  const more = newcomers.length > 1 ? ' It is not the only one.' : '';
  return `${rival.company.name} has something new ${when}. It takes ${percent(takes)} of them in its first week, and less with every week after.${more}`;
}

/** What people have seen already in an earlier phone of the company. Empty where it is new to them. */
export function seenLine({ seen }: Outlook, { designs }: Job): string {
  const { share, like, news } = seen;
  const old = like && designs.find((d) => d.id === like.design);
  if (!share || !old) return '';
  const since = news.length
    ? `Since then only ${listed(news)} ${news.length > 1 ? 'are' : 'is'} new.`
    : 'Nothing about it is new.';
  return `${percent(share)} walk past, because they have seen ${old.name}. ${since}`;
}
const listed = (words: string[]) =>
  words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0]!;
