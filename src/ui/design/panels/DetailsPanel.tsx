import { memo, useEffect, useMemo, useState } from 'react';
import { sound } from '../../../audio';
import { choices } from '../../../design/catalog';
import { edgeLayout } from '../../../design/layout';
import type { FrontButton, PhoneDesign, Unlock } from '../../../design/types';
import type { Focus } from '../../../three/phone/model';
import { OptionGrid, SwatchGrid } from '../../kit';
import { figuresOf } from '../figures';
import { type EditPhone, type PanelProps, patch } from '../panel';
import '../parts.css';
import {
  Advice,
  BackPicture,
  coloursFor,
  EdgePicture,
  FrontPicture,
  PartTabs,
  problemsIn,
  serious,
  StylusPicture,
  Tagged,
  verdict,
  verdicts,
} from '../pictures/parts';
import { inline } from '../words';

type Details = PhoneDesign['details'];

const TABS = {
  port: 'Port',
  grille: 'Speaker',
  keys: 'Side keys',
  button: 'Front button',
  unlock: 'Unlocking',
  extras: 'Extras',
};
type Tab = keyof typeof TABS;
/** Kept while the game is open, so coming back lands on the same part. */
let lastTab: Tab = 'port';

/** Where a way of unlocking can be seen. */
const READERS: Record<Unlock, Focus> = {
  pin: 'front',
  home: 'front',
  rear: 'back',
  side: 'keys',
  underScreen: 'front',
  face: 'front',
  faceAndUnder: 'front',
};

/** Ports, keys and openings round the edge, and the ways to unlock it. */
export const DetailsPanel = memo(function DetailsPanel({ design, edit, look }: PanelProps) {
  const [tab, setTab] = useState(lastTab);
  const views: Record<Tab, Focus> = {
    port: 'bottom',
    grille: 'bottom',
    keys: 'keys',
    button: 'front',
    unlock: READERS[design.inside.unlock],
    extras: 'bottom',
  };
  const focus = views[tab];
  useEffect(() => {
    lastTab = tab;
    look(focus);
  }, [tab, focus, look]);
  const choose: EditPhone = (change, group, note) => {
    sound('pick');
    edit(change, group, note);
    look(focus);
  };
  const troubles = problemsIn(design, 'details', 'front').concat(
    figuresOf(design).problems.filter((p) => UNLOCKING.includes(p.title)),
  );
  return (
    <div className="parts">
      <PartTabs label="Kind of detail" tabs={TABS} value={tab} onChange={(id) => setTab(id)} />
      <Advice problems={troubles.filter(serious)} edit={edit} />
      {tab === 'port' && <PortChoice design={design} choose={choose} />}
      {tab === 'grille' && <GrilleChoice design={design} choose={choose} />}
      {tab === 'keys' && <Keys design={design} choose={choose} edit={edit} />}
      {tab === 'button' && <ButtonChoice design={design} choose={choose} />}
      {tab === 'unlock' && <UnlockChoice design={design} choose={choose} />}
      {tab === 'extras' && <Extras design={design} choose={choose} look={look} />}
    </div>
  );
});

/** Problems that belong to other menus but come from the way it unlocks. */
const UNLOCKING = [
  'The reader cannot see through this screen',
  'The reader has no home button',
  'The face scanner has no space',
];

interface PartProps {
  design: PhoneDesign;
  choose: EditPhone;
}

/** The sections every drawing of an edge needs. */
const edgeOf = ({ body, display, details, inside, frame, back }: PhoneDesign) => ({
  body,
  display,
  details,
  inside,
  frame: frame.colour,
  back: back.colour,
});

/** What engineering says about each choice for one field. */
function useRules<K extends keyof Details>(design: PhoneDesign, key: K, options: { id: string }[]) {
  return useMemo(
    () =>
      verdicts(options, (o) =>
        verdict(design, patch('details', { [key]: o.id }), (d) => d.details[key]),
      ),
    [design, key, options],
  );
}

function PortChoice({ design, choose }: PartProps) {
  const rules = useRules(design, 'port', choices.port);
  const edge = edgeOf(design);
  return (
    <OptionGrid
      label="Charging port"
      options={choices.port}
      value={design.details.port}
      onChange={(id, o) =>
        choose(
          patch('details', { port: id as Details['port'] }),
          'details.port',
          `Chose the port of ${design.name}: ${inline(o.name)}`,
        )
      }
      year={design.year}
      disabled={(o) => rules.get(o.id)!.blocked}
      fill
      picture={(o) => (
        <Tagged tag={rules.get(o.id)!.tag}>
          <EdgePicture {...edge} side="bottom" at={0} span={25} port={o.id as Details['port']} />
        </Tagged>
      )}
    />
  );
}

