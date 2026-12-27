import type { ReactNode } from 'react';
import type { ChoiceGroup } from '../../../design/catalog';
import type { Option } from '../../../design/catalog/types';
import { edgeLayout } from '../../../design/layout';
import type { Grille, PhoneDesign } from '../../../design/types';
import type { Focus } from '../../../three/phone/model';
import { patch } from '../../design/panel';
import { EdgePicture, HapticPicture, SpeakerPicture, verdict } from '../../design/pictures/parts';
import { inline } from '../../design/words';
import { PeekContext } from '../../kit';
import { Family } from '../Family';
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

/** The phone with one speaker, no buzz and nowhere to plug anything in. */
const silent = (d: PhoneDesign) => speaking('mono')(buzzing('none')(socket(false)(d)));

export function SoundPage({ design, edit, look }: StationProps) {
  const { back, body, details, inside, name } = design;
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
        picture={(o) => (
          <SpeakerPicture
            {...{ body, details, inside }}
            back={back.colour}
            speakers={o.id as Inside['speakers']}
          />
        )}
      />
      <Socket design={design} onPick={pick} />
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
        picture={(o) => (
          <EdgePicture
            {...edgeOf(design)}
            side="bottom"
            at="grille"
            span={25}
            grille={o.id as Grille}
          />
        )}
      />
      <Buyers title="Points the sound wins" before={silent(design)} after={trial.shown} />
    </PeekContext>
  );
}

interface GroupProps {
  label: string;
  group: ChoiceGroup;
  design: PhoneDesign;
  fitting: Fitting;
  kept(d: PhoneDesign): string;
  onPick(o: Option): void;
  picture(o: Option): ReactNode;
}

/** One question of the page, with its answers side by side. */
export function Group({ label, group, design, fitting, kept, onPick, picture }: GroupProps) {
  const { options, blocked, trouble, room } = useGroup(group, design, fitting, kept);
  return (
    <section className="features-group">
      <h3>{label}</h3>
      <Family
        label={label}
        options={options}
        value={kept(design)}
        year={design.year}
        disabled={blocked}
        trouble={trouble}
        facts={(o) => [room(o)]}
        onPick={onPick}
        fill
        picture={picture}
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
  const [without, having] = [socket(false)(design), socket(true)(design)];
  const side =
    edgeLayout(having).parts.find((p) => p.kind === 'headphone')?.side === 'top' ? 'top' : 'bottom';
  const { blocked, tag } = verdict(design, socket(true), (d) => d.details.headphone);
  return (
    <Feature
      id="headphone"
      name="Headphone socket"
      blurb="Any headphones, and they never run flat. It needs a body 5.9 mm thick."
      who={design.year < 2016 ? 'Everybody expects one.' : 'Mina still has good wired ones.'}
      on={headphone}
      draw={drawOf(without, having)}
      blocked={blocked}
      trouble={tag}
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
