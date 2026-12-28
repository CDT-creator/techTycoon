import { describe, expect, it } from 'vitest';
import { buyers } from '../../design/buyers';
import { rivals } from '../../design/presets';
import { klasses, template } from '../../design/templates';
import type { PhoneDesign } from '../../design/types';
import { opened } from '../open';
import { anyLuck, comesOut } from '../testing/launched';
import { sayings } from '../testing/sayings';
import { anyPhone, dice, pick } from '../testing/phones';
import type { Business } from '../types';
import { YEARS } from '../../design/years';
import { type Issue, issueFor, LONGEST, type Piece, piecesFor } from './reviews';
import { upper } from './grammar';
import { slotsOf } from './slots';
import { type Story, storyOf } from './story';

const MAKER = 'Northwind';
const NAMES = ['Model One', 'Finch', 'Slate', 'Harbour', 'one', 'Really?', 'Pocket No.', 'Dune X'];
const LAUNCHES = 8;

interface Launch {
  issue: Issue;
  story: Story;
  /** Everything it may say, all holes filled. */
  words: string;
}
interface Company {
  business: Business;
  designs: PhoneDesign[];
  launches: Launch[];
}

const roll = dice(2007);
const aims = buyers.map(({ id }) => id);
/** Phones nobody would build, for the sentences that only they deserve. */
function odd(year: number): PhoneDesign[] {
  const top = template(year, 'top');
  const entry = template(year, 'entry');
  return [
    { ...top, body: { ...top.body, thickness: top.body.thickness * 0.86 } },
    { ...top, inside: { ...top.inside, battery: top.inside.battery * 2 } },
    {
      ...entry,
      inside: { ...entry.inside, haptics: 'none' },
    },
    {
      ...entry,
      box: { ...entry.box, art: 'blank', contents: [], pattern: 'none', print: 'flat' },
      inside: { ...entry.inside, battery: entry.inside.battery / 2 },
    },
    {
      ...top,
      back: { ...top.back, material: 'walnut', finish: 'satin' },
      display: { ...top.display, bezelSide: 9, bezelTop: 20, bezelBottom: 20 },
    },
  ];
}
/** Every class and every phone of a rival, and one of each year that nobody would think of. */
const phones = [
  ...YEARS.flatMap((year) => [
    ...klasses.map((klass) => template(year, klass)),
    anyPhone(roll, year, 3),
    ...(year % 3 ? [] : odd(year)),
  ]),
  ...rivals.map(({ design }) => design),
].map((design, i) => ({
  ...design,
  id: `phone ${i}`,
  aim: pick(aims, roll),
  name: `${pick(NAMES, roll)}${i % 3 ? '' : ` ${(i % 7) + 2}`}`,
}));
/** A company that puts eight phones on sale, one after another, with any luck at all. */
function company(seed: number): Company {
  const from = pick(YEARS.slice(0, -3), roll);
  const near = phones.filter(({ year }) => year >= from && year < from + 4);
  const designs = Array.from(
    { length: LAUNCHES },
    (_, i) => near[Math.floor(((i + roll()) * near.length) / LAUNCHES)]!,
  ).filter((d, i, all) => all.indexOf(d) === i);
  let business = opened(from, seed);
  for (const design of designs) business = comesOut(business, design, anyLuck(roll));
  const launches = business.products.map((product, i) => {
    const issue = issueFor(business, designs, product.design, MAKER)!;
    const story = storyOf(business, product, designs, designs[i]!, MAKER);
    return { issue, story, words: Object.values(slotsOf(story)).join(' ') };
  });
  return { business, designs, launches };
}
const companies = Array.from({ length: 260 }, (_, seed) => company(seed));
const launches = companies.flatMap((c) => c.launches);
/** A phone may be called anything, so its name is taken out before the words are looked at. */
function bare(text: string, { design, last }: Story): string {
  const names = [design.name, upper(design.name), ...(last ? [last.name, upper(last.name)] : [])];
  return names.reduce((t, name) => t.replaceAll(name, 'Orbit'), text);
}
const each = (check: (piece: Piece, launch: Launch, whole: string) => void) => {
  for (const launch of launches)
    for (const piece of launch.issue.pieces) {
      const headline = bare(piece.headline, launch.story);
      const text = piece.text.map((t) => bare(t, launch.story));
      check({ ...piece, headline, text }, launch, text.join(' '));
    }
};

