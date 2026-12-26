import { catalog, pick } from '../../../design/catalog';
import { figures, limits, typical } from '../../../design/engineering';
import { starters } from '../../../design/presets';
import type { BoxDesign, PhoneDesign } from '../../../design/types';
import { olderBox } from '../backdate';
import { logoTrouble } from '../logoCheck';
import { mend } from '../mend';
import { inline, withArticle } from '../words';
import { type Dice, diceFrom } from './dice';
import { freshBody, freshLook } from './look';
import { freshCamera, freshInside, freshScreen } from './parts';

const TRIES = 40;
/** How much thicker than usual a phone may get before it stops being tasteful. */
const PLUMP = 2.2;

/** Ready-made phones to grow from: the last few that were out by that year. */
const basesFor = (year: number) =>
  starters.filter((s) => s.year <= year && !s.details.stylus).slice(-4);

function sketch(base: PhoneDesign, box: BoxDesign, year: number, dice: Dice): PhoneDesign {
  let d: PhoneDesign = { ...structuredClone(base), box, year };
  d = { ...d, body: freshBody(d, year, dice) };
  d = { ...d, display: freshScreen(d, year, dice) };
  d = { ...d, inside: freshInside(d, year, dice), camera: freshCamera(d, year, dice) };
  return freshLook(d, year, dice);
}

/** As thin as it goes, or as thin as phones of the year are, whichever is thicker. */
function slim(d: PhoneDesign): PhoneDesign {
  const wanted = Math.max(figures(d).thinnest, typical(d.year).thickness - 0.4);
  const { min, max } = limits.thickness;
  const thickness = Math.round(Math.min(max, Math.max(min, wanted)) * 10) / 10;
  return { ...d, body: { ...d.body, thickness } };
}

/** A phone nobody asked for that works, with good parts of its year. It keeps its name and its box. */
export function surprise(from: PhoneDesign, next: () => number = Math.random): PhoneDesign {
  const { id, name, tagline, createdAt, updatedAt, year } = from;
  const identity = { id, name, tagline, createdAt, updatedAt };
  const dice = diceFrom(next);
  const bases = basesFor(year);
  // The box is the player's own work, so it stays.
  const box = olderBox(from.box, year);
  for (let i = 0; i < TRIES; i++) {
    const drawn = mend(sketch(dice.one(bases), box, year, dice), 'warn');
    const made = drawn && mend(slim(drawn), 'warn');
    if (!made || made.body.thickness > typical(year).thickness + PLUMP) continue;
    const seen = logoTrouble(made)?.fix.apply(made) ?? made;
    if (figures(seen).overall.value >= 45) return { ...seen, ...identity };
  }
  const safe = bases[bases.length - 1]!;
  return { ...structuredClone(safe), ...identity, box, year: safe.year };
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
