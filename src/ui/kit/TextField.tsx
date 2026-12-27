import { type ComponentProps, type SyntheticEvent, useId, useRef } from 'react';

export interface TextFieldProps {
  label: string;
  value: string;
  onChange(value: string): void;
  /** Also shows how many characters are used. */
  max?: number;
  hint?: string;
  error?: string;
  placeholder?: string;
  /** What stands in it is only an idea: a tap selects it all, so that typing takes its place. */
  suggested?: boolean;
  /** More than one makes a box for longer text. */
  rows?: number;
  autoComplete?: string;
  enterKeyHint?: ComponentProps<'input'>['enterKeyHint'];
}

type InField = SyntheticEvent<HTMLInputElement | HTMLTextAreaElement>;

export function TextField(p: TextFieldProps) {
  const id = useId();
  const note = p.error ?? p.hint;
  /** The tap that opens the field also sets the cursor, and so ends a selection made before it. */
  const opening = useRef(false);
  const selecting = p.suggested && {
    onFocus: (e: InField) => {
      opening.current = true;
      e.currentTarget.select();
    },
    onClick: (e: InField) => {
      if (opening.current) e.currentTarget.select();
      opening.current = false;
    },
  };
  const shared = {
    ...selecting,
    id,
    // A name may be written from right to left.
    dir: 'auto',
    value: p.value,
    maxLength: p.max,
    placeholder: p.placeholder,
    autoComplete: p.autoComplete ?? 'off',
    enterKeyHint: p.enterKeyHint ?? ('done' as const),
    'aria-invalid': p.error ? true : undefined,
    'aria-describedby': note ? `${id}-note` : undefined,
  };
  return (
    <div className="k-field" data-error={p.error ? true : undefined}>
      <div className="k-field-top">
        <label className="k-label" htmlFor={id}>
          {p.label}
        </label>
        {p.max !== undefined && (
          <span className="k-field-count figure" data-full={p.value.length >= p.max || undefined}>
            <span className="visually-hidden">Characters used: </span>
            {p.value.length}/{p.max}
          </span>
        )}
      </div>
      {p.rows && p.rows > 1 ? (
        <textarea {...shared} rows={p.rows} onChange={(e) => p.onChange(e.target.value)} />
      ) : (
        <input {...shared} type="text" onChange={(e) => p.onChange(e.target.value)} />
      )}
      {note && (
        <p id={`${id}-note`} className="k-hint" role={p.error ? 'alert' : undefined}>
          {note}
        </p>
      )}
    </div>
  );
}