function GrilleChoice({ design, choose }: PartProps) {
  const rules = useRules(design, 'grille', choices.grille);
  const edge = edgeOf(design);
  return (
    <OptionGrid
      label="Speaker openings"
      options={choices.grille}
      value={design.details.grille}
      onChange={(id, o) =>
        choose(
          patch('details', { grille: id as Details['grille'] }),
          'details.grille',
          `Chose the speaker openings of ${design.name}: ${inline(o.name)}`,
        )
      }
      year={design.year}
      disabled={(o) => rules.get(o.id)!.blocked}
      fill
      picture={(o) => (
        <Tagged tag={rules.get(o.id)!.tag}>
          <EdgePicture
            {...edge}
            side="bottom"
            at="grille"
            span={25}
            grille={o.id as Details['grille']}
          />
        </Tagged>
      )}
    />
  );
}

const KEY_COLOURS = [
  'Signal red',
  'Tangerine',
  'Sunflower',
  'Lime',
  'Jade',
  'Azure',
  'Iris',
  'Bubblegum',
  'Silver',
  'Gold',
  'Rose gold',
  'Gunmetal',
  'Pure white',
  'True black',
];

function Keys({ design, choose, edit }: PartProps & Pick<PanelProps, 'edit'>) {
  const { back, frame, details, name } = design;
  const rules = useRules(design, 'sideKey', choices.sideKey);
  const colours = useMemo(() => coloursFor({ back, frame }, KEY_COLOURS), [back, frame]);
  const edge = edgeOf(design);
  return (
    <>
      <div className="parts-plain">
        <OptionGrid
          label="Side keys"
          options={choices.sideKey}
          value={details.sideKey}
          onChange={(id, o) =>
            choose(
              patch('details', { sideKey: id as Details['sideKey'] }),
              'details.sideKey',
              `Chose the side keys of ${name}: ${inline(o.name)}`,
            )
          }
          year={design.year}
          disabled={(o) => rules.get(o.id)!.blocked}
          fill
          picture={(o) => {
            const sideKey = o.id as Details['sideKey'];
            const shutter = sideKey === 'camera' || sideKey === 'both';
            const point = 'mute action camera';
            return (
              <Tagged tag={rules.get(o.id)!.tag}>
                <span className="parts-pair">
                  <EdgePicture
                    {...edge}
                    side="left"
                    at="volumeUp"
                    span={48}
                    aspect={0.67}
                    tall
                    point={point}
                    sideKey={sideKey}
                  />
                  <EdgePicture
                    {...edge}
                    side="right"
                    at={shutter ? 'camera' : 'power'}
                    span={48}
                    aspect={0.67}
                    tall
                    point={point}
                    sideKey={sideKey}
                  />
                </span>
              </Tagged>
            );
          }}
        />
      </div>
      <SwatchGrid
        label="Key colour"
        colours={colours}
        value={details.keyColour}
        onChange={(keyColour) =>
          edit(
            patch('details', { keyColour }),
            'details.keyColour',
            `Recoloured the keys of ${name}`,
          )
        }
      />
    </>
  );
}

/** A button needs its border and a border needs its button, so engineering moves one with the other. */
const BORDER = ['The front button does not fit', 'The lower border stands out'];
export function withButton(design: PhoneDesign, button: FrontButton): PhoneDesign {
  const next = patch('front', { button })(design);
  const { fix } = figuresOf(next).problems.find((p) => BORDER.includes(p.title)) ?? {};
  return fix ? fix.apply(next) : next;
}

function ButtonChoice({ design, choose }: PartProps) {
  const { body, display, front, frame, name } = design;
  const borders = useMemo(
    () =>
      new Map(
        choices.frontButton.map((o) => [
          o.id,
          withButton(design, o.id as FrontButton).display.bezelBottom,
        ]),
      ),
    [design],
  );
  return (
    <div className="parts-group parts-plain">
      <OptionGrid
        label="Front button"
        options={choices.frontButton}
        value={front.button}
        onChange={(id, o) =>
          id !== front.button &&
          choose(
            (d) => withButton(d, id as FrontButton),
            'front.button',
            `Chose the front button of ${name}: ${inline(o.name)}`,
          )
        }
        year={design.year}
        variant="compact"
        fill
        picture={(o) => (
          <FrontPicture
            body={body}
            display={display}
            front={front}
            frame={frame.colour}
            crop="bottom"
            button={o.id as FrontButton}
            bezelBottom={borders.get(o.id)}
          />
        )}
      />
      <p className="parts-note">The lower border makes room for the button by itself.</p>
    </div>
  );
}

