import { Copy } from 'lucide-react';
import { useId, useRef } from 'react';
import { sound } from '../../../audio';
import { Button, toast } from '../../kit';

interface CopyableProps {
  label: string;
  text: string;
  rows: number;
  /** Words on the button. */
  action: string;
}

/** Text to take elsewhere. If the browser will not copy it, it is selected ready to be copied by hand. */
export function Copyable({ label, text, rows, action }: CopyableProps) {
  const id = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const copy = async () => {
    const done = await put(text, field.current!);
    sound(done ? 'success' : 'error');
    toast({ text: done ? 'Copied.' : 'This browser would not copy it. Hold the text to copy it.' });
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
      <Button icon={Copy} kind="primary" onClick={() => void copy()}>
        {action}
      </Button>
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
