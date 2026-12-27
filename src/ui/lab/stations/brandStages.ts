import { catalog } from '../../../design/catalog';
import type { NamedColour } from '../../../design/catalog/types';
import type { Hex } from '../../../design/types';
import { distance } from '../../design/paint';
import { hexToHsv } from '../../kit/colour';
import { deepen } from '../../usePhone';

/**
 * Behind a phone every colour becomes a dark wall with one lamp on it. Two walls closer
 * than this look like one, and a phone closer than `CLEAR` to its wall is lost in the dark.
 */
const ALIKE = 12;
const CLEAR = 60;

/** A colour no brighter than this looks the same on the wall as in the tin. */
const DEEP = 0.5;

/** Colours that get on: one of them quiet, both from the same family, or opposites. */
function agree(a: Hex, b: Hex): boolean {
  const [p, q] = [hexToHsv(a), hexToHsv(b)];
  if ([p, q].some(({ s, v }) => s < 0.22 || v < 0.22)) return true;
  const turn = Math.abs(p.h - q.h);
  const apart = Math.min(turn, 360 - turn);
  return apart < 32 || apart > 140;
}

/**
 * The stages a phone can stand on, those that suit its back first: a wall it stands out
 * from, then colours that get on, then deep ones. The first of any two alike stays.
 * Colours in `always` are kept whatever they are, such as the one in use.
 */
export function stagesFor(back: Hex, always: readonly Hex[]): NamedColour[] {
  const suits = ({ hex }: NamedColour) =>
    (distance(deepen(hex).wall, back) > CLEAR ? 4 : 0) +
    (agree(hex, back) ? 2 : 0) +
    (hexToHsv(hex).v < DEEP ? 1 : 0);
  const kept: NamedColour[] = [];
  for (const stage of [...catalog.backdrops].sort((a, b) => suits(b) - suits(a))) {
    const { wall } = deepen(stage.hex);
    if (kept.every((k) => distance(deepen(k.hex).wall, wall) >= ALIKE)) kept.push(stage);
  }
  const extra = [...new Set(always)].filter((hex) => !kept.some((k) => k.hex === hex));
  return [...extra.map((hex) => ({ hex, name: stageName(hex) })), ...kept];
}

const NAMES = new Map([...catalog.colours, ...catalog.backdrops].map((c) => [c.hex, c.name]));
export const stageName = (hex: Hex) => NAMES.get(hex) ?? 'Your own';
