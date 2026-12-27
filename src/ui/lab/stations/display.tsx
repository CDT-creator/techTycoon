import { useMemo } from 'react';
import { sound } from '../../../audio';
import { catalog, pick, pricedIn } from '../../../design/catalog';
import type { Panel } from '../../../design/catalog/types';
import type { PhoneDesign } from '../../../design/types';
import { factsOf } from '../../design/figures';
import { PanelPicture, verdict, verdicts } from '../../design/pictures/parts';
import { inline } from '../../design/words';
import { measure } from '../../kit';
import { Family } from '../Family';
import { Meter } from '../Meter';
import type { Station, StationProps } from '../station';
import './display.css';
import { GlassPage } from './displayGlass';
import { LightPage } from './displayLight';
import { fastest, withPanel } from './displayRules';
import { ShapePage } from './displayShape';
import { SharpnessPage } from './displaySharpness';
import { testCard, useShow } from './displayShow';

const percent = (share: number) => `${Math.round(share * 100)}%`;
/** Newest first, with the two kinds apart. */
const byYear = (a: Panel, b: Panel) => b.year - a.year;

function PanelPage({ design, edit, look, expert }: StationProps) {
  const { display, name, year } = design;
  const panel = pick(catalog.panels, display.panel);
  useShow(testCard);
  const options = useMemo(() => pricedIn(catalog.panels, year).toSorted(byYear), [year]);
  const swap = (p: Panel) => (d: PhoneDesign) => ({
    ...d,
    display: withPanel(d.display, p, d.year),
  });
  const rules = useMemo(
    () => verdicts(options, (p) => verdict(design, swap(p), (d) => d.display.panel)),
    [design, options],
  );
  const facts = (p: Panel) => {
    const next = p.id === panel.id ? design : swap(p)(design);
    const { refresh, brightness } = next.display;
    return [
      `${percent(p.contrast)} contrast`,
      `${percent(p.colour)} colour`,
      brightness < display.brightness
        ? `Dims to ${measure(brightness)} nits`
        : `Up to ${measure(p.maxBrightness)} nits`,
      refresh < display.refresh ? `Slows to ${refresh} Hz` : `Up to ${fastest(p, year)} Hz`,
      `${factsOf(next).hours.toFixed(1)} hours`,
      p.flexible ? 'Bends' : 'Stiff',
    ];
  };
  return (
    <>
      <Family
        label="Panel"
        options={options}
        value={display.panel}
        year={year}
        section={(p) =>
          p.kind === 'oled' ? 'OLED: every dot is its own light' : 'LCD: one light behind them all'
        }
        sorts={[
          { id: 'power', label: 'Lowest power', by: (p) => p.power },
          { id: 'thin', label: 'Thinnest', by: (p) => p.thickness },
        ]}
        disabled={(p) => rules.get(p.id)!.blocked}
        trouble={(p) => rules.get(p.id)!.tag}
        facts={facts}
        onPick={(p) => {
          sound('pick');
          edit(swap(p), 'display.panel', `Gave ${name} a ${inline(p.name)} screen`);
          look('screen');
        }}
        fill
        picture={(p) => <PanelPicture panel={p} colour={display.wallpaperColour} />}
      />
      {expert && (
        <>
          <h3>The {inline(panel.name)} in figures</h3>
          <Meter
            label="Power for the same light"
            value={panel.power}
            max={1.5}
            text={percent(panel.power)}
            note="100% is an ordinary screen. Lower is better."
          />
          <Meter
            label="Thickness"
            value={panel.thickness}
            max={2.6}
            text={measure(panel.thickness, 0.1, 'mm')}
            note="Every tenth of a millimetre comes out of the room for the battery."
          />
        </>
      )}
    </>
  );
}

export const display: Station = {
  id: 'display',
  pages: [
    { id: 'panel', label: 'Panel', focus: 'screen', Page: PanelPage },
    { id: 'sharpness', label: 'Sharpness', focus: 'screen', Page: SharpnessPage },
    { id: 'light', label: 'Light', focus: 'screen', Page: LightPage },
    { id: 'glass', label: 'Glass', focus: 'screen', Page: GlassPage },
    { id: 'shape', label: 'Shape', focus: 'front', Page: ShapePage },
  ],
};
