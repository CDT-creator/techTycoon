import { memo, useMemo } from 'react';
import { sound } from '../../../audio';
import { choices } from '../../../design/catalog';
import { limits } from '../../../design/engineering';
import type { BoxStyle } from '../../../design/types';
import { useGame } from '../../../state/store';
import { figuresOf } from '../../design/figures';
import { unitsFor } from '../../design/units';
import { measure, OptionGrid, SectionHeading, Slider } from '../../kit';
import { boxFacts, gapAt, perPallet, showSize } from '../facts';
import type { BoxPanelProps } from '../panel';
import { BoxPhoto } from '../pictures/pictures';
import { RoomPlan } from '../pictures/RoomPlan';

/** How the box is made and how much space it leaves. */
export const BuildPanel = memo(function BuildPanel(p: BoxPanelProps) {
  const { design, edit, look, demonstrate } = p;
  const units = useGame((s) => s.settings.units);
  const { length } = unitsFor(units);
  const { box, name, year } = design;
  const { size } = useMemo(() => boxFacts(design, figuresOf(design)), [design]);
  const pick = (style: string) => {
    const { name: called } = choices.boxStyle.find((s) => s.id === style)!;
    edit({ style: style as BoxStyle }, 'style', `Gave ${name} a new box: ${called.toLowerCase()}`);
    // The lid makes its own sound.
    demonstrate();
  };
  return (
    <>
      <section className="design-stack box-build">
        <SectionHeading title="How it opens" hint="Tap one to watch it work." />
        <OptionGrid
          label="Construction"
          options={choices.boxStyle}
          value={box.style}
          year={year}
          fill
          picture={(o) => <BoxPhoto kind="style" id={o.id as BoxStyle} />}
          onChange={pick}
        />
      </section>
      <section className="design-stack">
        <Slider
          label="Room round the phone"
          value={box.room}
          {...limits.room}
          standard={0.3}
          format={(room) => length(Math.round(gapAt(design, room)))}
          ends={['Snug', 'Roomy']}
          onChange={(room) => {
            sound('tick');
            edit({ room }, 'room', `Changed the size of the ${name} box`);
            look('opened');
          }}
        />
        <div className="box-room">
          <RoomPlan design={design} />
          <dl>
            <div>
              <dt>Outside</dt>
              <dd className="figure">{showSize(size, units)}</dd>
            </div>
            <div>
              <dt>On one pallet</dt>
              <dd className="figure">{measure(perPallet(size))} boxes</dd>
            </div>
          </dl>
        </div>
      </section>
    </>
  );
});
