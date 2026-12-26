export interface ToggleProps {
  label: string;
  /** What it does, in one line. */
  hint?: string;
  checked: boolean;
  disabled?: boolean;
  onChange(checked: boolean): void;
}

export function Toggle({ label, hint, checked, disabled, onChange }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      className="k-toggle"
      onClick={() => onChange(!checked)}
    >
      <span>
        <span className="k-label">{label}</span>
        {hint && <span className="k-hint">{hint}</span>}
      </span>
      <i className="k-switch" />
    </button>
  );
}
