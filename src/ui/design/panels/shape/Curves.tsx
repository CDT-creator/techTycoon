import { limits } from '../../../../design/engineering';
import { measure, SectionHeading, Slider } from '../../../kit';
import { type PanelProps, patch } from '../../panel';
import { EdgeSection } from '../../pictures/EdgeSection';
import { useUnits } from '../../units';

const percent = (n: number) => measure(Math.round(n * 100), 1, '%');

/** Corners seen from the front, and the curve of the back in the palm. */
export function Curves({ design, edit, look }: PanelProps) {
  const { name, body } = design;
  const { length } = useUnits();
  return (
    <>
      <section className="design-stack">
        <SectionHeading title="Corners" />
        <Slider
          label="Radius"
          value={body.radius}
          {...limits.radius}
          format={length}
          ends={['Square', 'Round']}
          onChange={(radius) => {
            edit(patch('body', { radius }), 'body.radius', `Changed the corners of ${name}`);
            look('whole');
          }}
        />
      </section>
      <section className="design-stack">
        <SectionHeading title="Back" />
        <div className="design-cut">
          <EdgeSection design={design} />
        </div>
        <Slider
          label="Curve"
          value={body.backCurve}
          {...limits.backCurve}
          format={percent}
          ends={['Flat on a table', 'Fills the palm']}
          onChange={(backCurve) => {
            edit(patch('body', { backCurve }), 'body.backCurve', `Curved the back of ${name}`);
            look('back');
          }}
        />
      </section>
    </>
  );
}
