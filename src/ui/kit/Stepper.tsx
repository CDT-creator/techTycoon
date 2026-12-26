import { Minus, Plus } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import { measure, snapTo } from './format';
import { IconButton } from './IconButton';
import { useStable } from './shared';

export interface StepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  format?(value: number): string;
  onChange(value: number): void;
}

/** For small counts. Hold a button to keep going. */
export function Stepper(p: StepperProps) {
  const { label, value, min, max, step = 1 } = p;
  const id = useId();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const move = useStable((by: number) => {
    const next = snapTo(value + by, min, max, step);
    if (next !== value) p.onChange(next);
    return next !== value;
  });
  const repeated = useRef(false);
  const stop = () => clearTimeout(timer.current);
  useEffect(() => stop, []);
  const hold = (by: number) => {
    stop();
    repeated.current = false;
    const repeat = (wait: number) => {
      timer.current = setTimeout(() => {
        repeated.current = true;
        // A button that switches off at the end never hears the finger lift.
        if (move(by)) repeat(80);
      }, wait);
    };
    repeat(450);
  };
  const button = (by: number) => ({
    kind: 'solid' as const,
    onClick: () => {
      if (!repeated.current) move(by);
      repeated.current = false;
    },
    onPointerDown: () => hold(by),
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    'aria-describedby': id,
  });
  return (
    <div className="k-stepper" role="group" aria-label={label}>
      <span className="k-label">{label}</span>
      <IconButton
        label={`Less: ${label}`}
        icon={Minus}
        disabled={value <= min}
        {...button(-step)}
      />
      <output id={id} className="figure">
        {p.format ? p.format(value) : measure(value, step, p.unit)}
      </output>
      <IconButton label={`More: ${label}`} icon={Plus} disabled={value >= max} {...button(step)} />
    </div>
  );
}
