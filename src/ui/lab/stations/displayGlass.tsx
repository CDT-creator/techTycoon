import { useMemo, useState } from 'react';
import { sound } from '../../../audio';
import { catalog, pick, pricedIn } from '../../../design/catalog';
import { newestFirst } from '../../../design/days';
import type { Show } from '../../../three/phone/screen';
import { patch } from '../../design/panel';
import { GlassPicture, paintWear } from '../../design/pictures/parts';
import { inline } from '../../design/words';
import { SegmentedControl } from '../../kit';
import { Family } from '../Family';
import type { StationProps } from '../station';
import { useShow } from './displayShow';

const percent = (share: number) => `${Math.round(share * 100)}%`;
const worn: Show = {
  name: 'worn',
  by: (d) => d.display.glass,
  over: (c, w, h, { display }) => paintWear(c, w, h, pick(catalog.glasses, display.glass)),
};

/** The sheet that takes the knocks. The phone on the bench shows what is left of it after a year. */
export function GlassPage({ design, edit, look }: StationProps) {
  const { display, name, year } = design;
  const options = useMemo(
    () => pricedIn(catalog.glasses, year).toSorted((a, b) => newestFirst(a, b) || b.cost - a.cost),
    [year],
  );
  const [age, setAge] = useState<'new' | 'year'>('year');
  useShow(age === 'year' ? worn : null);
  return (
    <>
      <Family
        label="Glass"
        options={options}
        value={display.glass}
        shelves={design}
        sorts={[
          { id: 'tough', label: 'Survives drops', by: (g) => g.toughness, descending: true },
          { id: 'hard', label: 'Resists scratches', by: (g) => g.scratch, descending: true },
        ]}
        facts={(g) => [
          `Survives ${percent(g.toughness)} of falls`,
          `Shrugs off ${percent(g.scratch)} of scratches`,
        ]}
        onPick={(g) => {
          sound('pick');
          edit(
            patch('display', { glass: g.id }),
            'display.glass',
            `Covered the screen of ${name} with ${inline(g.name)}`,
          );
          look('screen');
        }}
        fill
        picture={(g) => <GlassPicture glass={g} colour={display.wallpaperColour} />}
      />
      <SegmentedControl
        label="Show the phone"
        options={[
          { id: 'new', label: 'Brand new' },
          { id: 'year', label: 'After a year' },
        ]}
        value={age}
        onChange={(id) => {
          sound('tick');
          setAge(id);
          look('screen');
        }}
      />
      <p className="display-note">
        Each sample has had a year in a pocket with keys, and one fall onto a pavement.
      </p>
    </>
  );
}
