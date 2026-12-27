export interface Portion {
  label: string;
  amount: number;
  note: string;
}
const TINTS = ['var(--accent-line)', '#3f7f96', '#e0a53a', '#8a6fc0', '#6f9a5c', '#b9626f'];

/** One bar cut into shares, with the largest ones named. */
export function ShareBar({
  label,
  portions,
  total,
}: {
  label: string;
  portions: Portion[];
  total: number;
}) {
  const sorted = [...portions].sort((a, b) => b.amount - a.amount);
  const named = sorted.slice(0, TINTS.length - 1);
  const rest = sorted.slice(TINTS.length - 1).reduce((sum, p) => sum + p.amount, 0);
  const used = sorted.reduce((sum, p) => sum + p.amount, 0);
  const full = Math.max(total, used);
  return (
    <div className="parts-share" role="group" aria-label={label}>
      <div className="parts-share-bar" data-over={used > total + 1e-6 || undefined}>
        {[...named.map((p) => p.amount), rest].map((amount, i) => (
          <i key={i} style={{ width: `${(amount / full) * 100}%`, background: TINTS[i] }} />
        ))}
        {used > total + 1e-6 && <b style={{ left: `${(total / full) * 100}%` }} />}
      </div>
      <ul>
        {named.map((p, i) => (
          <li key={p.label}>
            <i style={{ background: TINTS[i] }} />
            {p.label} <span className="figure">{p.note}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
