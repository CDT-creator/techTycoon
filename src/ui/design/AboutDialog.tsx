import { ArrowRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { sound } from '../../audio';
import type { PhoneDesign } from '../../design/types';
import { LAST_YEAR } from '../../design/years';
import { useGame } from '../../state/store';
import { NAME_ROOM } from '../../state/naming';
import { Photo } from '../home/Photo';
import { YearDial } from '../home/start/YearDial';
import { eras } from '../home/years';
import '../lab/sheet/dialogs.css';
import { arrivedBetween, swapsOf } from '../lab/sheet/swaps';
import { Button, Dialog, Icon, money, TextField, Toggle } from '../kit';
import { backdate, tooNewFor } from './backdate';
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
  const late = useMemo(() => lateIn(design, settled), [design, settled]);
  const moved = useMemo(() => moveTo(design, settled, swap), [design, settled, swap]);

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
          ...moveTo(d, year, swap),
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
            max={NAME_ROOM}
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
          {late.length > 0 && (
            <Toggle
              label="Swap what is too new"
              hint={
                swap
                  ? 'Older parts take over, and it can still be built.'
                  : 'It keeps parts that no factory has yet.'
              }
              checked={swap}
              onChange={setSwap}
            />
          )}
          <Changes {...{ design, moved, late, swap }} />
        </div>
      </div>
    </Dialog>
  );
}

/** What a move to another year leaves without a maker. A new name alone changes no parts. */
const lateIn = (design: PhoneDesign, year: number) =>
  year === design.year ? [] : tooNewFor(design, year);

/** The phone in another year, with or without older parts for what had not been invented. */
const moveTo = (design: PhoneDesign, year: number, swap: boolean): PhoneDesign =>
  swap && lateIn(design, year).length ? backdate(design, year) : { ...design, year };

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

interface ChangesProps {
  design: PhoneDesign;
  moved: PhoneDesign;
  /** The parts in it that nobody could have made then. */
  late: string[];
  /** They make way for older ones. */
  swap: boolean;
}

/** What phones were like then, and what the move does to this one. */
function Changes({ design, moved, late, swap }: ChangesProps) {
  const swaps = useMemo(() => swapsOf(design, moved), [design, moved]);
  const { title, text } = eras[moved.year] ?? eras[LAST_YEAR]!;
  const era = (
    <p>
      <strong>{title}.</strong> {text}
    </p>
  );
  if (moved.year === design.year) return era;
  // Nobody can sell those parts, so there is no price to give.
  if (late.length && !swap)
    return (
      <p>
        <strong>{title}.</strong>{' '}
        {late.length === 1
          ? `${late[0]} will not exist yet in ${moved.year}, so it cannot be built.`
          : `${late.length} parts will not exist yet in ${moved.year}, so it cannot be built. ${late[0]} is one of them.`}
      </p>
    );
  const by = figuresOf(moved).cost.total - figuresOf(design).cost.total;
  const cost = `It would cost ${money(Math.abs(by))} ${by > 0 ? 'more' : 'less'} to make`;
  if (!swaps.length)
    return (
      <>
        {era}
        <p>
          {moved.year > design.year
            ? `Nothing has to change, and ${arrivedBetween(design.year, moved.year)} new parts and options open up. ${cost}, because its parts are older.`
            : `${late.length ? 'Only its looks and its box have to change' : 'Everything in it was already on sale'}. ${cost}, because its parts were newer.`}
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
