import type { ReactNode } from 'react';
import type { Measured } from '../../../business';
import './instruments.css';

/**
 * The small instruments of the test lab. Each shows the figure of this very phone, on a scale that is the same for
 * every phone, with a white mark for what people are used to. `t` runs from 0 to 1 while it measures.
 */
interface InstrumentProps extends Pick<Measured, 'id' | 'value' | 'mark'> {
  t: number;
}
type Drawing = (p: Omit<InstrumentProps, 'id'>) => ReactNode;

const within = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
/** Fast at first and slow at the end, as a needle settles. */
const settling = (t: number) => 1 - (1 - t) ** 3;

/** The battery runs down once. Hours pass on the clock beside it, a full turn for twelve. */
const hours: Drawing = ({ value, t }) => {
  const left = 1 - t * 0.97;
  const hand = (value * t * Math.PI) / 6;
  return (
    <>
      <rect className="in-case" x="4" y="24" width="70" height="34" rx="6" />
      <rect className="in-solid" x="75" y="34" width="4" height="14" rx="1.5" />
      <rect
        className="in-fill"
        data-low={left < 0.2 || undefined}
        x="8"
        y="28"
        width={62 * left}
        height="26"
        rx="3"
      />
      <circle className="in-case" cx="100" cy="41" r="16" />
      <path
        className="in-line"
        d={`M100 41L${100 + Math.sin(hand) * 11} ${41 - Math.cos(hand) * 11}`}
      />
      <path className="in-tick" d="M100 27v3M100 52v3M86 41h3M111 41h3" />
    </>
  );
};

/** From a cool pocket to a hot cup. The mark is where a hand begins to notice. */
const warm: Drawing = ({ value, mark, t }) => {
  const [low, high] = [26, 50];
  const at = (celsius: number) => 12 + (92 * (within(celsius, low, high) - low)) / (high - low);
  const now = low + (value - low) * settling(t);
  return (
    <>
      <path className="in-tick" d={[30, 35, 40, 45].map((c) => `M${at(c)} 55v5`).join('')} />
      <rect className="in-case" x="6" y="33" width="106" height="16" rx="8" />
      <circle className="in-hot" cx="14" cy="41" r="9" />
      <rect className="in-hot" x="14" y="37" width={Math.max(0, at(now) - 14)} height="8" rx="4" />
      <path className="in-mark" d={`M${at(mark)} 26v24`} />
      <text x={at(mark)} y="20">
        hand notices
      </text>
    </>
  );
};

/** Speed over half an hour of play: all of it at first, then as much as the heat allows. */
const held: Drawing = ({ value, t }) => {
  const [left, top, wide, tall] = [16, 14, 96, 48];
  const y = (share: number) => top + tall * (1 - within((share - 0.4) / 0.6, 0, 1));
  const points = Array.from({ length: 33 }, (_, i) => {
    const time = (i / 32) * t;
    const share = value + (1 - value) * Math.exp(-Math.max(0, time - 0.16) * 7);
    return `${(left + wide * time).toFixed(1)} ${y(share).toFixed(1)}`;
  });
  return (
    <>
      <path className="in-tick" d={`M${left} ${top - 4}v${tall + 4}h${wide + 2}`} />
      <path className="in-grid" d={[1, 0.8, 0.6].map((s) => `M${left} ${y(s)}h${wide}`).join('')} />
      <path className="in-curve" d={`M${points.join('L')}`} />
      <text x={left + wide} y="73" data-end>
        30 minutes
      </text>
    </>
  );
};

/** Kitchen scales, with a needle for the phone and a mark for the weight that people are used to. */
const weight: Drawing = ({ value, mark, t }) => {
  const most = 300;
  const angle = (grams: number) => ((within(grams / most, 0, 1) - 0.5) * Math.PI * 4) / 3;
  const spot = (grams: number, r: number) =>
    `${60 + Math.sin(angle(grams)) * r} ${48 - Math.cos(angle(grams)) * r}`;
  // It swings past and comes back, as real ones do.
  const now = value * (1 - Math.cos(t * 9) * Math.exp(-t * 5.5));
  return (
    <>
      <circle className="in-case" cx="60" cy="48" r="25" />
      <path
        className="in-tick"
        d={[0, 50, 100, 150, 200, 250, 300].map((g) => `M${spot(g, 18)}L${spot(g, 22)}`).join('')}
      />
      <path className="in-mark" d={`M${spot(mark, 14)}L${spot(mark, 24)}`} />
      <path className="in-line" d={`M60 48L${spot(now, 17)}`} />
      <circle className="in-solid" cx="60" cy="48" r="2.4" />
      <path className="in-case" d="M34 14h52l-6 8H40Z" />
      <rect
        className="in-phone"
        x="50"
        y={7 - 8 * (1 - Math.min(1, t * 8))}
        width="20"
        height="6"
        rx="1.5"
      />
    </>
  );
};

/** When the phone is let go, as a share of the whole test. The one on the stage falls at the same moment. */
export const LETS_GO = 0.62;

/** A fall onto stone, from as high as it survives. */
const drop: Drawing = ({ value, mark, t }) => {
  const [floor, high] = [68, 2.4];
  const y = (metres: number) => floor - (60 * within(metres, 0, high)) / high;
  // Lifted slowly, then let go.
  const [up, fall] = [Math.min(1, t / 0.55), Math.max(0, (t - LETS_GO) / (1 - LETS_GO))];
  const height = value * (settling(up) - Math.min(1, fall * 1.7) ** 2);
  const tilt = fall ? Math.min(1, fall * 1.7) * 28 : 0;
  return (
    <>
      <path className="in-tick" d="M18 8V68M18 68h5M18 55.500h3M18 43h5M18 30.500h3M18 18h5" />
      <path className="in-case" d="M6 68H114" />
      <path
        className="in-grid"
        d="M12 68l-5 6M32 68l-5 6M52 68l-5 6M72 68l-5 6M92 68l-5 6M112 68l-5 6"
      />
      <path className="in-mark" d={`M26 ${y(mark)}h20`} />
      <text x="50" y={y(mark) + 4} data-start>
        usual
      </text>
      <path className="in-curve" d={`M96 ${y(value * settling(up))}h14`} />
      <rect
        className="in-phone"
        x="78"
        y={y(height) - 17}
        width="10"
        height="17"
        rx="2"
        transform={`rotate(${tilt} 83 ${y(height)})`}
      />
    </>
  );
};

const drawings: Record<Measured['id'], Drawing> = { hours, warm, held, weight, drop };

export function Instrument({ id, ...rest }: InstrumentProps) {
  return (
    <svg className="instrument" viewBox="0 0 120 78" aria-hidden>
      {drawings[id](rest)}
    </svg>
  );
}
