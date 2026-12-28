import { flatAt } from '../../design/engineering';
import { grams, inline, listed, mm, NBSP } from '../../design/engineering/words';
import { monthName } from '../calendar';
import { colourName } from '../verdict/colours';
import { SCORE_WORD } from '../verdict/places';
import { called } from '../words';
import { count, lower, ordinal, roughly, type Slots, upper } from './grammar';
import type { Story } from './story';

/** A sentence after a colon. Wi-Fi keeps its capital. */
const inside = (text: string) => (/^\w+-[A-Z]/.test(text) ? text : lower(text));

const usd = (n: number) => `$${Math.abs(Math.round(n)).toLocaleString('en-GB')}`;
const many = (n: number, one: string) => `${count(n)} ${one}${n === 1 ? '' : 's'}`;

/** How long ago something was, as people say it. */
const ago = (days: number) =>
  days < 6
    ? 'only days ago'
    : days < 11
      ? 'last week'
      : days < 18
        ? 'two weeks ago'
        : days < 28
          ? 'three weeks ago'
          : 'last month';

/** What stands beside it in the shops, on one side. */
function rivalSlots(s: Story, side: 'below' | 'above'): Record<string, string> {
  const rival = s[side];
  if (!rival) return {};
  return {
    [side]: rival.design.name,
    [`${side}Maker`]: rival.company.name,
    [`${side}Price`]: usd(rival.price),
    [`${side}Gap`]: usd(rival.price - s.product.price),
  };
}

/**
 * The words for the holes in a sentence, such as `{price}`. Each is there twice: `{Price}` begins
 * a sentence. What a phone does not have is left out, and a test sees that nobody asks for it.
 */
export function slotsOf(s: Story): Slots {
  const { facts: f, design, product, bugs } = s;
  const [low, high] = s.purse;
  const words: Record<string, string> = {
    name: design.name.trim(),
    maker: s.maker.trim(),
    who: called(s.group),
    month: monthName(s.month),
    nth: ordinal(s.nth),
    price: usd(product.price),
    fair: usd(product.fair),
    gap: usd(s.gap),
    by: `${Math.abs(s.by)}%`,
    low: usd(low),
    high: usd(high),
    ...rivalSlots(s, 'below'),
    ...rivalSlots(s, 'above'),
    weak: SCORE_WORD[s.weak.score],
    hours: `about ${roughly(f.hours)}`,
    flat: flatAt(f.days).text,
    chip: f.chip.name,
    mp: `${f.lenses[0]!.megapixels}${NBSP}MP`,
    panel: inline(f.panel.name),
    lines: String(f.resolution.across),
    back: inline(f.back.name),
    frame: inline(f.frame.name),
    colour: inline(colourName(design.back.colour)),
    thick: mm(f.body.thickness),
    weight: grams(f.weight),
    support: many(f.support, 'year'),
    held: `${Math.round(s.held * 100)}%`,
    skin: `${s.skin}${NBSP}°C`,
    count: count(bugs.length),
    faults: many(bugs.length, 'fault'),
  };
  if (s.rival) {
    words.new = s.rival.design.name;
    words.newMaker = s.rival.maker;
    words.since = ago(s.rival.days);
  }
  if (s.tried) {
    words.claim = lower(s.tried.line);
    words.result = s.tried.says;
  }
  if (s.last) words.last = s.last.name.trim();
  if (s.fault) words.fault = s.fault;
  if (s.missing.length) words.missing = listed(s.missing, 'and');
  if (s.fresh[0]) words.fresh = s.fresh[0];
  // Bugs come as whole sentences, so nothing may follow them but the next one.
  if (bugs[0]) words.bug = inside(bugs[0].text);
  if (bugs[1]) words.bug2 = inside(bugs[1].text);
  return Object.fromEntries(
    Object.entries(words).flatMap(([hole, text]) => [
      [hole, text],
      [upper(hole), upper(text)],
    ]),
  );
}
