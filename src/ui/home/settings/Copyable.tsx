import { Check, Copy } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { sound } from '../../../audio';
import { Button } from '../../kit';

interface CopyableProps {
  label: string;
  text: string;
  rows: number;
  /** Words on the button. */
  action: string;
}

/** How long the button says what it did. */
const SAID = 2600;

/** Text to take elsewhere. If the browser will not copy it, it is selected ready to be copied by hand. */
export function Copyable({ label, text, rows, action }: CopyableProps) {
  const id = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const [told, setTold] = useState<'copied' | 'refused' | null>(null);
  useEffect(() => {
    if (told !== 'copied') return undefined;
    const timer = setTimeout(() => setTold(null), SAID);
    return () => clearTimeout(timer);
  }, [told]);
  const copy = async () => {
    const done = await put(text, field.current!);
    sound(done ? 'success' : 'error');
    setTold(done ? 'copied' : 'refused');
  };
  return (
    <div className="home-copy">
      <label className="k-label" htmlFor={id}>
        {label}
      </label>
      <textarea
        ref={field}
        id={id}
        className="figure"
        rows={rows}
        readOnly
        value={text}
        onFocus={(e) => e.target.select()}
      />
      <Button
        icon={told === 'copied' ? Check : Copy}
        kind="primary"
        disabled={!text}
        onClick={() => void copy()}
      >
        <span role="status">{told === 'copied' ? 'Copied' : action}</span>
      </Button>
      {told === 'refused' && (
        <p className="k-hint" role="alert">
          It could not be copied by itself. Hold the text to copy it.
        </p>
      )}
    </div>
  );
}

async function put(text: string, field: HTMLTextAreaElement): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Not allowed in some frames. The older way still works in most of them.
    field.focus();
    field.select();
    return document.execCommand('copy');
  }
}
