import { memo, useState } from 'react';
import type { Focus } from '../../../three/phone/model';
import type { PanelProps } from '../panel';
import { Advice, PartTabs, problemsIn, serious } from '../pictures/parts';
import { Curves } from './shape/Curves';
import { EdgePicker } from './shape/EdgePicker';
import { SizePage } from './shape/SizePage';
import { Thickness } from './shape/Thickness';

const TABS = { size: 'Size', thickness: 'Thickness', edges: 'Edges', curves: 'Curves' };
type Tab = keyof typeof TABS;
const VIEWS: Record<Tab, Focus> = {
  size: 'whole',
  thickness: 'profile',
  edges: 'profile',
  curves: 'back',
};

/** Size, thickness, edges and curves of the body. */
export const ShapePanel = memo(function ShapePanel({ design, edit, look }: PanelProps) {
  const [tab, setTab] = useState<Tab>('size');
  const shared = { design, edit, look };
  // The thickness page explains a poor fit in its own words.
  const troubles = problemsIn(design, 'body').filter(serious);
  return (
    <div className="design-part">
      <PartTabs
        label="Part of the shape"
        tabs={TABS}
        value={tab}
        onChange={(to) => {
          setTab(to);
          look(VIEWS[to]);
        }}
      />
      {tab !== 'thickness' && <Advice problems={troubles} edit={edit} />}
      {tab === 'size' && <SizePage {...shared} />}
      {tab === 'thickness' && <Thickness {...shared} />}
      {tab === 'edges' && <EdgePicker {...shared} />}
      {tab === 'curves' && <Curves {...shared} />}
    </div>
  );
});
