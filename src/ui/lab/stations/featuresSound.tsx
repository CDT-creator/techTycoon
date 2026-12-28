import { type ReactNode, type Ref, useMemo } from 'react';
import type { ChoiceGroup } from '../../../design/catalog';
import type { Option } from '../../../design/catalog/types';
import { edgeLayout } from '../../../design/layout';
import type { Grille, PhoneDesign } from '../../../design/types';
import type { Focus } from '../../../three/phone/model';
import { patch } from '../../design/panel';
import { EdgePicture, HapticPicture, SpeakerPicture, verdict } from '../../design/pictures/parts';
import { useUnits } from '../../design/units';
import { inline } from '../../design/words';
import { PeekContext } from '../../kit';
import { Family } from '../Family';
import { RadioPicture } from '../pictures/early';
import type { StationProps } from '../station';
import { useTrial } from './coreTrial';
import { Buyers } from './featuresBuyers';
import { edgeOf, type Fitting, useGroup } from './featuresParts';
import { drawOf } from './featuresSums';
import { Feature } from './featuresSwitch';

type Inside = PhoneDesign['inside'];
const speaking: Fitting = (id) => patch('inside', { speakers: id as Inside['speakers'] });
const buzzing: Fitting = (id) => patch('inside', { haptics: id as Inside['haptics'] });
const opened: Fitting = (id) => patch('details', { grille: id as Grille });
const socket = (headphone: boolean) => patch('details', { headphone });

const tuned = (fmRadio: boolean) => patch('inside', { fmRadio });

/** The phone with one speaker, no buzz, no radio and nowhere to plug anything in. */
const silent = (d: PhoneDesign) =>
  speaking('mono')(buzzing('none')(tuned(false)(socket(false)(d))));

export function SoundPage({ design, edit, look }: StationProps) {
  const { name } = design;
  const trial = useTrial(design, edit);
  const pick = (change: ReturnType<Fitting>, field: string, note: string, focus: Focus) => {
    trial.edit(change, field, note);
    look(focus);
  };
  return (
    <PeekContext value={trial.peek}>
      <Group
        label="Speakers"
        group="speakers"
        design={design}
        fitting={speaking}
        kept={(d) => d.inside.speakers}
        onPick={(o) =>
          pick(
            speaking(o.id),
            'inside.speakers',
            `Chose the speakers of ${name}: ${inline(o.name)}`,
            'bottom',
          )
        }
        picture={(o, { back, body, details, inside }) => (
          <SpeakerPicture
            {...{ body, details, inside }}
            back={back.colour}
            speakers={o.id as Inside['speakers']}
          />
        )}
      />
      <Socket design={design} onPick={pick} />
      <Radio design={design} onPick={pick} />
      <Group
        label="Vibration"
        group="haptics"
        design={design}
        fitting={buzzing}
        kept={(d) => d.inside.haptics}
        onPick={(o) =>
          pick(
            buzzing(o.id),
            'inside.haptics',
            `Chose the vibration of ${name}: ${inline(o.name)}`,
            'inside',
          )
        }
        picture={(o) => <HapticPicture kind={o.id as Inside['haptics']} />}
      />
      <Group
        label="Speaker openings"
        group="grille"
        design={design}
        fitting={opened}
        kept={(d) => d.details.grille}
        onPick={(o) =>
          pick(
            opened(o.id),
            'details.grille',
            `Chose the speaker openings of ${name}: ${inline(o.name)}`,
            'bottom',
          )
        }
        picture={(o, d) => (
          <EdgePicture {...edgeOf(d)} side="bottom" at="grille" span={25} grille={o.id as Grille} />
        )}
      />
      <Buyers against="one speaker and no buzz" before={silent(design)} after={trial.shown} />
    </PeekContext>
  );
}

interface GroupProps {
  /** On its heading. */
  ref?: Ref<HTMLHeadingElement>;
  label: string;
  group: ChoiceGroup;
  design: PhoneDesign;
  fitting: Fitting;
  kept(d: PhoneDesign): string;
  onPick(o: Option): void;
  /** Drawn on the phone as it was a moment ago. */
  picture(o: Option, d: PhoneDesign): ReactNode;
}

/** One question of the page, with its answers side by side. */
export function Group({ ref, label, group, design, fitting, kept, onPick, picture }: GroupProps) {
  const { options, settled, blocked, trouble, bill } = useGroup(group, design, fitting, kept);
  return (
    <section className="features-group">
      <h3 ref={ref}>{label}</h3>
      <Family
        label={label}
        options={options}
        value={kept(design)}
        year={design.year}
        disabled={blocked}
        trouble={trouble}
        facts={bill}
        onPick={onPick}
        fill
        picture={(o) => settled && picture(o, settled)}
      />
    </section>
  );
}

interface SocketProps {
  design: PhoneDesign;
  onPick(change: ReturnType<Fitting>, field: string, note: string, focus: Focus): void;
}

function Socket({ design, onPick }: SocketProps) {
  const { headphone } = design.details;
  const { thick } = useUnits();
  const { without, having, side, rule } = useMemo(() => {
    const plugged = socket(true)(design);
    const place = edgeLayout(plugged).parts.find((p) => p.kind === 'headphone');
    return {
      without: socket(false)(design),
      having: plugged,
      side: place?.side === 'top' ? ('top' as const) : ('bottom' as const),
      rule: verdict(
        design,
        () => plugged,
        (d) => d.details.headphone,
      ),
    };
  }, [design]);
  return (
    <Feature
      id="headphone"
      name="Headphone socket"
      blurb={`Any headphones, and they never run flat. It needs a body ${thick(5.9)} thick.`}
      who={design.year < 2016 ? 'Everybody expects one.' : 'Mina still has good wired ones.'}
      on={headphone}
      draw={drawOf(without, having)}
      blocked={rule.blocked}
      trouble={rule.tag}
      picture={<EdgePicture {...edgeOf(design)} side={side} at="headphone" span={25} headphone />}
      onFlip={() =>
        onPick(
          socket(!headphone),
          'details.headphone',
          headphone
            ? `Took the headphone socket off ${design.name}`
            : `Gave ${design.name} a headphone socket`,
          side,
        )
      }
    />
  );
}

function Radio({ design, onPick }: SocketProps) {
  const { fmRadio } = design.inside;
  const draw = useMemo(() => drawOf(tuned(false)(design), tuned(true)(design)), [design]);
  return (
    <Feature
      id="fmRadio"
      name="FM radio"
      blurb="Stations for nothing, and no network needed. The cord of the headphones is its aerial."
      who="Tom has the football on at work."
      on={fmRadio}
      draw={draw}
      blocked={design.details.headphone ? undefined : 'Needs the headphone socket'}
      picture={<RadioPicture />}
      onFlip={() =>
        onPick(
          tuned(!fmRadio),
          'inside.fmRadio',
          fmRadio ? `Took the radio out of ${design.name}` : `Gave ${design.name} an FM radio`,
          'bottom',
        )
      }
    />
  );
}
