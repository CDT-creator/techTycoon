export interface Portion {
  label: string;
  amount: number;
  note: string;
}
const TINTS = ['var(--accent-line)', '#3f7f96', '#e0a53a', '#8a6fc0', '#6f9a5c', '#b9626f'];

/** One bar cut into shares, in the order they are given, each of them named. */
export function ShareBar({ label, portions }: { label: string; portions: Portion[] }) {
  const all = portions.reduce((sum, p) => sum + p.amount, 0);
  return (
    <div className="parts-share" role="group" aria-label={label}>
      <div className="parts-share-bar">
        {portions.map((p, i) => (
          <i
            key={p.label}
            style={{ width: `${(p.amount / all) * 100}%`, background: TINTS[i % TINTS.length] }}
          />
        ))}
      </div>
      <ul>
        {portions.map((p, i) => (
          <li key={p.label}>
            <i style={{ background: TINTS[i % TINTS.length] }} />
            {p.label} <span className="figure">{p.note}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
