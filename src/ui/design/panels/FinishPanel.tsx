import { memo, useState } from 'react';
import type { Focus } from '../../../three/phone/model';
import type { PanelProps } from '../panel';
import { Advice, PartTabs, problemsIn, serious } from '../pictures/parts';
import { BackdropPicker } from './finish/BackdropPicker';
import { ColourPage } from './finish/ColourPage';
import { MaterialPicker } from './finish/MaterialPicker';
import { PatternPicker } from './finish/PatternPicker';

const TABS = {
  back: 'Back',
  backColour: 'Back colour',
  pattern: 'Pattern',
  frame: 'Frame',
  frameColour: 'Frame colour',
  backdrop: 'Backdrop',
};
type Tab = keyof typeof TABS;
const VIEWS: Record<Tab, Focus> = {
  back: 'back',
  backColour: 'back',
  pattern: 'back',
  frame: 'profile',
  frameColour: 'profile',
  backdrop: 'whole',
};

/** What the phone is made of, how it is painted, and the set it is photographed on. */
export const FinishPanel = memo(function FinishPanel({ design, edit, look }: PanelProps) {
  const [tab, setTab] = useState<Tab>('back');
  const { name, year, back, frame, body } = design;
  const part = tab.startsWith('frame') ? 'frame' : 'back';
  const shared = { name, edit, look };
  return (
    <div className="design-part">
      <PartTabs
        label="What to finish"
        tabs={TABS}
        value={tab}
        onChange={(to) => {
          setTab(to);
          look(VIEWS[to]);
        }}
      />
      <Advice problems={problemsIn(design, part).filter(serious)} edit={edit} />
      {(tab === 'back' || tab === 'frame') && (
        <MaterialPicker
          key={part}
          part={part}
          material={design[part].material}
          year={year}
          {...shared}
        />
      )}
      {(tab === 'backColour' || tab === 'frameColour') && (
        <ColourPage key={part} part={part} paint={part === 'back' ? back : frame} {...shared} />
      )}
      {tab === 'pattern' && <PatternPicker {...{ design, body, back, edit, look }} />}
      {tab === 'backdrop' && <BackdropPicker value={design.backdrop} name={name} edit={edit} />}
    </div>
  );
});
