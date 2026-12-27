import { LayoutGrid, type LucideIcon, Pipette } from 'lucide-react';
import { type CSSProperties, memo, type PointerEvent, useMemo, useRef, useState } from 'react';
import { boxOf, point } from '../../../app/turn';
import { sound } from '../../../audio';
import { catalog } from '../../../design/catalog';
import type { Hex } from '../../../design/types';
import { named } from '../../design/paint';
import { ColourPicker, Icon } from '../../kit';
import { recent } from '../../kit/recent';
import { useStable } from '../../kit/shared';
import { trialNow } from '../trying';
import { chartOf, ROWS } from './brandChart';
import { paintOf, Swatches } from './brandSwatches';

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

/** Colours that suit, then the whole chart to run a finger over, then anything at all. */
export function Paints({ label, suits, value, onChange, rolled = false }: PaintsProps) {
  const [mixing, setMixing] = useState(false);
  const [chart, setChart] = useState(!rolled);
  const few = useMemo(() => named(suits, value).slice(0, 18), [suits, value]);
  const change = useStable(onChange);
  const settle = useStable((hex: Hex) => recent.add(hex));
  return (
    <div className="paints">
      <div className="paints-top" data-rolled={rolled || undefined}>
        <span>{label}</span>
        <b>{colourName(value)}</b>
        {rolled && <Opener icon={LayoutGrid} label="Chart" open={chart} onOpen={setChart} />}
        <Opener icon={Pipette} label="Mix" open={mixing} onOpen={setMixing} />
      </div>
      {mixing && <ColourPicker value={value} onChange={change} onDone={settle} />}
      <Swatches
        label={label}
        colours={few}
        value={value}
        onPick={(hex) => {
          sound('pick');
          change(hex);
          // Trying a colour on is not using it.
          if (!trialNow()) settle(hex);
        }}
      />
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
        <i key={c.hex} style={paintOf(c.hex)} data-on={i === at || undefined} />
      ))}
    </div>
  );
});
