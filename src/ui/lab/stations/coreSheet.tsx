import { catalog, pick, priceIn } from '../../../design/catalog';
import type { Chip } from '../../../design/catalog/types';
import { isOut } from '../../../design/days';
import { drinkersOf, gigabytes } from '../../../design/engineering';
import type { PhoneDesign } from '../../../design/types';
import { MakerMark } from '../../design/pictures/parts';
import { factsOf, figuresOf } from '../../design/figures';
import { cx, measure, money, signed } from '../../kit';
import { Meter } from '../Meter';
import { degrees, MAKERS, memoryLost } from './coreSums';

const percent = (n: number) => `${Math.round(n * 100)}%`;

interface SheetProps {
  /** The phone with the chip the sheet is about. */
  design: PhoneDesign;
  /** The phone as it is. The same design, unless a finger rests on another chip. */
  inUse: PhoneDesign;
  expert: boolean;
}

/** The data sheet of a chip, led by what no maker prints: what it does in this phone. */
export function ChipSheet({ design, inUse, expert }: SheetProps) {
  const chip = pick(catalog.chips, design.inside.chip);
  const now = pick(catalog.chips, inUse.inside.chip);
  const { year, name } = design;
  // Not one price against the other: a chip can also make the memory smaller.
  const by = figuresOf(design).cost.total - figuresOf(inUse).cost.total;
  const lost = memoryLost(inUse.inside, chip);
  return (
    <section className="core-sheet" aria-label={chip.name} aria-live="polite">
      <header>
        <h3>{chip.name}</h3>
        <b className="figure">{chip === now ? money(priceIn(chip, year)) : signed(by, money)}</b>
        <p>
          <MakerMark maker={chip.maker} size={13} /> {chip.maker}. {MAKERS[chip.maker]}
        </p>
      </header>
      <div className="core-two">
        <div>
          <h4>In {name}</h4>
          <Outcome design={design} inUse={inUse} />
        </div>
        <div>
          <h4>Next to the best on sale</h4>
          <Bars chip={chip} now={now} design={design} />
        </div>
      </div>
      {lost && <p className="core-lost">{lost}</p>}
      <dl className="core-specs">
        {(
          [
            [`${chip.node} nm`, 'process'],
            [`${chip.cores}`, chip.cores > 1 ? 'cores' : 'core'],
            [`${chip.clock.toFixed(1)} GHz`, 'clock'],
            [`${chip.power.toFixed(1)} W`, 'flat out'],
            [gigabytes(chip.maxRam), 'memory'],
          ] as const
        ).map(([figure, label]) => (
          <div key={label}>
            <dd className="figure">{figure}</dd>
            <dt>{label}</dt>
          </div>
        ))}
      </dl>
      <p className="core-blurb">{chip.blurb}</p>
      {expert && <Fine chip={chip} design={design} />}
    </section>
  );
}

/** Speed held, warmth and hours, coloured by whether they beat the chip in use. */
function Outcome({ design, inUse }: Omit<SheetProps, 'expert'>) {
  const [here, now] = [factsOf(design), factsOf(inUse)];
  const tone = (by: number, bad: boolean) =>
    bad ? 'bad' : Math.abs(by) < 0.005 ? undefined : by > 0 ? 'good' : 'worse';
  const rows = [
    {
      figure: percent(here.heat.held),
      label: 'speed held',
      tone: tone(here.heat.held - now.heat.held, here.heat.held < 0.7),
    },
    {
      figure: degrees(here.heat.skin),
      label: 'at the back',
      tone: tone(now.heat.skin - here.heat.skin, here.heat.skin > 45),
    },
    {
      figure: measure(here.hours, 0.1, 'h'),
      label: 'of mixed use',
      tone: tone(here.hours - now.hours, here.hours < here.usual.hours * 0.6),
    },
  ];
  return (
    <ul className="core-outcome">
      {rows.map((r) => (
        <li key={r.label} data-tone={r.tone}>
          <b className="figure">{r.figure}</b> {r.label}
        </li>
      ))}
    </ul>
  );
}

/** Three speeds as shares of the best on sale. A tick marks the chip in use. */
function Bars({ chip, now, design }: { chip: Chip; now: Chip; design: PhoneDesign }) {
  const onSale = catalog.chips.filter((c) => isOut(c, design) || c === chip);
  const best = (key: 'single' | 'multi' | 'graphics') => Math.max(...onSale.map((c) => c[key]));
  const rows = [
    ['One core', 'single'],
    ['All cores', 'multi'],
    ['Graphics', 'graphics'],
  ] as const;
  return (
    <ul className="core-bars">
      {rows.map(([label, key]) => (
        <li key={key}>
          <span>{label}</span>
          <i className={cx(chip !== now && 'core-ticked')}>
            <i style={{ width: percent(chip[key] / best(key)) }} />
            {chip !== now && <b style={{ left: percent(Math.min(1, now[key] / best(key))) }} />}
          </i>
          <span className="figure">{percent(chip[key] / best(key))}</span>
        </li>
      ))}
    </ul>
  );
}

/** For players who read the small print. */
function Fine({ chip, design }: { chip: Chip; design: PhoneDesign }) {
  const facts = factsOf(design);
  const { load, carry, usual } = facts;
  // The same share as on the power bench, where the rest of the phone is on the bill as well.
  const drinks = drinkersOf(facts).find((d) => d.id === 'chip')!;
  const { year } = design;
  const most = Math.max(load, carry);
  return (
    <div className="core-fine">
      <Meter
        label="Watts in a long game"
        value={load}
        max={most}
        text={`${load.toFixed(1)} of ${carry.toFixed(1)} W`}
        note={
          load > carry
            ? 'More than this phone can shed, so the chip slows down.'
            : 'This phone sheds more than that, so the chip never slows down.'
        }
      />
      <Meter
        label="Share of the battery in daily use"
        value={drinks.share}
        max={1}
        text={percent(drinks.share)}
        note={`${measure(drinks.watts, 0.01, 'W')}. The usual chip of ${year} takes ${measure(usual.chipDrain, 0.01, 'W')}.`}
      />
      <Meter
        label="Speed for each watt"
        value={chip.multi / chip.power}
        max={7}
        text={(chip.multi / chip.power).toFixed(1)}
      />
      <Meter
        label="Price against its first year"
        value={priceIn(chip, year)}
        max={priceIn(chip, chip.year)}
        text={percent(priceIn(chip, year) / priceIn(chip, chip.year))}
        note={
          chip.year === year
            ? 'It is new, and nobody gives a discount on that.'
            : `It cost ${money(priceIn(chip, chip.year))} in ${chip.year}. Chips get cheaper every year they are on sale.`
        }
      />
    </div>
  );
}
