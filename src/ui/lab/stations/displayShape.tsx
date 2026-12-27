import { useDeferredValue, useMemo } from 'react';
import { sound } from '../../../audio';
import { catalog, choices, pick, pricedIn } from '../../../design/catalog';
import { limits } from '../../../design/engineering';
import type { PhoneDesign } from '../../../design/types';
import { factsOf } from '../../design/figures';
import { patch } from '../../design/panel';
import { EdgeSection } from '../../design/pictures/EdgeSection';
import { FrontPicture, verdict, verdicts } from '../../design/pictures/parts';
import { useUnits } from '../../design/units';
import { inline } from '../../design/words';
import { NotYet, Slider } from '../../kit';
import { Dial } from '../Dial';
import { Family } from '../Family';
import type { StationProps } from '../station';
import { borderLimits, mostCurve } from './displayRules';

type Display = PhoneDesign['display'];
type PartProps = Omit<StationProps, 'expert'>;
const percent = (share: number) => `${Math.round(share * 100)}%`;

/** Everything about the front that is not picture: borders, holes in it and how its edges fall away. */
export function ShapePage({ design, edit, look }: StationProps) {
  const { body, display, front, frame, inside, year } = design;
  const { screen, usual } = factsOf(design);
  // While a dial moves, the small pictures catch up when there is time.
  const settled = useDeferredValue(design);
  return (
    <>
      <figure className="display-top">
        <FrontPicture
          body={body}
          display={display}
          front={front}
          frame={frame.colour}
          unlock={inside.unlock}
          aspect={3.6}
        />
        <figcaption>
          <b className="figure">{percent(screen.front)}</b> of the front is screen. The usual phone
          of {year} has {percent(usual.front)}.
        </figcaption>
      </figure>
      <Borders design={design} edit={edit} look={look} />
      <h3>Room for the front camera</h3>
      <Cutouts design={settled} edit={edit} look={look} />
      <Ends design={design} edit={edit} look={look} />
      <h3>Edges</h3>
      <Edges design={design} edit={edit} look={look} />
    </>
  );
}

function Borders({ design, edit }: PartProps) {
  const { display, body, name, year } = design;
  const { thick } = useUnits();
  const { factory, frame } = borderLimits(design);
  const { bezelSide } = display;
  return (
    <>
      <Dial
        label="Borders"
        dial="borders"
        design={design}
        edit={edit}
        note={`Changed the borders of ${name}`}
        value={bezelSide}
        {...limits.bezelSide}
        less
        least={{
          value: factory.bezelSide,
          why: `In ${year} a factory cannot go below ${thick(factory.bezelSide)} at the sides.`,
        }}
        format={thick}
      />
      {frame > bezelSide && (
        <p className="display-note" data-strong>
          Built at {thick(frame)}: {body.profile === 'round' ? 'the rounded frame' : 'the frame'}{' '}
          wraps over the front.
          {body.profile === 'round' && ' Flat sides would leave more to the screen.'}
        </p>
      )}
    </>
  );
}

/** Above and below there has to be room for buttons, a speaker or a camera, so they can be set apart. */
function Ends({ design, edit, look }: PartProps) {
  const { name, year } = design;
  const { bezelTop, bezelBottom } = design.display;
  const { thick } = useUnits();
  const slide = (fields: Partial<Display>, what: string) => {
    edit(patch('display', fields), `display.${what}`, `Changed the borders of ${name}`);
    look('front');
  };
  // Buttons and speakers used to need tall borders. Nobody asks for them now.
  const tall = year < 2017 ? 28 : 10;
  return (
    <>
      <Slider
        label="Above the screen"
        value={bezelTop}
        {...limits.bezelTop}
        max={Math.max(tall, bezelTop)}
        format={thick}
        onChange={(n) => slide({ bezelTop: n }, 'top')}
      />
      <Slider
        label="Below it"
        value={bezelBottom}
        {...limits.bezelBottom}
        max={Math.max(tall, bezelBottom)}
        format={thick}
        onChange={(n) => slide({ bezelBottom: n }, 'bottom')}
      />
    </>
  );
}

function Cutouts({ design, edit, look }: PartProps) {
  const { body, display, front, frame, inside, name, year } = design;
  const change = (id: string) => patch('display', { cutout: id as Display['cutout'] });
  const rules = useMemo(
    () => verdicts(choices.cutout, (o) => verdict(design, change(o.id), (d) => d.display.cutout)),
    [design],
  );
  // Until 2017 a screen was simply whole, and the camera sat above it.
  if (!choices.cutout.some((o) => o.id !== display.cutout && o.year <= year))
    return <NotYet items={choices.cutout.filter((o) => o.year > year)} />;
  return (
    <Family
      label="Cutout"
      options={pricedIn(choices.cutout, year)}
      value={display.cutout}
      year={year}
      disabled={(o) => rules.get(o.id)!.blocked}
      trouble={(o) => rules.get(o.id)!.tag}
      onPick={(o) => {
        sound('pick');
        edit(change(o.id), 'display.cutout', `Chose the cutout of ${name}: ${inline(o.name)}`);
        look('front');
      }}
      fill
      picture={(o) => (
        <FrontPicture
          body={body}
          display={display}
          front={front}
          frame={frame.colour}
          unlock={inside.unlock}
          cutout={o.id as Display['cutout']}
          aspect={1.32}
        />
      )}
    />
  );
}

function Edges({ design, edit, look }: PartProps) {
  const { display, name, year } = design;
  const panel = pick(catalog.panels, display.panel);
  // Only the panel decides how far it goes, and asking engineering takes a while.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const most = useMemo(() => (panel.flexible ? limits.curve.max : mostCurve(design)), [panel]);
  const first = Math.min(...catalog.panels.filter((p) => p.flexible).map((p) => p.year));
  return (
    <div className="display-cut">
      <EdgeSection design={design} />
      <p className="display-note">
        {panel.flexible
          ? 'The picture bends with the glass. It looks thinner, cracks more easily and is easy to touch by mistake.'
          : `The ${inline(panel.name)} is stiff: only the glass over it can be ground soft. A picture that bends needs a flexible OLED${year < first ? `, from ${first}` : ''}.`}
      </p>
      <Slider
        label={panel.flexible ? 'Curve' : 'Softened edge'}
        value={Math.min(display.curve, most)}
        {...limits.curve}
        max={most}
        standard={0}
        format={(n) => (n ? percent(n) : 'Flat')}
        onChange={(curve) => {
          edit(
            patch('display', { curve }),
            'display.curve',
            `Changed the edges of the screen of ${name}`,
          );
          look('profile');
        }}
      />
    </div>
  );
}
