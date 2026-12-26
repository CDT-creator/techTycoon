import { limits } from '../../../../design/engineering';
import { SectionHeading, Slider } from '../../../kit';
import { type PanelProps, patch } from '../../panel';
import { ScaleDrawing } from '../../pictures/ScaleDrawing';
import { useUnits } from '../../units';
import { sizeOf, SizePicker } from './SizePicker';

/** How big it is next to something everyone knows. */
export function SizePage({ design, edit, look }: PanelProps) {
  const { width, height } = design.body;
  const { length } = useUnits();
  const resize = (field: 'width' | 'height') => (n: number) => {
    edit(patch('body', { [field]: n }), 'body.size', `Changed the size of ${design.name}`);
    look('whole');
  };
  return (
    <>
      <section className="design-stack">
        <ScaleDrawing design={design} />
        <Slider
          label="Width"
          value={width}
          {...limits.width}
          format={length}
          onChange={resize('width')}
        />
        <Slider
          label="Height"
          value={height}
          {...limits.height}
          format={length}
          onChange={resize('height')}
        />
      </section>
      <section className="design-stack">
        <SectionHeading
          title="Ready-made sizes"
          hint={sizeOf(design.body)?.about ?? 'This one is a size of your own.'}
        />
        <SizePicker {...{ design, edit, look }} />
      </section>
    </>
  );
}
