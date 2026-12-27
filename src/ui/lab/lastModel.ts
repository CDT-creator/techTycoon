import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';

/** The company's own phone that came before this one: signed, and not from a later year. */
export function lastModelOf(design: PhoneDesign, designs: PhoneDesign[]): PhoneDesign | null {
  return designs
    .filter((d) => d.id !== design.id && d.stage === 'locked' && d.year <= design.year)
    .reduce<PhoneDesign | null>(
      (last, d) =>
        !last || d.year > last.year || (d.year === last.year && d.createdAt > last.createdAt)
          ? d
          : last,
      null,
    );
}

export const useLastModel = (design: PhoneDesign) => useGame((s) => lastModelOf(design, s.designs));
