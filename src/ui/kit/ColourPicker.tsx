import { boxOf, point as pointOf } from '../../app/turn';
import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useId,
  useState,
} from 'react';
import type { Hex } from '../../design/types';
import { hexToHsv, type Hsv, hsvToHex, parseHex } from './colour';

export interface ColourPickerProps {
  value: Hex;
  /** Called while dragging. */
  onChange(hex: Hex): void;
  /** Called once a colour has been settled on. */
  onDone?(hex: Hex): void;
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** A shade area, a hue bar and a code field. */
export function ColourPicker({ value, onChange, onDone }: ColourPickerProps) {
  // Kept here because a hex code forgets the hue of greys and the shade of black.
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(value));
  const colour = hsvToHex(hsv) === value ? hsv : hexToHsv(value);
  const change = (part: Partial<Hsv>) => {
    const next = { ...colour, ...part };
    setHsv(next);
    onChange(hsvToHex(next));
  };
  const done = () => onDone?.(value);

  const style = {
    '--hue': `hsl(${colour.h} 100% 50%)`,
    '--picked': value,
    '--x': colour.s,
    '--y': 1 - colour.v,
    '--h': colour.h / 360,
  } as CSSProperties;
  const percent = (n: number) => `${Math.round(n * 100)}%`;
  return (
    <div className="k-picker" style={style}>
      <Pad
        className="k-picker-shade"
        label="Shade"
        text={`Strength ${percent(colour.s)}, brightness ${percent(colour.v)}`}
        now={Math.round(colour.v * 100)}
        max={100}
        onPoint={(x, y) => change({ s: x, v: 1 - y })}
        onStep={(x, y) => change({ s: clamp(colour.s + x * 0.02), v: clamp(colour.v - y * 0.02) })}
        onDone={done}
      />
      <Pad
        className="k-picker-hue"
        label="Hue"
        text={`${Math.round(colour.h)} degrees`}
        now={Math.round(colour.h)}
        max={360}
        onPoint={(x) => change({ h: x * 359.9 })}
        onStep={(x, y) => change({ h: (colour.h + (x || -y) * 3 + 360) % 360 })}
        onDone={done}
      />
      <HexField value={value} onChange={onChange} onDone={onDone} />
    </div>
  );
}

interface PadProps {
  className: string;
  label: string;
  text: string;
  now: number;
  max: number;
  /** 0 to 1 across and down. */
  onPoint(x: number, y: number): void;
  /** Arrow keys: -1, 0 or 1 each way. */
  onStep(x: number, y: number): void;
  onDone(): void;
}

function Pad(p: PadProps) {
  const point = (e: PointerEvent<HTMLDivElement>) => {
    const box = boxOf(e.currentTarget);
    const at = pointOf(e);
    p.onPoint(clamp((at.x - box.left) / box.width), clamp((at.y - box.top) / box.height));
  };
  const keys = (e: KeyboardEvent) => {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
      e.key
    ];
    if (!way) return;
    e.preventDefault();
    p.onStep(way[0]!, way[1]!);
  };
  return (
    <div
      className={p.className}
      data-own-drag
      role="slider"
      tabIndex={0}
      aria-label={p.label}
      aria-valuemin={0}
      aria-valuemax={p.max}
      aria-valuenow={p.now}
      aria-valuetext={p.text}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        point(e);
      }}
      onPointerMove={(e) => e.buttons > 0 && point(e)}
      onPointerUp={p.onDone}
      onKeyDown={keys}
      onKeyUp={(e) => e.key.startsWith('Arrow') && p.onDone()}
    >
      <i />
    </div>
  );
}

/** Follows the picker until the player types something of their own. */
function HexField({ value, onChange, onDone }: ColourPickerProps) {
  const id = useId();
  const [text, setText] = useState(value.toUpperCase());
  useEffect(() => {
    setText((was) => (parseHex(was) === value ? was : value.toUpperCase()));
  }, [value]);
  const bad = parseHex(text) === null;
  return (
    <div className="k-picker-code">
      <i className="k-picker-now" />
      <label className="k-label" htmlFor={id}>
        Colour code
      </label>
      <input
        id={id}
        className="figure"
        value={text}
        maxLength={7}
        spellCheck={false}
        autoComplete="off"
        autoCapitalize="characters"
        enterKeyHint="done"
        aria-invalid={bad || undefined}
        onChange={(e) => {
          setText(e.target.value);
          const hex = parseHex(e.target.value);
          if (hex) onChange(hex);
        }}
        onBlur={() => {
          setText(value.toUpperCase());
          onDone?.(value);
        }}
      />
    </div>
  );
}
