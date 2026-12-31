import { gainOf, gainOfOne } from '../../../business';
import type { ClaimKind, PhoneDesign } from '../../../design/types';

/** Tenths of a percent, as they are written. */
const tenths = (gain: number) => Math.round(gain * 1000);

/**
 * What each line on the box adds, as a share of the buyers. Whoever reads one line reads the next with less
 * attention, so the boldest one counts first and in full, and the others add what is left. Written with one digit,
 * the lines add up to the total.
 */
export function gainsOf(design: PhoneDesign): Map<ClaimKind, number> {
  const claims = (design.box.claims ?? []).toSorted(
    (a, b) => gainOfOne(b, design.aim, design.year) - gainOfOne(a, design.aim, design.year),
  );
  let before = 0;
  return new Map(
    claims.map(({ kind }, i) => {
      const box = { ...design.box, claims: claims.slice(0, i + 1) };
      const all = tenths(gainOf({ ...design, box }, design.aim));
      const adds = all - before;
      before = all;
      return [kind, adds / 1000];
    }),
  );
}
export const percent = (gain: number) => `${(tenths(gain) / 10).toFixed(1)}%`;
