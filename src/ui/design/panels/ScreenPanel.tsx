import { memo, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { sound } from '../../../audio';
import { catalog, choices, pick } from '../../../design/catalog';
import type { Glass, Panel, Resolution } from '../../../design/catalog/types';
import { limits } from '../../../design/engineering';
import type { PhoneDesign } from '../../../design/types';
import type { Focus } from '../../../three/phone/model';
import {
  measure,
  OptionGrid,
  Slider,
  type Sort,
  StatBar,
  SwatchGrid,
  toast,
  Toggle,
} from '../../kit';
import { factsOf, figuresOf } from '../figures';
import { type PanelProps, patch } from '../panel';
import '../parts.css';
import { EdgeSection } from '../pictures/EdgeSection';
import {
  Advice,
  coloursFor,
  DaylightPicture,
  Effects,
  FrontPicture,
  GlassPicture,
  lasting,
  MotionPicture,
  PanelPicture,
  PartTabs,
  problemsIn,
  serious,
  SharpnessPicture,
  Tagged,
  verdict,
  verdicts,
  WallpaperPicture,
} from '../pictures/parts';
import { useUnits } from '../units';
import { inline } from '../words';

type Display = PhoneDesign['display'];

const TABS = {
  panel: 'Panel',
  sharpness: 'Sharpness',
  motion: 'Smoothness',
  brightness: 'Brightness',
  glass: 'Glass',
  cutout: 'Cutout',
  borders: 'Borders',
  curve: 'Edges',
  wallpaper: 'Wallpaper',
};
type Tab = keyof typeof TABS;
const VIEWS: Partial<Record<Tab, Focus>> = { cutout: 'front', borders: 'front', curve: 'profile' };
/** Kept while the game is open, so coming back lands on the same part. */
let lastTab: Tab = 'panel';

/** The panel, the glass over it and what it shows. */
export const ScreenPanel = memo(function ScreenPanel({ design, edit, look }: PanelProps) {
  const [tab, setTab] = useState(lastTab);
  const focus = VIEWS[tab] ?? 'screen';
  useEffect(() => {
    lastTab = tab;
    look(focus);
  }, [tab, focus, look]);
  const slide: Change = (fields, what, note) => {
    edit(patch('display', fields), `display.${what}`, note);
    look(focus);
  };
  const choose: Change = (fields, what, note) => {
    sound('pick');
    slide(fields, what, note);
  };
  const troubles = problemsIn(design, 'display', 'front').concat(
    figuresOf(design).problems.filter(
      (p) => p.title === 'The reader cannot see through this screen',
    ),
  );
  return (
    <div className="parts">
      <PartTabs label="Part of the screen" tabs={TABS} value={tab} onChange={(id) => setTab(id)} />
      <Advice problems={troubles.filter(serious)} edit={edit} />
      {tab === 'panel' && <PanelChoice design={design} choose={choose} />}
      {tab === 'sharpness' && <Sharpness design={design} choose={choose} />}
      {tab === 'motion' && <Motion design={design} choose={choose} />}
      {tab === 'brightness' && <Brightness design={design} choose={slide} />}
      {tab === 'glass' && <GlassChoice design={design} choose={choose} />}
      {tab === 'cutout' && <CutoutChoice design={design} choose={choose} />}
      {tab === 'borders' && <Borders design={design} choose={slide} />}
      {tab === 'curve' && <Curve design={design} choose={slide} />}
      {tab === 'wallpaper' && <Paper design={design} choose={choose} slide={slide} />}
    </div>
  );
});

type Change = (fields: Partial<Display>, what: string, note: string) => void;
interface PartProps {
  design: PhoneDesign;
  choose: Change;
}

const newest = <T extends { year: number }>(list: readonly T[]) =>
  [...list].sort((a, b) => b.year - a.year);

// ----------------------------------------------------------------- panel

const panels = newest(catalog.panels);
const panelSorts: Sort<Panel>[] = [
  { id: 'bright', label: 'Brightest', by: (p) => p.maxBrightness, descending: true },
  { id: 'power', label: 'Lowest power', by: (p) => p.power },
  { id: 'thin', label: 'Thinnest', by: (p) => p.thickness },
];

/** The fastest step a panel can run at in a year. */
const fastest = (panel: Panel, year: number) =>
  Math.max(
    ...catalog.refresh
      .filter((r) => r.value <= panel.maxRefresh && r.year <= year)
      .map((r) => r.value),
    60,
  );

/** Fits another panel. Speed and brightness stay as they were, or at the limit if they were there. */
export function withPanel(display: Display, panel: Panel, year: number): Display {
  const old = pick(catalog.panels, display.panel);
  const [was, most] = [fastest(old, year), fastest(panel, year)];
  return {
    ...display,
    panel: panel.id,
    refresh: display.refresh >= was ? most : Math.min(display.refresh, most),
    brightness:
      display.brightness >= old.maxBrightness
        ? panel.maxBrightness
        : Math.min(display.brightness, panel.maxBrightness),
  };
}

function PanelChoice({ design, choose }: PartProps) {
  const { display, name, year } = design;
  const panel = pick(catalog.panels, display.panel);
  const swap = (next: Panel) => {
    if (next.id === panel.id) return;
    const fields = withPanel(display, next, year);
    choose(fields, 'panel', `Gave ${name} a ${inline(next.name)} screen`);
    if (fields.refresh < display.refresh || fields.brightness < display.brightness)
      toast({
        text: `Now ${fields.refresh} Hz and ${measure(fields.brightness)} nits, the most this panel can do.`,
      });
  };
  return (
    <>
      <Effects
        effects={[
          { label: 'Contrast', value: `${Math.round(panel.contrast * 100)}%`, at: panel.contrast },
          { label: 'Colour', value: `${Math.round(panel.colour * 100)}%`, at: panel.colour },
          lasting(design),
        ]}
      />
      <OptionGrid
        label="Panel"
        options={panels}
        value={display.panel}
        onChange={(_, next) => swap(next)}
        year={year}
        sorts={panelSorts}
        section={(p) =>
          p.kind === 'oled' ? 'OLED: every dot is its own light' : 'LCD: one light behind them all'
        }
        figure={(p) => `${measure(p.maxBrightness)} nits`}
        fill
        picture={(p) => <PanelPicture panel={p} colour={display.wallpaperColour} />}
      />
    </>
  );
}

// ----------------------------------------------------------------- sharpness

const resolutions = [...catalog.resolutions].sort((a, b) => b.across - a.across);

function Sharpness({ design, choose }: PartProps) {
  const { body, display, front, frame, inside, name } = design;
  const { length } = useUnits();
  const { screen, usual } = factsOf(design);
  const density = (r: Resolution) => Math.round(r.across / (screen.width / 25.4));
  return (
    <>
      <div className="parts-size">
        <FrontPicture
          body={body}
          display={display}
          front={front}
          frame={frame.colour}
          unlock={inside.unlock}
          crop="whole"
          mark="diagonal"
        />
        <div>
          <p className="parts-big">
            <span className="figure">{screen.diagonal.toFixed(1)}</span> inches
          </p>
          <p className="parts-note">
            Corner to corner, {length(Math.round(screen.width))} by{' '}
            {length(Math.round(screen.height))}
          </p>
          <StatBar
            label="Pixels per inch"
            value={Math.round(screen.ppi)}
            max={Math.max(600, screen.ppi)}
            mark={{ value: Math.round(usual.ppi), label: `Usual in ${design.year}` }}
          />
        </div>
      </div>
      <OptionGrid
        label="Resolution"
        options={resolutions}
        value={display.resolution}
        onChange={(id, o) =>
          choose(
            { resolution: id },
            'resolution',
            `Made the screen of ${name} ${o.across} pixels across`,
          )
        }
        year={design.year}
        figure={(r) => `${density(r)} ppi`}
        fill
        picture={(r) => <SharpnessPicture ppi={density(r)} />}
      />
    </>
  );
}

// ----------------------------------------------------------------- smoothness and light

const speeds = catalog.refresh
  .map((a) => ({ ...a, id: `${a.value}`, name: `${a.value} Hz` }))
  .sort((a, b) => b.value - a.value);

function Motion({ design, choose }: PartProps) {
  const { display, name } = design;
  const panel = pick(catalog.panels, display.panel);
  const hours = useMemo(
    () =>
      new Map(
        speeds.map((s) => [s.id, factsOf(patch('display', { refresh: s.value })(design)).hours]),
      ),
    [design],
  );
  return (
    <>
      <Effects
        effects={[
          lasting(design),
          { label: 'Pictures a second', value: `${display.refresh}`, at: display.refresh / 165 },
        ]}
      />
      <OptionGrid
        label="Refresh rate"
        options={speeds}
        value={`${display.refresh}`}
        onChange={(_, o) =>
          choose({ refresh: o.value }, 'refresh', `Set the screen of ${name} to ${o.name}`)
        }
        year={design.year}
        disabled={(o) =>
          o.value > panel.maxRefresh && `The ${inline(panel.name)} stops at ${panel.maxRefresh} Hz`
        }
        figure={(o) => `Lasts ${hours.get(o.id)!.toFixed(1)} h`}
        fill
        picture={(o) => <MotionPicture hertz={o.value} />}
      />
    </>
  );
}

function Brightness({ design, choose }: PartProps) {
  const { display, name } = design;
  const panel = pick(catalog.panels, display.panel);
  const { usual } = factsOf(design);
  return (
    <>
      <DaylightPicture nits={display.brightness} glass={display.glass} paper={display} />
      <Slider
        label="Brightest setting"
        value={display.brightness}
        {...limits.brightness}
        max={panel.maxBrightness}
        standard={Math.min(panel.maxBrightness, Math.round(usual.brightness / 10) * 10)}
        unit="nits"
        ends={['Bedside lamp', 'As bright as this panel goes']}
        onChange={(brightness) =>
          choose({ brightness }, 'brightness', `Changed how bright ${name} gets`)
        }
      />
      <Effects effects={[lasting(design)]} />
    </>
  );
}

// ----------------------------------------------------------------- glass

const glasses = newest(catalog.glasses);
const glassSorts: Sort<Glass>[] = [
  { id: 'tough', label: 'Survives drops', by: (g) => g.toughness, descending: true },
  { id: 'hard', label: 'Resists scratches', by: (g) => g.scratch, descending: true },
];

function GlassChoice({ design, choose }: PartProps) {
  const { display, name } = design;
  const glass = pick(catalog.glasses, display.glass);
  return (
    <>
      <Effects
        effects={[
          {
            label: 'Survives drops',
            value: `${Math.round(glass.toughness * 100)}%`,
            at: glass.toughness,
          },
          {
            label: 'Resists scratches',
            value: `${Math.round(glass.scratch * 100)}%`,
            at: glass.scratch,
          },
        ]}
      />
      <p className="parts-note">
        Each one after a year with keys in the same pocket, and one fall.
      </p>
      <OptionGrid
        label="Glass"
        options={glasses}
        value={display.glass}
        onChange={(id, o) =>
          choose({ glass: id }, 'glass', `Covered the screen of ${name} with ${inline(o.name)}`)
        }
        year={design.year}
        sorts={glassSorts}
        fill
        picture={(g) => <GlassPicture glass={g} colour={display.wallpaperColour} />}
      />
    </>
  );
}

// ----------------------------------------------------------------- cutout, borders, edges

function CutoutChoice({ design, choose }: PartProps) {
  const { body, display, front, frame, inside, name } = design;
  const rules = useMemo(
    () =>
      verdicts(choices.cutout, (o) =>
        verdict(
          design,
          patch('display', { cutout: o.id as Display['cutout'] }),
          (d) => d.display.cutout,
        ),
      ),
    [design],
  );
  return (
    <div className="parts-group parts-plain">
      <OptionGrid
        label="Cutout"
        options={choices.cutout}
        value={display.cutout}
        onChange={(id, o) =>
          choose(
            { cutout: id as Display['cutout'] },
            'cutout',
            `Chose the cutout of ${name}: ${inline(o.name)}`,
          )
        }
        year={design.year}
        disabled={(o) => rules.get(o.id)!.blocked}
        variant="compact"
        fill
        picture={(o) => (
          <Tagged tag={rules.get(o.id)!.tag}>
            <FrontPicture
              body={body}
              display={display}
              front={front}
              frame={frame.colour}
              unlock={inside.unlock}
              cutout={o.id as Display['cutout']}
            />
          </Tagged>
        )}
      />
    </div>
  );
}

function Borders({ design, choose }: PartProps) {
  const { body, display, front, frame, inside, name } = design;
  const { thick } = useUnits();
  const { bezelSide, bezelTop, bezelBottom } = display;
  const [even, setEven] = useState(bezelSide === bezelTop && bezelTop === bezelBottom);
  const { screen } = factsOf(design);
  const note = `Changed the borders of ${name}`;
  const all = (n: number) => choose({ bezelSide: n, bezelTop: n, bezelBottom: n }, 'borders', note);
  return (
    <>
      <div className="parts-size">
        <FrontPicture
          body={body}
          display={display}
          front={front}
          frame={frame.colour}
          unlock={inside.unlock}
          crop="whole"
        />
        <div>
          <p className="parts-big">
            <span className="figure">{Math.round(screen.front * 100)}%</span> screen
          </p>
          <p className="parts-note">The rest of the front is border.</p>
          <Toggle
            label="Same all round"
            checked={even}
            onChange={(on) => {
              sound('tap');
              setEven(on);
              if (on) all(Math.min(limits.bezelSide.max, bezelSide));
            }}
          />
        </div>
      </div>
      {even ? (
        <Slider
          label="Border"
          value={bezelSide}
          {...limits.bezelSide}
          format={thick}
          ends={['Hairline', 'Wide']}
          onChange={all}
        />
      ) : (
        <div>
          <Slider
            label="Sides"
            value={bezelSide}
            {...limits.bezelSide}
            format={thick}
            onChange={(n) => choose({ bezelSide: n }, 'side', note)}
          />
          <Slider
            label="Top"
            value={bezelTop}
            {...limits.bezelTop}
            format={thick}
            onChange={(n) => choose({ bezelTop: n }, 'top', note)}
          />
          <Slider
            label="Bottom"
            value={bezelBottom}
            {...limits.bezelBottom}
            format={thick}
            onChange={(n) => choose({ bezelBottom: n }, 'bottom', note)}
          />
        </div>
      )}
    </>
  );
}

/** How far a rigid screen may be curved: engineering is asked, step by step. */
export function mostCurve(design: PhoneDesign): number {
  const { max, step } = limits.curve;
  const flat = patch('body', { profile: 'flat' })(design);
  const fails = (curve: number) =>
    figuresOf(patch('display', { curve })(flat)).problems.some(
      (p) => p.title === 'This screen cannot bend',
    );
  let curve = 0;
  while (curve < max && !fails(curve + step)) curve = Math.round((curve + step) * 100) / 100;
  return curve;
}

function Curve({ design, choose }: PartProps) {
  const { display, name } = design;
  const panel = pick(catalog.panels, display.panel);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const most = useMemo(() => (panel.flexible ? limits.curve.max : mostCurve(design)), [panel]);
  return (
    <>
      <div className="parts-cut">
        <EdgeSection design={design} />
        <p className="parts-note">
          {panel.flexible
            ? 'The picture bends with the glass. It looks thinner, and is easier to crack and to touch by mistake.'
            : `The ${inline(panel.name)} is stiff, so the picture cannot bend. Only the glass can be ground soft. A flexible OLED goes further.`}
        </p>
      </div>
      <Slider
        label={panel.flexible ? 'Curve' : 'Softened edge'}
        value={Math.min(display.curve, most)}
        {...limits.curve}
        max={most}
        standard={0}
        format={(n) => (n ? `${Math.round(n * 100)}%` : 'Flat')}
        ends={panel.flexible ? ['Flat', 'Over the sides'] : ['Flat', 'Soft glass']}
        onChange={(curve) =>
          choose({ curve }, 'curve', `Changed the edges of the screen of ${name}`)
        }
      />
    </>
  );
}

// ----------------------------------------------------------------- wallpaper

const PAPER_COLOURS = [
  'Tangerine',
  'Coral',
  'Signal red',
  'Fuchsia',
  'Bubblegum',
  'Wisteria',
  'Iris',
  'Ultramarine',
  'Azure',
  'Sky',
  'Lagoon',
  'Jade',
  'Fern',
  'Lime',
  'Sunflower',
  'Camel',
  'Slate',
  'True black',
];

function Paper({ design, choose, slide }: PartProps & { slide: Change }) {
  const { back, display, frame, name } = design;
  const colours = useMemo(() => coloursFor({ back, frame }, PAPER_COLOURS), [back, frame]);
  // A dragged colour reaches the phone at once and the thumbnails when there is time.
  const colour = useDeferredValue(display.wallpaperColour);
  return (
    <>
      <SwatchGrid
        label="Colour"
        colours={colours}
        value={display.wallpaperColour}
        onChange={(wallpaperColour) =>
          slide({ wallpaperColour }, 'paperColour', `Changed the wallpaper colour of ${name}`)
        }
      />
      <div className="parts-papers">
        <OptionGrid
          label="Wallpaper"
          options={choices.wallpaper}
          value={display.wallpaper}
          onChange={(id, o) =>
            choose(
              { wallpaper: id as Display['wallpaper'] },
              'wallpaper',
              `Gave ${name} the ${o.name} wallpaper`,
            )
          }
          variant="compact"
          fill
          picture={(o) => (
            <WallpaperPicture wallpaper={o.id as Display['wallpaper']} colour={colour} />
          )}
        />
      </div>
    </>
  );
}
