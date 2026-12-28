import { sound } from '../../../audio';
import { choices, pricedIn } from '../../../design/catalog';
import { limits } from '../../../design/engineering';
import type { FrameProfile, PhoneDesign } from '../../../design/types';
import { EdgeSection } from '../../design/pictures/EdgeSection';
import { figuresOf } from '../../design/figures';
import { patch } from '../../design/panel';
import { useUnits } from '../../design/units';
import { measure, signed, Slider } from '../../kit';
import { Family } from '../Family';
import type { StationProps } from '../station';

const percent = (n: number) => measure(Math.round(n * 100), 1, '%');
const withProfile = (design: PhoneDesign, id: string) =>
  patch('body', { profile: id as FrameProfile })(design);

/** The edge that a palm feels, the corners a pocket feels, and the curve of the back. */
export function EdgesPage({ design, edit, look }: StationProps) {
  const { name, body, year } = design;
  const { length } = useUnits();
  const now = figuresOf(design);
  return (
    <>
      <Family
        label="Edges"
        options={pricedIn(choices.profile, year)}
        value={body.profile}
        shelves={design}
        fill
        facts={(o) => {
          const { space, scores } = figuresOf(withProfile(design, o.id));
          const by = {
            room: space.total - now.space.total,
            comfort: scores.comfort.value - now.scores.comfort.value,
          };
          return [
            Math.abs(by.room) < 0.05
              ? `${measure(space.total, 0.1, 'cm³')} inside`
              : `${signed(by.room, (n) => measure(n, 0.1, 'cm³'))} inside`,
            by.comfort ? `${signed(by.comfort)} comfort` : `Comfort ${scores.comfort.value}`,
          ];
        }}
        onPick={(o) => {
          sound('pick');
          edit(
            (d) => withProfile(d, o.id),
            'body.profile',
            `Gave ${name} ${o.name.toLowerCase()} edges`,
          );
          look('profile');
        }}
        picture={(o) => <EdgeSection design={withProfile(design, o.id)} />}
      />
      <Slider
        label="Corners"
        value={body.radius}
        {...limits.radius}
        format={length}
        ends={['Square, digs in', 'Round, loses screen corners']}
        onChange={(radius) => {
          edit(patch('body', { radius }), 'body.radius', `Changed the corners of ${name}`);
          look('whole');
        }}
      />
      <div className="drawing-cut">
        <EdgeSection design={design} ratio={3} />
      </div>
      <Slider
        label="Curve of the back"
        value={body.backCurve}
        {...limits.backCurve}
        format={percent}
        ends={['Flat on a table', 'Fills the palm']}
        onChange={(backCurve) => {
          edit(patch('body', { backCurve }), 'body.backCurve', `Curved the back of ${name}`);
          look('profile');
        }}
      />
    </>
  );
}
