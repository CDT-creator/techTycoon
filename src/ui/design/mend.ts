import { figures } from '../../design/engineering';
import type { PhoneDesign } from '../../design/types';

const TRIES = 16;

/**
 * Applies the engineers' own remedies until nothing stops the phone from being
 * built. Null when that never happens. The one remedy it leaves alone is to move
 * the phone to another year or day, because those belong to the player.
 */
export function mend(start: PhoneDesign, least: 'stop' | 'warn' = 'stop'): PhoneDesign | null {
  let d = start;
  for (let i = 0; i < TRIES; i++) {
    const { problems } = figures(d);
    const serious = problems.filter((p) => p.level === 'stop' || p.level === least);
    const next = serious.find((p) => p.fix);
    if (!next) return serious.some((p) => p.level === 'stop') ? null : d;
    d = next.fix!.apply(d);
    if (d.year !== start.year || d.day !== start.day) return null;
  }
  return figures(d).problems.some((p) => p.level === 'stop') ? null : d;
}
