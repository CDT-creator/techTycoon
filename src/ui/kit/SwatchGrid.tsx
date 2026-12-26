import { Check, Pipette } from 'lucide-react';
import { type CSSProperties, memo, useState, useSyncExternalStore } from 'react';
import type { NamedColour } from '../../design/catalog/types';
import type { Hex } from '../../design/types';
import { ColourPicker } from './ColourPicker';
import { onColour } from './colour';
import { recent } from './recent';
import { cx, groupKeys, Icon, useStable } from './shared';

export interface SwatchGridProps {
  label: string;
  colours: readonly NamedColour[];
  value: Hex;
  onChange(hex: Hex): void;
  /** Leave out the picker for any colour. */
  fixed?: boolean;
}

/** Named colours, the ones used lately and a picker for anything else. */
export function SwatchGrid({ label, colours, value, onChange, fixed }: SwatchGridProps) {
  const used = useSyncExternalStore(recent.watch, recent.list);
  const named = colours.find((c) => c.hex.toLowerCase() === value.toLowerCase());
  const [picking, setPicking] = useState(false);
  const pick = useStable((hex: Hex) => {
    onChange(hex);
    recent.add(hex);
  });
  const nameOf = (hex: Hex) => colours.find((c) => c.hex === hex)?.name ?? hex.toUpperCase();
  const lately = used.filter((hex) => hex !== value).slice(0, 6);
  return (
    <div className="k-swatches">
      <div className="k-swatches-top">
        <span className="k-label">{label}</span>
        <span className="k-swatches-name">
          {named?.name ?? 'Your own'}
          <span className="figure">{value.toUpperCase()}</span>
        </span>
      </div>
      <div className="k-swatch-row" role="radiogroup" aria-label={label} onKeyDown={groupKeys}>
        {colours.map((c, i) => (
          <Swatch
            key={c.hex + c.name}
            hex={c.hex}
            name={c.name}
            on={c === named}
            tabIndex={c === named || (!named && i === 0) ? 0 : -1}
            onPick={pick}
          />
        ))}
        {!fixed && (
          <button
            type="button"
            className={cx('k-swatch', 'k-swatch-any')}
            data-on={!named || undefined}
            style={named ? undefined : swatchStyle(value)}
            aria-expanded={picking}
            aria-label="Choose any colour"
            title="Choose any colour"
            onClick={() => setPicking(!picking)}
          >
            <i>
              <Icon of={Pipette} size={18} />
            </i>
          </button>
        )}
      </div>
      {!fixed && picking && <ColourPicker value={value} onChange={onChange} onDone={recent.add} />}
      {lately.length > 0 && (
        <div className="k-swatch-lately">
          <span className="k-hint">Used lately</span>
          <div className="k-swatch-row" role="group" aria-label="Colours used lately">
            {lately.map((hex) => (
              <button
                key={hex}
                type="button"
                className="k-swatch"
                style={swatchStyle(hex)}
                aria-label={nameOf(hex)}
                title={nameOf(hex)}
                onClick={() => pick(hex)}
              >
                <i />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const swatchStyle = (hex: Hex) =>
  ({ '--swatch': hex, '--on-swatch': onColour(hex) }) as CSSProperties;

const Swatch = memo(function Swatch(p: {
  hex: Hex;
  name: string;
  on: boolean;
  tabIndex: number;
  onPick(hex: Hex): void;
}) {
  return (
    <button
      type="button"
      data-item
      role="radio"
      aria-checked={p.on}
      aria-label={p.name}
      title={p.name}
      tabIndex={p.tabIndex}
      className="k-swatch"
      data-on={p.on || undefined}
      style={swatchStyle(p.hex)}
      onClick={() => p.onPick(p.hex)}
    >
      <i>{p.on && <Icon of={Check} size={18} />}</i>
    </button>
  );
});
