import type { Facts, Figures, ScoreId } from '../../design/engineering';
import type { PhoneDesign } from '../../design/types';
import { money } from '../kit/format';
import { capital, chipSpeed, forIts, LEVEL, list, mainQuality, NUMBERS } from './compare';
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

/** A short paragraph: who comes out ahead, then who each phone suits, and any word of caution. */
export function verdict(phones: Phone[]): { opening: string; suits: string; caution: string } {
  const all = phones.map((p) => figuresOf(p.design));
  const alike = scoreIds.every((id) => {
    const values = all.map((f) => f.scores[id].value);
    return Math.max(...values) - Math.min(...values) <= LEVEL;
  });
  return {
    opening: opening(phones, all),
    suits: alike
      ? 'Pick the one you would rather look at.'
      : phones.map((_, i) => suits(phones, i)).join(' '),
    caution: phones
      .filter((_, i) => all[i]!.problems.some((p) => p.level === 'stop'))
      .map((p) => `${p.name} cannot be built yet, so its scores are a promise and not a fact.`)
      .join(' '),
  };
}

function opening(phones: Phone[], all: Figures[]): string {
  const order = phones
    .map((p, i) => ({ name: p.name, value: all[i]!.overall.value }))
    .sort((a, b) => b.value - a.value);
  const [first, second] = [order[0]!, order[1]!];
  const last = order[order.length - 1]!;
  const year = yearsApart(phones) ? ', each judged against its own year' : '';
  if (first.value - last.value <= LEVEL)
    return `There is almost nothing between ${list(order.map((o) => o.name))} overall${year}.`;
  if (first.value - second.value <= LEVEL)
    return `${first.name} and ${second.name} are level overall, and ${last.name} is ${second.value - last.value} points behind${year}.`;
  const how = first.value - second.value >= 12 ? 'comes out well ahead' : 'comes out ahead';
  const rest = list(order.slice(1).map((o) => String(o.value)));
  return `${first.name} ${how}, ${first.value} to ${rest}${year}.`;
}

/** Who should have this phone, from where it leads the others most. */
function suits(phones: Phone[], i: number): string {
  const { name, design } = phones[i]!;
  const others = phones.filter((_, j) => j !== i).map((p) => p.design);
  const own = figuresOf(design);
  const lead = (id: ScoreId) =>
    own.scores[id].value - Math.max(...others.map((d) => figuresOf(d).scores[id].value));
  /** An old phone can score well for its year and still be no match for a newer one. */
  const newer = others.filter((d) => d.year > design.year);
  const holdsUp = (id: ScoreId) => {
    const raw = RAW[id];
    return !raw || newer.every((d) => raw(factsOf(design)) >= raw(factsOf(d)) * 0.85);
  };
  const leads = scoreIds.filter((id) => lead(id) > LEVEL).sort((a, b) => lead(b) - lead(a));
  const today = leads.filter(holdsUp).slice(0, 2);
  const once = leads.find((id) => !holdsUp(id));

  const saved = Math.min(...others.map((d) => figuresOf(d).cost.total)) - own.cost.total;
  const least = others.length > 1 ? 'at least ' : '';
  const cheap =
    saved > own.cost.total * 0.15
      ? `costs ${least}${money(Math.round(saved)).replace('.00', '')} less to make`
      : '';
  const past = once
    ? ` ${capital(forIts[once].its)} was the bigger achievement for ${design.year}, but time has moved on.`
    : '';

  const ahead = rawLeads(design, others).filter((id) => !today.includes(id));
  const on = `On raw figures ${list(ahead.map((id) => forIts[id].its))} ${ahead.length > 1 ? 'are' : 'is'} well ahead`;
  if (today.length) {
    const who = list(today.map((id) => SUITS[id]));
    return `${name} suits ${who}${cheap ? `, and ${cheap}` : ''}.${ahead.length ? ` ${on}.` : ''}${past}`;
  }
  if (ahead.length)
    return `${name} did less well for its year, but it is newer. ${on}, so it suits ${list(ahead.map((id) => SUITS[id]))}.`;
  if (cheap) return `${name} leads in nothing today, but ${cheap}.${past}`;
  if (past) return `${name} is one for collectors.${past}`;
  const close = [...scoreIds].sort((a, b) => lead(b) - lead(a))[0]!;
  return lead(close) >= -LEVEL
    ? `${name} leads in nothing, though ${forIts[close].its} keeps up.`
    : `${name} is hard to recommend here: it does best with ${forIts[close].its}, and is still ${-lead(close)} points behind.`;
}

/** Where a phone beats older ones outright, whatever each was worth in its day. */
function rawLeads(design: PhoneDesign, others: PhoneDesign[]): ScoreId[] {
  if (!others.some((d) => d.year < design.year)) return [];
  return scoreIds
    .map((id) => {
      const raw = RAW[id];
      const best = raw ? Math.max(...others.map((d) => raw(factsOf(d)))) : 0;
      return { id, times: raw ? raw(factsOf(design)) / Math.max(best, 1e-6) : 0 };
    })
    .filter((r) => r.times > 1.25)
    .sort((a, b) => b.times - a.times)
    .slice(0, 2)
    .map((r) => r.id);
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