describe('the reviews of two thousand phones', () => {
  it('have a headline and two or three sentences, and fit on their paper', () => {
    expect(launches.length).toBeGreaterThan(1900);
    each(({ headline, text }, _, whole) => {
      expect(headline.length, headline).toBeGreaterThan(1);
      expect(headline.length, headline).toBeLessThanOrEqual(48);
      expect(text.length, whole).toBeGreaterThanOrEqual(2);
      expect(text.length).toBeLessThanOrEqual(3);
      expect(whole.length, whole).toBeLessThanOrEqual(LONGEST + 20);
    });
  });

  it('are written without a slip', () => {
    each(({ headline }, _, whole) => {
      for (const text of [headline, whole]) {
        expect(text).not.toMatch(/[{}]|undefined|NaN|null|Infinity|\$-|--/);
        expect(text).not.toMatch(/ {2}|\s[,.;:]|\.\.|,,|[,;:][.]|\?\./);
        expect(text).not.toMatch(/\b(a) (?=[aeio]|8|11\b|18\b)/i);
        expect(text).not.toMatch(/\ban (?=[^aeiou8h1])/i);
        expect(text).not.toMatch(/\b(one|1) (faults|years|hours)\b|\b(the the|a a|an an|is is)\b/i);
        expect(text).not.toMatch(/\bzero|\bno faults? in Orbit/i);
      }
      expect(whole).toMatch(/^[“$\dA-Z].*[.?!”]$/s);
      // Every sentence begins with a capital.
      expect(whole).not.toMatch(/[.?!] [a-z]/);
    });
  });

  it('give no number that is not in the phone, its price or the shops', () => {
    each(({ headline }, { words }, whole) => {
      for (const [number] of `${headline} ${whole}`.matchAll(/\d[\d,.]*\d|\d/g))
        expect(words.includes(number), `${number} in ${whole}`).toBe(true);
    });
  });

  it('say nothing that is not so', () => {
    /** What a sentence says, and when that is true. */
    const claims: [says: RegExp, isSo: (s: Story) => boolean][] = [
      [/report is short|bored, and glad|nothing fell off/i, (s) => s.parts.reliability >= 1.8],
      [/found no faults|No faults, no heat|found in .* none/i, (s) => !s.bugs.length],
      [/(four|five|six|seven|eight|nine|ten|eleven) faults/i, (s) => s.bugs.length >= 4],
      [/one fault|single fault/i, (s) => s.bugs.length === 1],
      [/keep cool|stays cool|Heat is not a problem/, (s) => !s.hot],
      [/runs warm|Heat is the matter|oven gloves/, (s) => s.hot],
      [/fault of the factory|factory let something/, (s) => !!s.fault],
      [/more than once, and one can tell|three times over/, (s) => s.rounds >= 2],
      [/bargain|cheaper than it has|too little for/i, (s) => s.gap < 0],
      [/(?<!asked )too much|too many|over the odds|a little proud/i, (s) => s.gap > 0],
      [/three points out of three/, (s) => s.parts.value === 3],
      [/Nothing (else )?in the shops suits/, (s) => !s.above],
      [/which suits .* better|the better phone/, (s) => (s.above?.fit ?? 0) > s.parts.fit],
      [/gets away with it|does less\./, (s) => (s.below?.price ?? 0) > s.product.price],
      [/Nobody else sells|is the first with|no other phone in the shops can/, (s) => !!s.fresh[0]],
      [/thinnest|Nothing in the shops is thinner/, (s) => s.good.includes('thinnest')],
      [
        /first phone from|never sold a phone|has ever (built|made)|first phone only once/,
        (s) => s.nth === 1,
      ],
      [/cannot focus/, (s) => /fixed|basic/.test(s.facts.lenses[0]!.name)],
      [/battery (is the trouble|gives up)|small battery/i, (s) => s.weak.score === 'battery'],
      [/battery outlasted|stopped thinking about plugs/, (s) => s.strong === 'battery'],
      [/slow, like the lift|thinks before it acts/, (s) => s.weak.score === 'speed'],
      [
        /without a complaint|Nothing to add|Nothing happened this week/i,
        (s) => s.weak.short <= 8 || s.weak.effect > -0.1,
      ],
      [
        /lend it to a builder|Holds up|takes a knock|could not break it/i,
        (s) => s.tried?.held !== false,
      ],
      [/the box is right|and so do we now/, (s) => !!s.tried?.held],
      [/We came to|printed a wish/, (s) => s.tried?.held === false],
    ];
    const met = claims.map(() => 0);
    each(({ headline }, { story }, whole) => {
      claims.forEach(([says, isSo], i) => {
        if (!says.test(`${headline} ${whole}`)) return;
        met[i]!++;
        expect(isSo(story), `${headline}: ${whole}`).toBe(true);
      });
    });
    // Each of these was really said by somebody, or it proves nothing.
    met.forEach((times, i) => expect(times, String(claims[i]![0])).toBeGreaterThan(0));
  });

  it('do not say one thing twice, and speak of the rivals of that very day', () => {
    each(({ text }, { story }, whole) => {
      const sentences = text.flatMap((t) => t.split(/(?<=[.?]) /));
      expect(new Set(sentences).size, whole).toBe(sentences.length);
      const { rival } = story;
      if (rival && whole.includes('came out')) expect(rival.design.year).toBe(story.year);
    });
  });
});

describe('a company that launches again and again', () => {
  it('never reads the same headline or the same opening twice', () => {
    for (const { launches: list } of companies)
      for (const paper of [0, 1, 2, 3]) {
        // A sentence belongs to one kind of score, and none has fewer than eight ways to begin.
        const heads = list.map(({ issue }) => issue.pieces[paper]!.headline);
        const plain = heads.filter((h) => !/\d/.test(h));
        expect(new Set(plain).size, plain.join(' | ')).toBe(plain.length);
        const opens = list.map(({ issue }) => issue.pieces[paper]!.text[0]!);
        expect(new Set(opens).size).toBe(opens.length);
      }
  });

  it('meets nearly every sentence that was written, sooner or later', () => {
    const said = new Set(launches.flatMap(({ issue }) => issue.said));
    const never = sayings.filter((saying) => !said.has(saying));
    expect(never.length, never.join('\n')).toBeLessThan(sayings.length * 0.015);
  });

  it('reads the same again tomorrow, and something else in another company', () => {
    const { business, designs } = companies[0]!;
    const id = business.products[2]!.design;
    const before = piecesFor(business, designs, id, MAKER).map((p) => p.text);
    const again = designs.map((d) => ({ ...d }));
    expect(piecesFor(business, again, id, MAKER).map((p) => p.text)).toEqual(before);
    const other = { ...business, seed: business.seed + 1 };
    expect(piecesFor(other, again, id, MAKER).map((p) => p.text)).not.toEqual(before);
    expect(piecesFor(business, designs, 'no such phone', MAKER)).toEqual([]);
  });
});
