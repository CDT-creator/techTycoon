import { useMemo, useState } from 'react';
import { sound } from '../../audio';
import { typical } from '../../design/engineering';
import type { PhoneDesign } from '../../design/types';
import { Button, Dialog, measure, Slider, TextField, Toggle } from '../kit';
import { backdate, TOO_NEW } from './backdate';
import { figuresOf } from './figures';
import type { EditPhone } from './panel';

interface AboutDialogProps {
  design: PhoneDesign;
  edit: EditPhone;
  onClose(): void;
}

const YEARS = { min: 2007, max: 2026 };
const plain = (n: number) => String(n);

/** Name, tagline and technology year. Nothing changes until it is saved. */
export function AboutDialog({ design, edit, onClose }: AboutDialogProps) {
  const [name, setName] = useState(design.name);
  const [tagline, setTagline] = useState(design.tagline);
  const [year, setYear] = useState(design.year);
  const [swap, setSwap] = useState(true);
  const called = name.trim();
  const late = useMemo(() => tooNew(design, year), [design, year]);

  const save = () => {
    if (!called) return;
    sound('success');
    const renamed = called !== design.name;
    const moved = year !== design.year;
    const note = moved
      ? `Set ${called} in ${year}`
      : renamed
        ? `Renamed ${design.name} to ${called}`
        : `Wrote a tagline for ${called}`;
    if (renamed || moved || tagline !== design.tagline)
      edit(
        (d) => ({
          ...(late && swap ? backdate(d, year) : { ...d, year }),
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
            Save
          </Button>
        </>
      }
    >
      {/* Not a form: the frame the game may run in does not let forms be sent. */}
      <div
        className="design-stack"
        onKeyDown={(e) => {
          if (e.key === 'Enter' && e.target instanceof HTMLInputElement && called) save();
        }}
      >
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
        <div>
          <Slider
            label="Technology year"
            value={year}
            {...YEARS}
            format={plain}
            onChange={setYear}
          />
          <YearNote year={year} />
          {late && (
            <Toggle
              label="Swap what is too new"
              hint={swap ? 'Older parts take over, and nothing is left out of place.' : late}
              checked={swap}
              onChange={setSwap}
            />
          )}
        </div>
      </div>
    </Dialog>
  );
}

const memory = (gb: number) =>
  gb < 1 ? measure(Math.round(gb * 1024), 1, 'MB') : measure(Math.round(gb), 1, 'GB');

/** Which parts of the phone had not been invented in a year, in words. */
const tooNew = (design: PhoneDesign, year: number) =>
  year < design.year
    ? figuresOf({ ...design, year }).problems.find((p) => p.title === TOO_NEW)?.detail
    : undefined;

/** What was normal then. */
function YearNote({ year }: { year: number }) {
  const usual = typical(year);
  return (
    <p className="design-year" aria-live="polite">
      Parts that arrive after {year} are locked. The usual phone then has a{' '}
      {measure(usual.diagonal, 0.1, 'inch')} screen and {memory(usual.ram)} of memory.
    </p>
  );
}