function UnlockChoice({ design, choose }: PartProps) {
  const { body, back, camera, display, front, frame, name } = design;
  const rules = useMemo(
    () =>
      verdicts(choices.unlock, (o) =>
        verdict(design, patch('inside', { unlock: o.id as Unlock }), (d) => d.inside.unlock),
      ),
    [design],
  );
  const picture = (unlock: Unlock) => {
    const face = { body, display, front, frame: frame.colour, aspect: 4 / 3, unlock };
    switch (unlock) {
      case 'rear':
        return (
          <BackPicture
            body={body}
            back={back}
            camera={camera}
            unlock={unlock}
            view="top"
            aspect={4 / 3}
          />
        );
      case 'side':
        return <EdgePicture {...edgeOf(design)} side="right" at="power" span={26} tall finger />;
      case 'pin':
        return <FrontPicture {...face} crop="bottom" mark="code" />;
      case 'home': {
        const button = front.button === 'pill' ? 'pill' : 'round';
        const { bezelBottom } = withButton(design, button).display;
        return (
          <FrontPicture
            {...face}
            crop="bottom"
            mark="finger"
            button={button}
            bezelBottom={bezelBottom}
          />
        );
      }
      case 'underScreen':
        return <FrontPicture {...face} crop="bottom" mark="finger" />;
      default:
        return <FrontPicture {...face} mark={unlock === 'face' ? 'face' : 'both'} />;
    }
  };
  return (
    <div className="parts-plain">
      <OptionGrid
        label="Unlocking"
        options={choices.unlock}
        value={design.inside.unlock}
        onChange={(id, o) =>
          choose(
            patch('inside', { unlock: id as Unlock }),
            'inside.unlock',
            `Chose how ${name} unlocks: ${inline(o.name)}`,
          )
        }
        year={design.year}
        disabled={(o) => rules.get(o.id)!.blocked}
        fill
        picture={(o) => <Tagged tag={rules.get(o.id)!.tag}>{picture(o.id as Unlock)}</Tagged>}
      />
    </div>
  );
}

type Extra = 'headphone' | 'simTray' | 'antennaLines' | 'stylus';
const EXTRAS: { id: Extra; name: string; blurb: string }[] = [
  {
    id: 'headphone',
    name: 'Headphone socket',
    blurb: 'Works with any headphones and never needs charging. Asks for a thicker body.',
  },
  {
    id: 'stylus',
    name: 'Stylus',
    blurb:
      'A pen that lives in the phone, for notes and drawing. Takes a good deal of battery space.',
  },
  { id: 'simTray', name: 'SIM tray', blurb: 'Swap networks in seconds. One more opening to seal.' },
  {
    id: 'antennaLines',
    name: 'Antenna lines',
    blurb: 'Thin breaks that let the signal out of a metal frame. A plastic one does without.',
  },
];
const flip = (key: Extra) => (d: PhoneDesign) => patch('details', { [key]: !d.details[key] })(d);

function Extras({ design, choose, look }: PartProps & Pick<PanelProps, 'look'>) {
  const { details, name } = design;
  const rules = useMemo(
    () => verdicts(EXTRAS, ({ id }) => verdict(design, flip(id), (d) => d.details[id])),
    [design],
  );
  const options = useMemo(() => {
    const cost = (d: PhoneDesign) => figuresOf(d).cost.total;
    return EXTRAS.map((o) => {
      const change = Math.abs(cost(flip(o.id)(design)) - cost(design));
      return { ...o, cost: Math.round(change * 100) / 100 };
    });
  }, [design]);
  const views: Record<Extra, Focus> = {
    headphone:
      edgeLayout(patch('details', { headphone: true })(design)).parts.find(
        (p) => p.kind === 'headphone',
      )?.side === 'top'
        ? 'top'
        : 'bottom',
    stylus: 'bottom',
    simTray: 'profile',
    antennaLines: 'profile',
  };
  const edge = edgeOf(design);
  const picture = (id: Extra) => {
    if (id === 'headphone')
      return (
        <EdgePicture
          {...edge}
          side={views.headphone as 'top' | 'bottom'}
          at="headphone"
          span={25}
          headphone
        />
      );
    if (id === 'stylus')
      return (
        <StylusPicture
          body={design.body}
          display={design.display}
          front={design.front}
          details={details}
          frame={design.frame.colour}
        />
      );
    if (id === 'simTray')
      return <EdgePicture {...edge} side="left" at="tray" span={30} tall simTray />;
    return <EdgePicture {...edge} side="left" at="antenna" span={30} tall antennaLines />;
  };
  return (
    <OptionGrid
      label="Extras"
      options={options}
      value={EXTRAS.filter((o) => details[o.id]).map((o) => o.id)}
      onChange={(id, o) => {
        const on = details[id as Extra];
        choose(
          flip(id as Extra),
          `details.${id}`,
          on
            ? `Took the ${o.name.toLowerCase().replace('sim', 'SIM')} off ${name}`
            : `Gave ${name} a ${o.name.toLowerCase().replace('sim', 'SIM')}`,
        );
        look(views[id as Extra]);
      }}
      disabled={(o) => !details[o.id as Extra] && rules.get(o.id)!.blocked}
      fill
      picture={(o) => (
        <Tagged tag={!details[o.id as Extra] && rules.get(o.id)!.tag}>
          {picture(o.id as Extra)}
        </Tagged>
      )}
    />
  );
}
