import { type CSSProperties, type KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import { sound } from '../../audio';
import { type Band, bandOf, type DialId, priceOf, withValue } from '../../design/market';
import type { BuyerId, PhoneDesign } from '../../design/types';
import { factsOf, figuresOf } from '../design/figures';
import type { EditPhone } from '../design/panel';
import { useUnits } from '../design/units';
import { measure, money, signed } from '../kit';
import { snapTo } from '../kit/format';
import { useSlide } from '../kit/useSlide';

export interface DialStop {
  value: number;
  label: string;
}
interface DialProps {
  label: string;
  dial: DialId;
  design: PhoneDesign;
  edit: EditPhone;
  /** Said in the recap: "Changed the battery of Model One". */
  note: string;
  value: number;
  /** For amounts with a step. */
  min?: number;
  max?: number;
  step?: number;
  /** For amounts that only come in certain sizes, smallest first. The dial clicks from one to the next. */
  stops?: readonly DialStop[];
  format(value: number): string;
  /** Beyond this it cannot be built, and why in a few words. */
  most?: { value: number; why: string };
  least?: { value: number; why: string };
  /** Say the words when less is better, as with borders. */
  less?: boolean;
}

/** The class of phone each group of buyers usually takes. */
const CLASS_OF: Record<BuyerId, 'entry' | 'middle' | 'top'> = {
  students: 'entry',
  everyday: 'middle',
  business: 'middle',
  creators: 'top',
  power: 'top',
};
const CLASSES = ['entry', 'middle', 'top'] as const;

/**
 * An amount with a unit, on a ruler that also shows the market: where this year's
 * entry, middle and top phones stand, and which rival is furthest ahead.
 */
export function Dial(p: DialProps) {
  const { design, dial, stops } = p;
  const id = useId();
  const track = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [typing, setTyping] = useState(false);
  const band = bandOf(dial, design.year);

  // Stops stand at equal distances, so the dial works in places along the row.
  const place = (v: number) => {
    if (!stops) return v;
    const next = stops.findIndex((s) => s.value >= v - 1e-9);
    if (next <= 0) return next < 0 ? stops.length - 1 : 0;
    const [a, b] = [stops[next - 1]!.value, stops[next]!.value];
    return next - 1 + (v - a) / (b - a);
  };
  const valueAt = (at: number) => (stops ? stops[Math.round(at)]!.value : at);
  const step = stops ? 1 : (p.step ?? 1);
  const [min, max] = stops ? [0, stops.length - 1] : reachOf(p, band, step);

  const change = (value: number) => {
    if (value !== p.value) p.edit(withValue(dial, value), `dial.${dial}`, p.note);
  };
  const { held, share, set, area, onKeyDown } = useSlide({
    track,
    value: place(p.value),
    min,
    max,
    step,
    set: (at) => change(valueAt(at)),
  });
  const at = (v: number) => share(place(v));
  useClicks(p.value, band, held);

  const marks = [band.entry, band.middle, band.top].map(at).sort((a, b) => a - b);
  const edges = [0, (marks[0]! + marks[1]!) / 2, (marks[1]! + marks[2]!) / 2, 1];
  const names = p.less ? [...CLASSES].reverse() : CLASSES;
  const wanted = CLASS_OF[design.aim];
  const over =
    (p.most && p.value > p.most.value + 1e-9) || (p.least && p.value < p.least.value - 1e-9);
  const why = p.most && p.value > p.most.value ? p.most.why : p.least?.why;

  return (
    <div className="dial" data-held={held || undefined} data-over={over || undefined}>
      <div className="dial-top">
        <span id={id}>{p.label}</span>
        {typing && !stops ? (
          <Typed
            label={p.label}
            value={p.value}
            onDone={(v) => {
              setTyping(false);
              if (v !== null) change(snapTo(v, p.min ?? 0, p.max ?? 100, step));
            }}
          />
        ) : (
          <button
            type="button"
            className="figure"
            disabled={!!stops}
            aria-label={`${p.label}, ${p.format(p.value)}${stops ? '' : '. Type a number'}`}
            onClick={() => setTyping(true)}
          >
            {p.format(p.value)}
          </button>
        )}
      </div>
      <div className="dial-area" {...area}>
        <div
          ref={track}
          className="dial-track"
          style={{ '--at': share(place(p.value)), '--steps': stops ? max : 24 } as CSSProperties}
        >
          <i className="dial-ruler" />
          <i className="dial-fill" />
          {p.most && at(p.most.value) < 1 && (
            <i className="dial-stop" style={{ left: `${at(p.most.value) * 100}%`, right: 0 }} />
          )}
          {p.least && at(p.least.value) > 0 && (
            <i className="dial-stop" style={{ left: 0, width: `${at(p.least.value) * 100}%` }} />
          )}
          {band.leader && (
            <i
              className="dial-rival"
              style={{ left: `${at(band.leader.value) * 100}%` }}
              title={band.leader.phone.name}
            />
          )}
          <div
            className="dial-thumb"
            role="slider"
            tabIndex={0}
            aria-labelledby={id}
            aria-valuemin={stops ? stops[0]!.value : min}
            aria-valuemax={stops ? stops.at(-1)!.value : max}
            aria-valuenow={p.value}
            aria-valuetext={p.format(p.value)}
            onKeyDown={onKeyDown}
          />
        </div>
      </div>
      <button
        type="button"
        className="dial-band"
        aria-expanded={open}
        aria-label={`${p.label} in the market of ${design.year}`}
        onClick={() => {
          sound('tick');
          setOpen(!open);
        }}
      >
        {names.map((name, i) => (
          <span
            key={name}
            style={{ flexGrow: Math.max(0.001, edges[i + 1]! - edges[i]!) }}
            data-class={name}
            data-wanted={name === wanted || undefined}
            data-here={
              share(place(p.value)) >= edges[i]! &&
              (share(place(p.value)) < edges[i + 1]! || i === 2)
                ? ''
                : undefined
            }
          >
            {edges[i + 1]! - edges[i]! > 0.13 && <b>{name}</b>}
          </span>
        ))}
      </button>
      {over && why && <p className="dial-why">{why}</p>}
      {open && (
        <BandCard
          design={design}
          dial={dial}
          band={band}
          format={p.format}
          onPick={(value) => {
            sound('pick');
            if (stops) set(place(stops.find((s) => s.value >= value - 1e-9)?.value ?? value));
            else change(snapTo(value, p.min ?? 0, p.max ?? 100, step));
          }}
        />
      )}
    </div>
  );
}

/**
 * How far the ruler runs. The whole range would squeeze this year's phones into
 * a corner of it, so it covers them, the leader and some way beyond. A typed
 * number can still go further.
 */
function reachOf(p: DialProps, { entry, middle, top, leader }: Band, step: number) {
  const known = [entry, middle, top, leader?.value ?? middle];
  const [low, high] = [Math.min(...known), Math.max(...known)];
  const room = Math.max((high - low) * 0.45, step * 6);
  const least = Math.min(low - room, p.value);
  const most = Math.max(high + room, p.value);
  return [
    snapTo(least, p.min ?? 0, p.max ?? 100, step),
    snapTo(most, p.min ?? 0, p.max ?? 100, step),
  ] as const;
}

/** A quiet click each time the dial passes from one class of phone to the next. */
function useClicks(value: number, band: Band, held: boolean) {
  const zone = [band.entry, band.middle, band.top].filter((v) => value >= v).length;
  const last = useRef(zone);
  useEffect(() => {
    if (last.current !== zone && held) sound('tick');
    last.current = zone;
  }, [zone, held]);
}

function Typed({
  label,
  value,
  onDone,
}: {
  label: string;
  value: number;
  onDone(value: number | null): void;
}) {
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => field.current!.select(), []);
  const read = () => {
    const n = Number(field.current!.value.replace(/[^\d.]/g, ''));
    onDone(Number.isFinite(n) && n > 0 ? n : null);
  };
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Enter') read();
    if (e.key === 'Escape') onDone(null);
  };
  return (
    <input
      ref={field}
      className="figure"
      aria-label={label}
      inputMode="decimal"
      enterKeyHint="done"
      defaultValue={value}
      onBlur={read}
      onKeyDown={keys}
    />
  );
}

