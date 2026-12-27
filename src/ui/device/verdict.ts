import type { Facts, ScoreId } from '../../design/engineering';
import type { PhoneDesign } from '../../design/types';
import { money } from '../kit/format';
import { chipSpeed, forIts, list, mainQuality, NUMBERS, scoreRounds } from './compare';
import { factsOf, figuresOf, type Phone, scoreIds } from './phones';
import { grams, mm, type Units } from './spec';

/** What a comparison comes down to, in sentences built from the figures. */

/** Who a phone suits when it leads in something. */
const SUITS: Record<ScoreId, string> = {
  speed: 'anyone who plays games',
  screen: 'people who watch films in bed',
  camera: 'people who take a lot of pictures',
  battery: 'long days away from a charger',
  build: 'people who drop things',
  comfort: 'small hands and small pockets',
  extras: 'people who use every feature',
};
/** What a score comes down to when the year is left out of it. */
const RAW: Partial<Record<ScoreId, (f: Facts) => number>> = {
  speed: chipSpeed,
  screen: (f) => f.screen.ppi * f.d.display.brightness,
  camera: mainQuality,
  battery: (f) => f.hours,
};

/** How far apart in time the phones are. */
export function yearsApart(phones: Phone[]): number {
  const years = phones.map((p) => p.design.year);
  return Math.max(...years) - Math.min(...years);
}

/** Said beside the scores when the phones are from different years. */
export function fairness(phones: Phone[]): string | null {
  const apart = yearsApart(phones);
  if (!apart) return null;
  const old = phones.reduce((a, b) => (b.design.year < a.design.year ? b : a));
  const gap = apart === 1 ? 'a year' : `${NUMBERS[apart] ?? apart} years`;
  return `These phones are ${gap} apart. Each score is for its own year, so ${old.name} is judged against the phones of ${old.design.year}. Raw figures put them on one scale.`;
}

/** A sentence for each phone, the one that leads most first, and any word of caution. */
export function verdict(phones: Phone[]): { opening: string; suits: string; caution: string } {
  const outright = scoreRounds(phones).filter((r) => r.entries.filter((e) => e.wins).length === 1);
  const [first, ...others] = phones
    .map((phone, i) => ({
      phone,
      on: outright.filter((r) => r.entries[i]!.wins).map((r) => r.id as ScoreId),
    }))
    .sort((a, b) => b.on.length - a.on.length)
    .map(({ phone, on }) => judge(phone, on, phones));
  return {
    ...(outright.length
      ? { opening: first!, suits: others.join(' ') }
      : {
          opening: `There is almost nothing between ${list(phones.map((p) => p.name))}.`,
          suits: 'Pick the one you would rather look at.',
        }),
    caution: phones
      .filter((p) => figuresOf(p.design).problems.some((q) => q.level === 'stop'))
      .map((p) => `${p.name} cannot be built yet, so its scores are a promise and not a fact.`)
      .join(' '),
  };
}

/** More than this many scores are counted and not listed. */
const LISTED = 3;

/** "Spire is ahead on battery. It suits long days away from a charger and costs $40 less to make." */
function judge({ name, design }: Phone, on: ScoreId[], phones: Phone[]): string {
  const others = phones.map((p) => p.design).filter((d) => d !== design);
  const saved = Math.min(...others.map((d) => figuresOf(d).cost.total)) - costOf(design);
  const cheap =
    saved > costOf(design) * 0.15 &&
    `costs ${others.length > 1 ? 'at least ' : ''}${money(Math.round(saved)).replace('.00', '')} less to make`;
  const lead = (id: ScoreId) =>
    scoreOf(design, id) - Math.max(...others.map((d) => scoreOf(d, id)));
  const best = on.toSorted((a, b) => lead(b) - lead(a));
  if (!best.length) {
    const far = beatsOlder(design, others);
    if (far)
      return `${name} is ahead on nothing for its year, but ${forIts[far].its} is far better.`;
    return `${name} is ahead on nothing${cheap ? `, but ${cheap}` : ' here'}.`;
  }
  const what =
    best.length === scoreIds.length
      ? 'everything'
      : best.length > LISTED
        ? `${NUMBERS[best.length]} of ${NUMBERS[scoreIds.length]} scores, ${best[0]} most of all`
        : list(best);
  // An old phone can be ahead for its year and still be no match for a newer one.
  const now = best.find((id) => holdsUp(id, design, others));
  const more = [now && `suits ${SUITS[now]}`, cheap].filter((part) => !!part);
  const start = `${name} is ahead on ${what}${now ? '' : ' for its year'}.`;
  return more.length ? `${start} It ${list(more as string[])}.` : start;
}
const costOf = (d: PhoneDesign) => figuresOf(d).cost.total;
const scoreOf = (d: PhoneDesign, id: ScoreId) => figuresOf(d).scores[id].value;

const holdsUp = (id: ScoreId, design: PhoneDesign, others: PhoneDesign[]) => {
  const raw = RAW[id];
  const newer = others.filter((d) => d.year > design.year);
  return !raw || newer.every((d) => raw(factsOf(design)) >= raw(factsOf(d)) * 0.85);
};

/** What a phone does far better than the older ones, whatever each was worth in its day. */
function beatsOlder(design: PhoneDesign, others: PhoneDesign[]): ScoreId | undefined {
  if (!others.some((d) => d.year < design.year)) return undefined;
  const times = (id: ScoreId) => {
    const raw = RAW[id];
    return raw ? raw(factsOf(design)) / Math.max(...others.map((d) => raw(factsOf(d))), 1e-6) : 0;
  };
  const best = scoreIds.reduce((a, b) => (times(b) > times(a) ? b : a));
  return times(best) > 1.25 ? best : undefined;
}

/** How the bodies differ, from the first phone's side: "Spire is 45 mm taller than Pip." */
export function sizeWords(phones: Phone[], units: Units): string[] {
  const [first, ...others] = phones;
  const own = factsOf(first!.design);
  const length = (n: number) => mm(n, units);
  const mass = (n: number) => grams(n, units);
  return others.map((other) => {
    const its = factsOf(other.design);
    const parts = [
      word(own.body.height - its.body.height, 0.5, ['taller', 'shorter'], length),
      word(own.body.width - its.body.width, 0.5, ['wider', 'narrower'], length),
      word(own.body.thickness - its.body.thickness, 0.1, ['thicker', 'thinner'], length),
      word(Math.round(own.weight) - Math.round(its.weight), 1, ['heavier', 'lighter'], mass),
    ].filter((w) => w !== null);
    return parts.length
      ? `${first!.name} is ${list(parts)} than ${other.name}.`
      : `${first!.name} and ${other.name} are the same size and weight.`;
  });
}
function word(
  by: number,
  least: number,
  [more, less]: [string, string],
  show: (n: number) => string,
): string | null {
  if (Math.abs(by) < least - 1e-6) return null;
  return `${show(Math.abs(by))} ${by > 0 ? more : less}`;
}
