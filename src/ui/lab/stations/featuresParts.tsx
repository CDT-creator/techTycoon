import { useMemo } from 'react';
import { type ChoiceGroup, choices, pricedIn } from '../../../design/catalog';
import type { Option } from '../../../design/catalog/types';
import type { PhoneDesign } from '../../../design/types';
import { verdict, verdicts } from '../../design/pictures/parts';
import { measure } from '../../kit';
import { drawOf } from './featuresSums';

/** The sections every drawing of an edge needs. */
export const edgeOf = ({ body, display, details, inside, frame, back }: PhoneDesign) => ({
  body,
  display,
  details,
  inside,
  frame: frame.colour,
  back: back.colour,
});

/** Puts one of a group's choices on a phone. */
export type Fitting = (id: string) => (d: PhoneDesign) => PhoneDesign;

/**
 * The choices of one group at this year's prices, what engineering says about each, and
 * the room each one takes next to the plainest.
 */
export function useGroup(
  group: ChoiceGroup,
  design: PhoneDesign,
  fitting: Fitting,
  kept: (d: PhoneDesign) => string,
) {
  const options = pricedIn(choices[group], design.year);
  return useMemo(() => {
    const plain = fitting(options[0]!.id)(design);
    const rules = verdicts(options, (o) => verdict(design, fitting(o.id), kept));
    const room = new Map(
      options.map((o) => [o.id, drawOf(plain, fitting(o.id)(design)).space] as const),
    );
    return {
      options,
      /** For the lists where the usual answer is one of the latest. */
      newest: options.toReversed(),
      blocked: (o: Option) => rules.get(o.id)!.blocked,
      trouble: (o: Option) => rules.get(o.id)!.tag,
      /** "Takes 0.35 cm³", or that it takes nothing. */
      room(o: Option): string {
        const space = room.get(o.id)!;
        return space < 0.005 ? 'Takes no room' : `Takes ${measure(space, 0.01, 'cm³')}`;
      },
    };
    // `fitting` and `kept` only say which field the group is about.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [design, options]);
}
