import { ArrowRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { sound } from '../../audio';
import type { PhoneDesign } from '../../design/types';
import { LAST_YEAR } from '../../design/years';
import { useGame } from '../../state/store';
import { Photo } from '../home/Photo';
import { YearDial } from '../home/start/YearDial';
import { eras } from '../home/years';
import '../lab/sheet/dialogs.css';
import { arrivedBetween, swapsOf } from '../lab/sheet/swaps';
import { Button, Dialog, Icon, money, TextField, Toggle } from '../kit';
import { backdate, TOO_NEW } from './backdate';
import { figuresOf } from './figures';
import type { EditPhone } from './panel';

interface AboutDialogProps {
  design: PhoneDesign;
  edit: EditPhone;
  onClose(): void;
}

/** Name, tagline and year. Nothing changes until it is saved, but the picture shows what would. */
export function AboutDialog({ design, edit, onClose }: AboutDialogProps) {
  const [name, setName] = useState(design.name);
  const [tagline, setTagline] = useState(design.tagline);
  const [year, setYear] = useState(design.year);
  const [swap, setSwap] = useState(true);
  const called = name.trim();
  const marks = useMemo(() => new Set([design.year]), [design.year]);
  // The dial can pass many years a second. The sums and the picture wait for it to slow down.
  const settled = useSettled(year, 140);
  const late = useMemo(() => tooNew(design, settled), [design, settled]);
  const moved = useMemo(
    () => (late && swap ? backdate(design, settled) : { ...design, year: settled }),
    [design, settled, late, swap],
  );

  const save = () => {
    if (!called) return;
    sound('success');
    const renamed = called !== design.name;
    const note =
      year !== design.year
        ? `Set ${called} in ${year}`
        : renamed
          ? `Renamed ${design.name} to ${called}`
          : `Wrote a tagline for ${called}`;
    if (renamed || year !== design.year || tagline !== design.tagline)
      edit(
        (d) => ({
          ...(swap && tooNew(d, year) ? backdate(d, year) : { ...d, year }),
          name: called,
          tagline: tagline.trim(),
        }),
        'about',
        note,
      );
    onClose();
  };
  return (
    <Dialog
      open
      title="Name and year"
      onClose={onClose}
      actions={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button kind="primary" disabled={!called} onClick={save}>
            {year === design.year ? 'Save' : `Move it to ${year}`}
          </Button>
        </>
      }
    >
      {/* Not a form: the frame the game may run in does not let forms be sent. */}
      <div
        className="about"
        onKeyDown={(e) => {
          if (e.key === 'Enter' && e.target instanceof HTMLInputElement && called) save();
        }}
      >
        <Then design={moved} />
        <div className="about-names">
          <TextField
            label="Name"
            value={name}
            max={24}
            onChange={setName}
            error={called ? undefined : 'It needs a name.'}
          />
          <TextField
            label="Tagline"
            value={tagline}
            max={60}
            placeholder="What it is like, in one line"
            onChange={setTagline}
          />
        </div>
        <div className="about-year">
          <YearDial value={year} marks={marks} onChange={setYear} />
        </div>
        <div className="about-change" aria-live="polite">
          <Changes design={design} moved={moved} />
          {late && (
            <Toggle
              label="Swap what is too new"
              hint={swap ? 'Older parts take over, and it can still be built.' : late}
              checked={swap}
              onChange={setSwap}
            />
          )}
        </div>
      </div>
    </Dialog>
  );
}

/** Which parts of the phone had not been invented in a year, in words. */
const tooNew = (design: PhoneDesign, year: number) =>
  year < design.year
    ? figuresOf({ ...design, year }).problems.find((p) => p.title === TOO_NEW)?.detail
    : undefined;

/** The phone as that year would have made it. */
function Then({ design }: { design: PhoneDesign }) {
  const company = useGame((s) => s.company);
  // Its own name in the album, because it is not the phone on the bench.
  const shown = useMemo(
    () => ({ ...design, id: `${design.id}@${design.year}${design.inside.chip}` }),
    [design],
  );
  return (
    <div className="about-photo">
      <Photo design={shown} company={company} view="whole" width={300} height={420} />
      <b className="figure">{design.year}</b>
    </div>
  );
}

/** What phones were like then, and what the move does to this one. */
function Changes({ design, moved }: { design: PhoneDesign; moved: PhoneDesign }) {
  const swaps = useMemo(() => swapsOf(design, moved), [design, moved]);
  const { title, text } = eras[moved.year] ?? eras[LAST_YEAR]!;
  const era = (
    <p>
      <strong>{title}.</strong> {text}
    </p>
  );
  if (moved.year === design.year) return era;
  const by = figuresOf(moved).cost.total - figuresOf(design).cost.total;
  const cost = `It would cost ${money(Math.abs(by))} ${by > 0 ? 'more' : 'less'} to make`;
  if (!swaps.length)
    return (
      <>
        {era}
        <p>
          {moved.year > design.year
            ? `Nothing has to change, and ${arrivedBetween(design.year, moved.year)} new parts and options open up. ${cost}, because its parts are older.`
            : `Everything in it was already on sale. ${cost}, because its parts were newer.`}
        </p>
      </>
    );
  return (
    <>
      <p>
        <strong>{title}.</strong> {swaps.length === 1 ? 'One part is' : `${swaps.length} parts are`}{' '}
        swapped for what there was. {cost}.
      </p>
      <ul className="about-swaps">
        {swaps.map((s) => (
          <li key={s.label}>
            {/* "8 GB" could be anything, "Flexible OLED" could not. */}
            {/^\d/.test(s.from) && <small>{s.label}</small>}
            <s>{s.from}</s>
            <Icon of={ArrowRight} size={13} />
            <span>{s.to}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** The value once it has stopped changing for a moment. */
function useSettled<T>(value: T, wait: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), wait);
    return () => clearTimeout(timer);
  }, [value, wait]);
  return settled;
}
