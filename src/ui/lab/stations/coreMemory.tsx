import { useMemo } from 'react';
import { catalog, pick, priceIn } from '../../../design/catalog';
import type { Amount } from '../../../design/catalog/types';
import { gigabytes } from '../../../design/engineering';
import { bandOf, type DialId, withValue } from '../../../design/market';
import { leastFor, versionOf } from '../../../design/selwick';
import { figuresOf } from '../../design/figures';
import { MemoryPicture } from '../../design/pictures/parts';
import { measure, money, NotYet } from '../../kit';
import { Dial } from '../Dial';
import { Meter } from '../Meter';
import type { StationProps } from '../station';
import { PartTag } from './coreTag';
import { standingOf, whatFits } from './coreSums';

const stopsOf = (list: Amount[], year: number) =>
  list
    .filter((a) => a.year <= year)
    .toSorted((a, b) => a.value - b.value)
    .map(({ value }) => ({ value, label: gigabytes(value) }));
const laterOf = (list: Amount[], year: number, what: string) =>
  list
    .filter((a) => a.year > year)
    .map((a) => ({
      id: `${what}${a.value}`,
      name: `${gigabytes(a.value)} of ${what}`,
      year: a.year,
      blurb: a.blurb,
    }));

export function MemoryPage(props: StationProps) {
  const { design, expert } = props;
  const { year, inside, name } = design;
  const chip = pick(catalog.chips, inside.chip);
  const later = useMemo(
    () => [...laterOf(catalog.ram, year, 'memory'), ...laterOf(catalog.storage, year, 'storage')],
    [year],
  );
  const fits = whatFits(design);
  const least = leastFor(year);
  const needs = (gb: number) => ({
    value: gb,
    why: `Selwick ${versionOf(year)} does not run on less than ${gigabytes(gb)}.`,
  });
  const limit = `The ${chip.name} can use ${gigabytes(chip.maxRam)} and no more. Another chip may take more.`;
  return (
    <>
      <PartTag>
        {gigabytes(inside.ram)} and {gigabytes(inside.storage)}
      </PartTag>
      <Amounts
        {...props}
        dial="ram"
        label="Memory"
        list={catalog.ram}
        most={{ value: chip.maxRam, why: limit }}
        least={needs(least.ram)}
      >
        {catalog.ram.find((a) => a.value === inside.ram)?.blurb}
        {inside.ram === chip.maxRam && ` The ${chip.name} cannot use more.`}
        {inside.ram < chip.maxRam && ` The ${chip.name} takes up to ${gigabytes(chip.maxRam)}.`}
      </Amounts>
      <Amounts
        {...props}
        dial="storage"
        label="Storage"
        list={catalog.storage}
        least={needs(least.storage)}
      >
        Room for <b className="figure">{measure(fits.photos)}</b> photos from its camera, or{' '}
        <b className="figure">{measure(fits.songs)}</b> songs, or{' '}
        <b className="figure">{measure(fits.films)}</b> film{fits.films === 1 ? '' : 's'}.
      </Amounts>
      {expert && <Prices design={design} />}
      <NotYet items={later} />
      <p className="core-note">
        Neither can be changed once {name} is sold, so people buy for the phone they will have in
        three years.
      </p>
    </>
  );
}

interface AmountsProps extends StationProps {
  dial: Extract<DialId, 'ram' | 'storage'>;
  label: string;
  list: Amount[];
  most?: { value: number; why: string };
  least: { value: number; why: string };
  children: React.ReactNode;
}

/** One dial, the slices of silicon it stacks up, and what that much is good for. */
function Amounts({ design, edit, dial, label, list, most, least, children }: AmountsProps) {
  const value = design.inside[dial];
  return (
    <section className="core-amount">
      <Dial
        label={label}
        dial={dial}
        design={design}
        edit={edit}
        note={`Changed the ${label.toLowerCase()} of ${design.name}`}
        value={value}
        stops={stopsOf(list, design.year)}
        most={most}
        least={least}
        format={gigabytes}
      />
      <div className="core-stack">
        <MemoryPicture kind={dial} gb={value} />
        <p>
          {children} {standingOf(value, bandOf(dial, design.year), design.year)}
        </p>
      </div>
    </section>
  );
}

/** What each step costs this year. */
function Prices({ design }: Pick<StationProps, 'design'>) {
  const { inside, year } = design;
  const rows = [
    ['Memory', 'ram', catalog.ram, inside.ram],
    ['Storage', 'storage', catalog.storage, inside.storage],
  ] as const;
  return (
    <>
      {rows.map(([label, dial, list, value]) => {
        const sizes = list.filter((a) => a.year <= year).toSorted((a, b) => a.value - b.value);
        const at = sizes.findIndex((a) => a.value === value);
        const [here, next] = [sizes[at], sizes[at + 1]];
        if (!here) return null;
        const cost = priceIn(here, year);
        // Asked of the whole phone: with enough memory the system costs more as well.
        const costWith = (gb: number) => figuresOf(withValue(dial, gb)(design)).cost.total;
        return (
          <Meter
            key={label}
            label={`${label}, price in ${year}`}
            value={cost}
            max={priceIn(sizes.at(-1)!, year)}
            text={money(cost)}
            note={
              next
                ? `${gigabytes(next.value)} costs ${money(costWith(next.value) - costWith(value))} more. Next year this size is ${money(priceIn(here, year + 1))}.`
                : `The most there is in ${year}. Next year it is ${money(priceIn(here, year + 1))}.`
            }
          />
        );
      })}
    </>
  );
}
