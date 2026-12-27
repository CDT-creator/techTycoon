interface MeterProps {
  label: string;
  value: number;
  max: number;
  text: string;
  /** One plain sentence under the bar. */
  note?: string;
}

/** A result, not a control: a thin bar with its number. */
export function Meter({ label, value, max, text, note }: MeterProps) {
  return (
    <div className="lab-meter">
      <span>{label}</span>
      <b className="figure">{text}</b>
      <i>
        <i style={{ width: `${Math.min(1, Math.max(0, value / max)) * 100}%` }} />
      </i>
      {note && <small>{note}</small>}
    </div>
  );
}
