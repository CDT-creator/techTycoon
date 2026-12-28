const MINUS = '\u2212';

/** Dollars, written for reading: $4.20, $1,240, $2.4m. */
export function money(n: number): string {
  const size = Math.abs(n);
  const text =
    size >= 1e9 ? `${short(size / 1e9)}bn` : size >= 1e6 ? `${short(size / 1e6)}m` : amount(size);
  return `${n < 0 && /[1-9]/.test(text) ? MINUS : ''}$${text}`;
}
const short = (n: number) => n.toFixed(1).replace('.0', '');
const amount = (n: number) => {
  const digits = n >= 1000 ? 0 : 2;
  return n.toLocaleString('en-GB', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
};

/** Whole cents, written to the last one, for sums that add up in sight: $498,449.10. */
export function exact(cents: number): string {
  const text = (Math.abs(cents) / 100).toLocaleString('en-GB', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${cents < 0 ? MINUS : ''}$${text}`;
}

/** A difference with its sign: +$4.20, −6 g. No sign when it rounds to nothing. */
export function signed(n: number, format: (n: number) => string = String): string {
  const text = format(Math.abs(n));
  return text === format(0) ? text : `${n > 0 ? '+' : MINUS}${text}`;
}

/** Decimal places needed to show every step. */
export function decimals(step: number): number {
  return Math.min(4, `${step}`.split('.')[1]?.length ?? 0);
}

/** Nearest allowed value between two ends, free of rounding dust. */
export function snapTo(n: number, min: number, max: number, step: number): number {
  const snapped = min + Math.round((n - min) / step) * step;
  const places = Math.max(decimals(step), decimals(min));
  return Number(Math.min(max, Math.max(min, snapped)).toFixed(places));
}

/** 5000 with step 50 and unit "mAh" gives "5,000 mAh". */
export function measure(n: number, step = 1, unit = ''): string {
  const digits = decimals(step);
  const text = n.toLocaleString('en-GB', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return unit ? `${text}${unit === '%' ? '' : '\u00a0'}${unit}` : text;
}

/** Figures that differ, as after minus before. */
export function changes(
  before: Record<string, number>,
  after: Record<string, number>,
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [id, value] of Object.entries(after)) {
    const was = before[id];
    if (was !== undefined && was !== value) out[id] = value - was;
  }
  return out;
}
