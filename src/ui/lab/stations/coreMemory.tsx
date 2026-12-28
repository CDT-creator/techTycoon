import { useMemo } from 'react';
import { sound } from '../../../audio';
import { catalog, pick, priceIn } from '../../../design/catalog';
import type { Amount } from '../../../design/catalog/types';
import { isOut, type Shelves } from '../../../design/days';
import { gigabytes } from '../../../design/engineering';
import { bandOf, type DialId, withValue } from '../../../design/market';
import { leastFor, versionOf } from '../../../design/selwick';
import { figuresOf } from '../../design/figures';
import { patch } from '../../design/panel';
import { EdgePicture, MemoryPicture } from '../../design/pictures/parts';
import { measure, money } from '../../kit';
import { Dial } from '../Dial';
import { Meter } from '../Meter';
import type { StationProps } from '../station';
import { PartTag } from './coreTag';
import { standingOf, whatFits } from './coreSums';
import { edgeOf } from './featuresParts';
import { drawOf } from './featuresSums';
import { Feature } from './featuresSwitch';

const sizesOf = (list: Amount[], shelves: Shelves) =>
  list.filter((a) => isOut(a, shelves)).toSorted((a, b) => a.value - b.value);
const stopsOf = (list: Amount[], shelves: Shelves) =>
  sizesOf(list, shelves).map(({ value }) => ({ value, label: gigabytes(value) }));

export function MemoryPage(props: StationProps) {
  const { design, expert } = props;
  const { inside, name } = design;
  const chip = pick(catalog.chips, inside.chip);
  const fits = whatFits(design);
  const least = leastFor(design);
  const needs = (gb: number) => ({
    value: gb,
    why: `Selwick ${versionOf(design)} does not run on less than ${gigabytes(gb)}.`,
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
      <Card {...props} />
      {expert && <Prices design={design} />}
      <p className="core-note">
        {design.details.cardSlot
          ? `A card adds room for songs, and never for apps. Memory stays as it is once ${name} is sold.`
          : `Neither can be changed once ${name} is sold, so people buy for the phone they will have in three years.`}
      </p>
    </>
  );
}

const slotted = (cardSlot: boolean) => patch('details', { cardSlot });

/** Room that the owner buys, when the phone is full. */
function Card({ design, edit, look }: StationProps) {
  const { cardSlot } = design.details;
  const draw = useMemo(() => drawOf(slotted(false)(design), slotted(true)(design)), [design]);
  return (
    <Feature
      id="cardSlot"
      name="Memory card slot"
      blurb="Songs and photos on a card, and the card in the next phone. One more opening in the side."
      who="Mina keeps every record she owns on one."
      on={cardSlot}
      draw={draw}
      picture={<EdgePicture {...edgeOf(design)} side="right" at="card" span={26} tall cardSlot />}
      onFlip={() => {
        sound('pick');
        edit(
          slotted(!cardSlot),
          'details.cardSlot',
          cardSlot
            ? `Took the card slot out of ${design.name}`
            : `Gave ${design.name} a slot for memory cards`,
        );
        look('memory');
      }}
    />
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
        stops={stopsOf(list, design)}
        most={most}
        least={least}
        format={gigabytes}
      />
      <div className="core-stack">
        <MemoryPicture kind={dial} gb={value} />
        <p>
          {children} {standingOf(value, bandOf(dial, design), design.year)}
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
        const sizes = sizesOf(list, design);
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
                ? `${gigabytes(next.value)} costs ${money(costWith(next.value) - costWith(value))} more.`
                : 'The most there is.'
            }
          />
        );
      })}
    </>
  );
}
