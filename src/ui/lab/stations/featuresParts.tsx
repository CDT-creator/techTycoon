import { useDeferredValue, useMemo } from 'react';
import { type ChoiceGroup, choices, pricedIn } from '../../../design/catalog';
import type { Option } from '../../../design/catalog/types';
import type { PhoneDesign } from '../../../design/types';
import { type Verdict, verdict } from '../../design/pictures/parts';
import { NotYet } from '../../kit';
import { billOf, changeOf, drawOf } from './featuresSums';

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
 * The choices of one group at this year's prices. What engineering says about each, and what
 * each one takes, follows a moment later: all of them have to be worked out. `settled` is the
 * phone that is about, and nothing at all while the page opens; the small pictures wait for it.
 */
export function useGroup(
  group: ChoiceGroup,
  design: PhoneDesign,
  fitting: Fitting,
  kept: (d: PhoneDesign) => string,
) {
  const { year } = design;
  const options = pricedIn(choices[group], year);
  const settled = useDeferredValue<PhoneDesign | null>(design, null);
  const worked = useMemo(() => {
    if (!settled) return null;
    const plain = fitting(options.find((o) => o.id === 'none')?.id ?? options[0]!.id)(settled);
    return new Map<string, { rule: Verdict; bill: string[] }>(
      options.map((o) => {
        const phone = fitting(o.id)(settled);
        // The one in use says what it takes, the others what they would change.
        const bill =
          o.id === kept(settled) ? billOf(drawOf(plain, phone)) : changeOf(drawOf(settled, phone));
        return [o.id, { rule: verdict(settled, () => phone, kept), bill }];
      }),
    );
    // `fitting` and `kept` only say which field the group is about.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settled, options]);
  const out = options.filter((o) => o.year <= year || o.id === kept(design));
  return {
    options,
    settled,
    /** The one answer of a year that has no other. */
    only: out.length === 1 ? out[0] : undefined,
    blocked: (o: Option) => worked?.get(o.id)?.rule.blocked,
    trouble: (o: Option) => worked?.get(o.id)?.rule.tag,
    /** "Takes 0.35 cm³", "+5 days", "a little risk". */
    bill: (o: Option) => worked?.get(o.id)?.bill ?? [],
  };
}

/** Where a year offers one answer there is nothing to choose: a sentence, and what is still to come. */
export function Only({
  option,
  group,
  year,
}: {
  option: Option;
  group: ChoiceGroup;
  year: number;
}) {
  return (
    <>
      <div className="lab-family-says">
        <b>{option.name}</b>
        <p>
          {option.blurb} Nobody expects more in {year}.
        </p>
      </div>
      <NotYet items={choices[group].filter((o) => o.year > year)} />
    </>
  );
}