interface BandCardProps {
  design: PhoneDesign;
  dial: DialId;
  band: Band;
  format(value: number): string;
  onPick(value: number): void;
}

/** Who is ahead on this dial, and what it would take to stand beside them. */
function BandCard({ design, dial, band, format, onPick }: BandCardProps) {
  const { weight, thick } = useUnits();
  const costs = (value: number) => {
    const next = withValue(dial, value)(design);
    const { cost, weight: grams, hours, thicker } = priceOf(design, next);
    return [
      Math.abs(cost) >= 0.05 && signed(cost, money),
      Math.abs(grams) >= 0.5 && `${grams > 0 ? '+' : '−'}${weight(Math.abs(grams))}`,
      Math.abs(hours) >= 0.05 && signed(hours, (n) => measure(n, 0.1, 'h')),
      thicker > 0.05 && `needs a body of ${thick(figuresOf(next).thinnest)}`,
    ]
      .filter(Boolean)
      .join(', ');
  };
  const { leader } = band;
  const here = factsOf(design).year;
  const rows = CLASSES.map((name) => ({ name: `${name} class`, value: band[name] }));
  return (
    <div className="dial-card">
      {leader && (
        <button type="button" onClick={() => onPick(leader.value)}>
          <span>
            <b>
              {leader.company.name} {leader.phone.name}
            </b>{' '}
            leads with {format(leader.value)}
          </span>
          <small>{costs(leader.value) || 'You are level with it'}</small>
        </button>
      )}
      {rows.map(({ name, value }) => (
        <button key={name} type="button" onClick={() => onPick(value)}>
          <span>
            <b>
              {name[0]!.toUpperCase() + name.slice(1)} of {here}
            </b>{' '}
            {format(value)}
          </span>
          <small>{costs(value) || 'Where you are'}</small>
        </button>
      ))}
    </div>
  );
}
