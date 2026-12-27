import { ChevronDown } from 'lucide-react';
import { type CSSProperties, useEffect, useId, useRef, useState } from 'react';
import { sound } from '../../audio';
import { type Band, bandOf, type DialId, valueOf, withValue } from '../../design/market';
import type { BuyerId, PhoneDesign } from '../../design/types';
import type { EditPhone } from '../design/panel';
import { Icon } from '../kit';
import { reveal } from '../kit/shared';
import { useSlide } from '../kit/useSlide';
import { DialCard } from './DialCard';
import { heldTo, reachOf, writtenLike } from './dialMaths';
import { DialTyped } from './DialTyped';
import { useLastModel } from './lastModel';
import './dial.css';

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
 * entry, middle and top phones stand, which rival is furthest ahead, and where the
 * company's own last phone was.
 */
export function Dial(p: DialProps) {
  const { design, dial, stops } = p;
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [typing, setTyping] = useState(false);
  /** A typed number that was out of reach: where the dial stopped instead, and why. */
  const [stopped, setStopped] = useState<{ at: number; why: string } | null>(null);
  const band = bandOf(dial, design.year);
  const last = useLastModel(design);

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
  const limits = { min: p.min, max: p.max, step };
  const [min, max] = stops ? [0, stops.length - 1] : reachOf(p.value, band, limits);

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
  const spot = (v: number) => `${at(v) * 100}%`;
  useClicks(p.value, band, held);

  // The card opens under the dial, which may be the last thing in sight.
  useEffect(() => {
    if (open) reveal(root.current!, true);
  }, [open]);

  const typed = (value: number) => {
    const to = heldTo(value, limits);
    const over = value > to + step;
    if (over || value < to - step)
      setStopped({ at: to, why: `The ${over ? 'most' : 'least'} is ${p.format(to)}.` });
    change(to);
  };
  const toggle = () => {
    sound('tick');
    setOpen(!open);
  };

  const over =
    (p.most && p.value > p.most.value + 1e-9) || (p.least && p.value < p.least.value - 1e-9);
  const why = p.most && p.value > p.most.value ? p.most.why : p.least?.why;

  return (
    <div ref={root} className="dial" data-held={held || undefined} data-over={over || undefined}>
      <div className="dial-top">
        <span id={id}>{p.label}</span>
        <button type="button" className="dial-compare" aria-hidden tabIndex={-1} onClick={toggle}>
          Compare
          <Icon of={ChevronDown} size={13} />
        </button>
        {typing && !stops ? (
          <DialTyped
            label={p.label}
            value={p.value}
            written={writtenLike(p.format(p.max ?? p.value))}
            onDone={(v) => {
              setTyping(false);
              if (v !== null) typed(v);
            }}
          />
        ) : (
          <button
            type="button"
            className="dial-value figure"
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
          style={{ '--at': at(p.value), '--steps': stops ? max : 24 } as CSSProperties}
        >
          <i className="dial-ruler" />
          <i className="dial-fill" />
          {p.most && at(p.most.value) < 1 && (
            <i className="dial-stop" style={{ left: spot(p.most.value), right: 0 }} />
          )}
          {p.least && at(p.least.value) > 0 && (
            <i className="dial-stop" style={{ left: 0, width: spot(p.least.value) }} />
          )}
          {band.leader && <i className="dial-rival" style={{ left: spot(band.leader.value) }} />}
          {last && <i className="dial-last" style={{ left: spot(valueOf(dial, last)) }} />}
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
      <Zones
        marks={[band.entry, band.middle, band.top].map(at)}
        at={at(p.value)}
        less={p.less}
        wanted={CLASS_OF[design.aim]}
        label={`${p.label} in the market of ${design.year}`}
        open={open}
        onToggle={toggle}
      />
      {stopped?.at === p.value && (
        <p className="dial-why" role="status">
          {stopped.why}
        </p>
      )}
      {over && why && <p className="dial-why">{why}</p>}
      {open && (
        <DialCard
          {...{ design, dial, band, last }}
          less={p.less}
          format={p.format}
          onPick={(value) => {
            sound('pick');
            if (stops) set(place(stops.find((s) => s.value >= value - 1e-9)?.value ?? value));
            else change(heldTo(value, limits));
          }}
        />
      )}
    </div>
  );
}

interface ZonesProps {
  /** Where the three classes stand along the ruler, 0 to 1, and where this phone does. */
  marks: number[];
  at: number;
  less?: boolean;
  wanted: (typeof CLASSES)[number];
  label: string;
  open: boolean;
  onToggle(): void;
}

/** The market under the ruler. Opens the card that says who is ahead. */
function Zones({ marks, at, less, wanted, label, open, onToggle }: ZonesProps) {
  const [low, middle, high] = marks.toSorted((a, b) => a - b) as [number, number, number];
  const edges = [0, (low + middle) / 2, (middle + high) / 2, 1];
  const names = less ? CLASSES.toReversed() : CLASSES;
  // In some years they all stand in one spot, and a stretch for the last would call it the top.
  const together = high - low < 0.001;
  return (
    <button
      type="button"
      className="dial-band"
      aria-expanded={open}
      aria-label={label}
      onClick={onToggle}
    >
      {together && (
        <span
          style={{ flexGrow: 1, textAlign: low > 0.5 ? 'right' : 'left' }}
          data-wanted
          data-here={Math.abs(at - low) < 0.001 || undefined}
        >
          <b>every class</b>
        </span>
      )}
      {(together ? [] : names).map((name, i) => {
        const [from, to] = [edges[i]!, edges[i + 1]!];
        const here = at >= from && (at < to || i === 2);
        return (
          <span
            key={name}
            style={{ flexGrow: Math.max(0.001, to - from) }}
            data-class={name}
            data-wanted={name === wanted || undefined}
            data-here={here || undefined}
          >
            <b>{name}</b>
          </span>
        );
      })}
    </button>
  );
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
