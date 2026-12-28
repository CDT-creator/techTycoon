import type { PhoneDesign } from '../../design/types';
import { luck } from '../luck';
import { printedParts } from '../points';
import type { Line } from '../types';
import type { PartVerdict } from '../verdict';
import { bench } from './bench';
import { carry } from './carry';
import { causeOf } from './cause';
import { fill, type Slots, upper } from './grammar';
import { lid } from './lid';
import { type Paper, type PaperId, papers } from './papers';
import { slotsOf } from './slots';
import { type Company, type Story, storyOf } from './story';
import { tally } from './tally';
import { type Bank, mayBeSaid, type Voice } from './voice';

/** One review as it is printed: a headline, two or three sentences, and the cause with its number. */
export interface Piece {
  paper: Paper;
  part: PartVerdict;
  /** What it gives, in tenths. The four of them add up to the score as it is printed. */
  mark: number;
  headline: string;
  text: string[];
  /** The one line that did most harm, or most good where nothing did any. */
  cause: Line;
}

/** The four reviews of one phone, and the sentences they were made of, before the holes were filled. */
export interface Issue {
  /** What it follows from. When that changes it is written again. */
  key: string;
  pieces: Piece[];
  said: string[];
}

const voices: Record<PaperId, Voice> = { carry, tally, bench, lid };

/** Letters a review may have. More would not fit on its piece of paper. */
export const LONGEST = 300;

/** An issue is worked out once, however often it is opened again. */
const printed = new WeakMap<PhoneDesign, Issue>();

/**
 * The four reviews of a phone. They follow from the company, the phone and the day alone, so they read
 * the same whenever they are opened. A paper takes the sentence that it has not used for longest, which
 * depends on everything it wrote before: so the earlier issues are gone through first.
 */
export function issueFor(
  company: Company,
  designs: readonly PhoneDesign[],
  id: string,
  maker: string,
): Issue | null {
  const used = new Map<string, number>();
  for (const [at, product] of company.products.entries()) {
    const design = designs.find((d) => d.id === product.design);
    if (!design) continue;
    const key = [company.seed, at, product.launched, product.price, maker].join(' ');
    let issue = printed.get(design);
    if (issue?.key !== key) {
      const story = storyOf(company, product, designs, design, maker);
      issue = { key, ...write(story, slotsOf(story), company.seed, used) };
      printed.set(design, issue);
    }
    if (product.design === id) return issue;
    for (const saying of issue.said) used.set(saying, at);
  }
  return null;
}
export const piecesFor = (...about: Parameters<typeof issueFor>): Piece[] =>
  issueFor(...about)?.pieces ?? [];

function write(s: Story, slots: Slots, seed: number, used: ReadonlyMap<string, number>) {
  const said: string[] = [];
  const marks = printedParts(s.parts);
  const pieces = papers.map((paper): Piece => {
    const roll = (question: string) => luck(seed, s.design.id, paper.id, question);
    const plan = voices[paper.id](s, roll);
    /** What stands on the paper so far, headline first. */
    const written: string[] = [];
    const draw = (bank: Bank, room: number) => {
      const next = bank
        .flatMap((saying) => mayBeSaid(saying, s) ?? [])
        .map((saying) => ({ saying, text: fill(saying, slots) }))
        .filter(({ text }) => text.length <= room && !written.some((t) => echoes(t, text)))
        .map((c) => ({ ...c, last: used.get(c.saying) ?? -1, by: roll(c.saying) }))
        .reduce<{ saying: string; text: string; last: number; by: number } | null>(
          (a, b) => (a && (a.last - b.last || a.by - b.by) <= 0 ? a : b),
          null,
        );
      if (!next) return;
      written.push(next.text);
      said.push(next.saying);
    };
    draw(plan.headline, LONGEST);
    for (const bank of plan.text)
      draw(bank, LONGEST - written.slice(1).reduce((sum, t) => sum + t.length + 1, 0));
    const [headline = paper.name, ...text] = written;
    return {
      paper,
      part: s.review.parts[paper.part],
      mark: marks[paper.part],
      headline,
      text: named(text, upper(s.design.name.trim())),
      cause: causeOf(paper.part, s),
    };
  });
  return { pieces, said };
}

/** So many words in a row twice in one review is a slip. */
const ROW = 4;
const rowsOf = (text: string) => {
  const words = text.toLowerCase().match(/[\w’%$.]+/g) ?? [];
  return words.slice(ROW - 1).map((_, i) => words.slice(i, i + ROW).join(' '));
};
function echoes(before: string, after: string): boolean {
  const rows = new Set(rowsOf(before));
  return rowsOf(after).some((row) => rows.has(row));
}

/**
 * A sentence that begins with "It" speaks of the phone. Where the one before it spoke of something else
 * last, the phone is called by its name.
 */
function named(text: string[], name: string): string[] {
  return text.map((now, i) => {
    const before = text[i - 1]?.split(/(?<=[.?]) /).at(-1);
    if (!before || !/^It\b/.test(now)) return now;
    const clear = before.startsWith(name) || /^(It|This phone)\b/.test(before);
    return clear ? now : name + now.slice(2);
  });
}
