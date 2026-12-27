import { marketOf } from '../../../design/buyers';
import { catalog, pick } from '../../../design/catalog';
import { figures, limits, typical } from '../../../design/engineering';
import { starters } from '../../../design/presets';
import type { BoxDesign, BuyerId, PhoneDesign } from '../../../design/types';
import { fitFor } from '../../lab/sheet/people';
import { MARKUP } from '../../lab/sheet/price';
import { olderBox } from '../backdate';
import { logoTrouble } from '../logoCheck';
import { mend } from '../mend';
import { inline, withArticle } from '../words';
import { type Dice, diceFrom } from './dice';
import { freshBody, freshLook, seenInTheDark } from './look';
import { freshCamera, freshInside, freshScreen } from './parts';
import { type Taste, tastes } from './taste';

const TRIES = 60;
/** How many good ones are laid out before the best is chosen. */
const PICK_OF = 4;
/** How much thicker than usual a phone may get before it stops being tasteful. */
const PLUMP = 2.2;

/** Ready-made phones to grow from: the last few that were out by that year. */
const basesFor = (year: number) =>
  starters.filter((s) => s.year <= year && !s.details.stylus).slice(-4);

interface Order {
  year: number;
  aim: BuyerId;
  taste: Taste;
  box: BoxDesign;
}
function sketch(base: PhoneDesign, { year, aim, taste, box }: Order, dice: Dice): PhoneDesign {
  const software = { support: taste.support };
  let d: PhoneDesign = { ...structuredClone(base), box, year, aim, software, stage: 'draft' };
  d = { ...d, body: freshBody(d, year, dice) };
  d = { ...d, display: freshScreen(d, year, dice, taste) };
  d = {
    ...d,
    inside: freshInside(d, year, dice, taste),
    camera: freshCamera(d, year, dice, taste),
  };
  return freshLook(d, year, dice, taste);
}

/** As thin as it goes, or as thin as phones of the year are, whichever is thicker. */
function slim(d: PhoneDesign): PhoneDesign {
  const wanted = Math.max(figures(d).thinnest, typical(d.year).thickness - 0.4);
  const { min, max } = limits.thickness;
  const thickness = Math.round(Math.min(max, Math.max(min, wanted)) * 10) / 10;
  return { ...d, body: { ...d.body, thickness } };
}

/** How well it would sell: what the buyers think of it, less what is too dear for them. */
function promise(d: PhoneDesign): number {
  const [, most] = marketOf(d.aim, d.year).price;
  const tooDear = Math.max(0, (figures(d).cost.total * MARKUP[0]) / most - 1);
  return fitFor(d, d.aim).value - tooDear * 4;
}

/**
 * A phone nobody asked for that works, for the buyers the old one was aimed at. A few
 * are drawn up, and the most promising is kept. The name and the box stay.
 */
export function surprise(from: PhoneDesign, next: () => number = Math.random): PhoneDesign {
  const { id, name, tagline, createdAt, updatedAt, year, aim } = from;
  const identity = { id, name, tagline, createdAt, updatedAt };
  const dice = diceFrom(next);
  const bases = basesFor(year);
  // The box is the player's own work, so it stays.
  const order: Order = { year, aim, taste: tastes[aim], box: olderBox(from.box, year) };
  const good: PhoneDesign[] = [];
  for (let i = 0; i < TRIES && good.length < PICK_OF; i++) {
    const drawn = mend(sketch(dice.one(bases), order, dice), 'warn');
    const made = drawn && mend(slim(drawn), 'warn');
    if (!made || made.body.thickness > typical(year).thickness + PLUMP) continue;
    const seen = logoTrouble(made)?.fix.apply(made) ?? made;
    if (figures(seen).overall.value >= 45 && seenInTheDark(seen)) good.push(seen);
  }
  if (good.length)
    return { ...good.reduce((a, b) => (promise(b) > promise(a) ? b : a)), ...identity };
  const safe = bases[bases.length - 1]!;
  return { ...structuredClone(safe), ...identity, box: order.box, year: safe.year, aim };
}

/** "Walnut back, brass frame, two cameras." for the message that follows. */
export function describe({ back, frame, camera }: PhoneDesign): string {
  const count = ['No cameras', 'one camera', 'two cameras', 'three cameras'][camera.lenses.length];
  const [behind, around] = [
    pick(catalog.backs, back.material),
    pick(catalog.frames, frame.material),
  ];
  const first = withArticle(inline(behind.name));
  return `${first[0]!.toUpperCase()}${first.slice(1)} back, ${withArticle(inline(around.name))} frame and ${count}.`;
}
