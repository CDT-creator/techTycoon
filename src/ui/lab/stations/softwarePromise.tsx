import { autumnOf, mostSupport, versionOf } from '../../../design/selwick';
import type { PhoneDesign } from '../../../design/types';
import { factsOf, figuresOf } from '../../design/figures';
import { cx, money, onColour } from '../../kit';
import { Dial } from '../Dial';
import { Meter } from '../Meter';
import type { StationProps } from '../station';
import { Buyers } from './featuresBuyers';
import { hasPast, Selwick, SelwickNow } from './softwareSystem';
import { APPS_REACH_BACK, DAYS, stillInUse, upkeepOf, usualPromise } from './softwareVersions';

const upTo = (most: number) => Array.from({ length: most }, (_, i) => i + 1);
const inYears = (n: number) => `${n} year${n > 1 ? 's' : ''}`;
const promising = (support: number) => (d: PhoneDesign) => ({ ...d, software: { support } });
/** Enough phones to see what a promise costs, and the size of a good first run. */
const SOLD = 10_000;

export function PromisePage({ design, edit, expert }: StationProps) {
  const { support } = design.software;
  const { year, name } = design;
  const each = figuresOf(design).cost.total - figuresOf(promising(1)(design)).cost.total;
  const upkeep = upkeepOf(support, SOLD);
  // A phone brought back to an earlier year keeps its promise until the player changes it.
  const most = Math.max(mostSupport(year), support);
  const alone = !hasPast(design);
  return (
    <>
      {alone && <Selwick design={design} />}
      <Dial
        label="Support"
        dial="support"
        design={design}
        edit={edit}
        note={`Changed how long ${name} is supported`}
        value={support}
        stops={upTo(most).map((value) => ({ value, label: inYears(value) }))}
        format={inYears}
      />
      <Label design={design} />
      <Buyers against="one year" before={promising(1)(design)} after={design} />
      <h3>What you sign up for</h3>
      <Autumns support={support} most={most} design={design} />
      <Meter
        label={`Upkeep for every ${SOLD.toLocaleString('en-GB')} sold`}
        value={upkeep}
        max={upkeepOf(most, SOLD)}
        text={money(Math.round(upkeep / 100) * 100)}
        note={`Paid after the launch, month by month. ${each > 0.005 ? `The promise also adds ${money(each)} to each phone.` : 'It adds nothing to the price of a phone.'}`}
      />
      {expert && (
        <Meter
          label="Owners left when it ends"
          value={stillInUse(support)}
          max={1}
          text={`${Math.round(stillInUse(support) * 100)}%`}
          note={`About 3 in 100 move on every month. People are used to ${usualPromise(factsOf(design).usual.support)} in ${year}.`}
        />
      )}
      {alone && <SelwickNow design={design} />}
    </>
  );
}

/** The line as it will be printed on the box, in the box's own colours. */
function Label({ design }: { design: PhoneDesign }) {
  const { box, software, year, name } = design;
  return (
    <figure
      className="promise-label"
      style={{ background: box.colour, color: onColour(box.colour) }}
    >
      <small>On the side of the box</small>
      <p>
        <b>{name}</b> gets every new version of Selwick, and repairs, until{' '}
        <b className="figure">{year + software.support}</b>
      </p>
    </figure>
  );
}

/** The autumns ahead: a version to fit in each one, until the promise runs out and apps move on. */
function Autumns({
  support,
  most,
  design,
}: {
  support: number;
  most: number;
  design: PhoneDesign;
}) {
  const [first, autumn] = [versionOf(design), autumnOf(design)];
  const last = support + APPS_REACH_BACK;
  return (
    <>
      <ol className="autumns">
        {upTo(most + APPS_REACH_BACK).map((n) => (
          <li key={n} className={cx(n <= support && 'autumn-kept', n > last && 'autumn-gone')}>
            <b className="figure">{first + n}</b>
            <span className="figure">{autumn + n}</span>
          </li>
        ))}
      </ol>
      <p className="software-note">
        {support} new version{support > 1 ? 's' : ''} to fit, one each September: {DAYS.least} to{' '}
        {DAYS.most} days of one engineer every time. Apps run for two versions more, then leave one
        by one.
      </p>
    </>
  );
}
