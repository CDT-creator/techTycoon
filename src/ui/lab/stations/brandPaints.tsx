import { Check, LayoutGrid, type LucideIcon, Pipette } from 'lucide-react';
import { type CSSProperties, memo, type PointerEvent, useMemo, useRef, useState } from 'react';
import { boxOf, point } from '../../../app/turn';
import { sound } from '../../../audio';
import { catalog } from '../../../design/catalog';
import type { NamedColour } from '../../../design/catalog/types';
import type { Hex } from '../../../design/types';
import { named } from '../../design/paint';
import { ColourPicker, Icon, onColour } from '../../kit';
import { recent } from '../../kit/recent';
import { groupKeys, useStable } from '../../kit/shared';
import { chartOf, ROWS } from './brandChart';

interface PaintsProps {
  label: string;
  /** Offered first, best first. */
  suits: readonly Hex[];
  value: Hex;
  onChange(hex: Hex): void;
  /** Keep the chart rolled up, where colour is not what the page is about. */
  rolled?: boolean;
}

const CHART = chartOf(catalog.colours);
const COLUMNS = Math.ceil(CHART.length / ROWS);
const NAMES = new Map(catalog.colours.map((c) => [c.hex, c.name]));
export const colourName = (hex: Hex) => NAMES.get(hex) ?? 'Your own';

const tile = (hex: Hex) => ({ '--tile': hex, '--on-tile': onColour(hex) }) as CSSProperties;

/** Colours that suit, then the whole chart to run a finger over, then anything at all. */
export function Paints({ label, suits, value, onChange, rolled = false }: PaintsProps) {
  const [mixing, setMixing] = useState(false);
  const [chart, setChart] = useState(!rolled);
  const few = useMemo(() => named(suits, value).slice(0, 18), [suits, value]);
  const change = useStable(onChange);
  const settle = useStable((hex: Hex) => recent.add(hex));
  const pick = useStable((hex: Hex) => {
    sound('pick');
    change(hex);
    settle(hex);
  });
  return (
    <div className="paints">
      <div className="paints-top" data-rolled={rolled || undefined}>
        <span>{label}</span>
        <b>{colourName(value)}</b>
        {rolled && <Opener icon={LayoutGrid} label="Chart" open={chart} onOpen={setChart} />}
        <Opener icon={Pipette} label="Mix" open={mixing} onOpen={setMixing} />
      </div>
      {mixing && <ColourPicker value={value} onChange={change} onDone={settle} />}
      <div
        className="paints-suits"
        data-row={rolled || undefined}
        role="radiogroup"
        aria-label={label}
        onKeyDown={groupKeys}
      >
        {few.map((c, i) => (
          <Tile
            key={c.hex}
            colour={c}
            on={c.hex === value}
            tabIndex={c.hex === value || i === 0 ? 0 : -1}
            onPick={pick}
          />
        ))}
      </div>
      {chart && <Chart value={value} onChange={change} onDone={settle} />}
    </div>
  );
}

function Opener(p: {
  icon: LucideIcon;
  label: string;
  open: boolean;
  onOpen(open: boolean): void;
}) {
  return (
    <button
      type="button"
      aria-expanded={p.open}
      onClick={() => {
        sound(p.open ? 'close' : 'open');
        p.onOpen(!p.open);
      }}
    >
      <Icon of={p.icon} size={16} />
      {p.label}
    </button>
  );
}

const Tile = memo(function Tile(p: {
  colour: NamedColour;
  on: boolean;
  tabIndex: number;
  onPick(hex: Hex): void;
}) {
  const { hex, name } = p.colour;
  return (
    <button
      type="button"
      data-item
      role="radio"
      aria-checked={p.on}
      aria-label={name}
      title={name}
      tabIndex={p.tabIndex}
      style={tile(hex)}
      onClick={() => p.onPick(hex)}
    >
      {p.on && <Icon of={Check} size={18} />}
    </button>
  );
});

interface ChartProps {
  value: Hex;
  onChange(hex: Hex): void;
  onDone(hex: Hex): void;
}

/**
 * All the named colours at once. A tap takes one; a finger drawn across them tries each
 * on the phone as it passes. A swipe that starts upwards scrolls the panel, as anywhere.
 */
const Chart = memo(function Chart({ value, onChange, onDone }: ChartProps) {
  const chart = useRef<HTMLDivElement>(null);
  const grip = useRef({ x: 0, y: 0, on: false, last: value });
  const under = (e: PointerEvent) => {
    const box = boxOf(chart.current!);
    const at = point(e);
    const place = (n: number, count: number) =>
      Math.min(count - 1, Math.max(0, Math.floor(n * count)));
    const column = place((at.x - box.left) / box.width, COLUMNS);
    const row = place((at.y - box.top) / box.height, ROWS);
    return CHART[column * ROWS + row] ?? CHART.at(-1)!;
  };
  const take = (e: PointerEvent, how: 'pick' | 'tick') => {
    const { hex } = under(e);
    if (hex === grip.current.last && how === 'tick') return;
    grip.current.last = hex;
    sound(how);
    onChange(hex);
  };
  const at = CHART.findIndex((c) => c.hex === value);
  return (
    <div
      ref={chart}
      className="paints-chart"
      role="slider"
      tabIndex={0}
      aria-label="The whole chart"
      aria-valuemin={0}
      aria-valuemax={CHART.length - 1}
      aria-valuenow={Math.max(0, at)}
      aria-valuetext={colourName(value)}
      style={{ '--rows': ROWS, '--columns': COLUMNS } as CSSProperties}
      onPointerDown={(e) => {
        grip.current = { ...point(e), on: false, last: value };
      }}
      onPointerMove={(e) => {
        const g = grip.current;
        if (!e.buttons) return;
        if (!g.on) {
          const to = point(e);
          if (Math.abs(to.x - g.x) < 7 || Math.abs(to.y - g.y) > Math.abs(to.x - g.x)) return;
          g.on = true;
          e.currentTarget.setPointerCapture(e.pointerId);
        }
        take(e, 'tick');
      }}
      onPointerUp={(e) => {
        if (!grip.current.on) take(e, 'pick');
        onDone(grip.current.last);
      }}
      onKeyDown={(e) => {
        const by = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -ROWS, ArrowRight: ROWS }[e.key];
        const next = by && CHART[Math.max(0, at) + by];
        if (!next) return;
        e.preventDefault();
        onChange(next.hex);
      }}
    >
      {CHART.map((c, i) => (
        <i key={c.hex} style={tile(c.hex)} data-on={i === at || undefined} />
      ))}
    </div>
  );
});
