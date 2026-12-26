import { useRef } from 'react';
import { sound } from '../../../../audio';
import { limits } from '../../../../design/engineering';
import { Button, Slider } from '../../../kit';
import { factsOf, figuresOf } from '../../figures';
import { type PanelProps, patch } from '../../panel';
import { whyThickness } from '../../thinness';
import { useUnits } from '../../units';

/** The thinnest the insides allow is marked on the slider, with the part to blame. */
export function Thickness({ design, edit, look }: PanelProps) {
  const { thick: mm } = useUnits();
  const { thickness } = design.body;
  const { thinnest } = figuresOf(design);
  const tooThin = thickness < thinnest - 0.01;
  const was = useRef(tooThin);
  const set = (n: number) => {
    const thin = n < thinnest - 0.01;
    if (thin !== was.current) sound('tick');
    was.current = thin;
    edit(patch('body', { thickness: n }), 'body.thickness', `Made ${design.name} ${mm(n)} thick`);
    look('profile');
  };
  return (
    <section className="design-stack">
      <Slider
        label="Thickness"
        format={mm}
        value={thickness}
        {...limits.thickness}
        standard={thinnest <= limits.thickness.max ? thinnest : undefined}
        onChange={set}
      />
      <div className="design-why" data-bad={tooThin || undefined}>
        <p>
          <strong>
            {tooThin ? `Too thin by ${mm(thinnest - thickness)}.` : `It could be ${mm(thinnest)}.`}
          </strong>{' '}
          {whyThickness(factsOf(design))}
        </p>
        {Math.abs(thickness - thinnest) > 0.01 && thinnest <= limits.thickness.max && (
          <Button size="s" onClick={() => set(thinnest)}>
            Make it {mm(thinnest)}
          </Button>
        )}
      </div>
    </section>
  );
}
