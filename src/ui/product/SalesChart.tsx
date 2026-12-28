import { Truck } from 'lucide-react';
import { type CSSProperties, useState } from 'react';
import { type Business, type Product, type SaleWeek, weeksOf } from '../../business';
import { sound } from '../../audio';
import { Icon, measure } from '../kit';
import { groupKeys } from '../kit/shared';
import './chart.css';
import { heights, ribbon, roundLine } from './chart';
import { isBlind, sayWeek, type WeekWords, weekWords, wholeWords } from './words';

interface SalesChartProps {
  product: Product;
  clock: Pick<Business, 'opened' | 'day'>;
  /** Less height, where other things need the room. */
  low?: boolean;
}

function kindOf(week: SaleWeek, product: Product) {
  if (week.over) return 'over';
  if (product.closed !== null || isBlind(product)) return 'unknown';
  return week.week === product.tally.weeks.length + 1 ? 'next' : 'ahead';
}

/**
 * A sale week by week: what was sold over what was hoped for, and under it the stock running down.
 * What is still to come is drawn as the curve says. A tap on a week reads it out.
 */
export function SalesChart({ product, clock, low }: SalesChartProps) {
  const weeks = weeksOf(product);
  const done = product.tally.weeks.length;
  const closed = product.closed !== null;
  /** The week to come is the one to know about. Without one the whole sale is read out. */
  const [picked, setPicked] = useState<number | null>(closed ? null : done + 1);
  const [over, setOver] = useState<number | null>(null);
  const top = heights(weeks);
  const line = roundLine(top.sales);
  const shown = weeks[(over ?? picked ?? 0) - 1];
  const share = (n: number, of: number) => `${(100 * n) / of}%`;
  return (
    <div className="curve" data-low={low || undefined}>
      {!low && (
        <Reading words={shown ? weekWords(shown, product, clock) : wholeWords(weeks, product)} />
      )}
      <div
        className="curve-chart"
        role="radiogroup"
        aria-label="Sales week by week"
        data-long={weeks.length > 16 || undefined}
        onKeyDown={(e) => groupKeys(e)}
        onPointerLeave={() => setOver(null)}
      >
        <div className="curve-back" aria-hidden>
          <i className="curve-line" style={{ bottom: share(line, top.sales) }}>
            <span className="figure">{measure(line)}</span>
          </i>
          <svg viewBox={`0 0 ${weeks.length} 100`} preserveAspectRatio="none">
            <path d={ribbon(weeks, top.sales)} />
          </svg>
        </div>
        {weeks.map((w) => (
          <button
            key={w.week}
            type="button"
            role="radio"
            data-item
            className="curve-week"
            data-kind={kindOf(w, product)}
            data-on={w === shown || undefined}
            aria-checked={w.week === picked}
            aria-label={sayWeek(weekWords(w, product, clock))}
            tabIndex={w.week === (picked ?? 1) ? 0 : -1}
            style={
              {
                '--sold': share(w.sold, top.sales),
                '--missed': share(w.wanted - w.sold, top.sales),
                '--stock': share(w.stock, top.stock),
              } as CSSProperties
            }
            onPointerEnter={(e) => e.pointerType === 'mouse' && setOver(w.week)}
            onClick={() => {
              sound('tick');
              setPicked(w.week === picked ? null : w.week);
            }}
          >
            <span className="curve-plot">
              {w.wanted > w.sold && <i className="curve-missed" />}
              {w.sold > 0 && <i className="curve-sold" />}
            </span>
            <span className="curve-number figure">{w.week}</span>
            <span className="curve-stock">
              <i />
              {w.came > 0 && <Icon of={Truck} size={15} />}
            </span>
          </button>
        ))}
        <span className="curve-label" aria-hidden>
          In stock
        </span>
      </div>
    </div>
  );
}

/** The week that is picked, in figures. It stands where a key would, and explains the colours as well. */
function Reading({ words }: { words: WeekWords }) {
  return (
    <div className="curve-reading" aria-hidden>
      <p>
        <b>{words.name}</b>
        <small data-note={!!words.note || undefined}>{words.note || words.when}</small>
      </p>
      <dl>
        <div data-of="sold">
          <dt>{words.about}</dt>
          <dd className="figure">{words.sold}</dd>
        </div>
        <div data-of="forecast">
          <dt>forecast</dt>
          <dd className="figure">{words.forecast}</dd>
        </div>
        <div data-of="stock">
          <dt>in stock</dt>
          <dd className="figure">{words.stock}</dd>
        </div>
      </dl>
    </div>
  );
}
