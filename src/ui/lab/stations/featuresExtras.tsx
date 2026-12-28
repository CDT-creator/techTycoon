import { type ReactNode, useMemo } from 'react';
import { choices, pick } from '../../../design/catalog';
import type { PhoneDesign } from '../../../design/types';
import type { Focus } from '../../../three/phone/model';
import { patch } from '../../design/panel';
import { EdgePicture, StylusPicture, verdict, WaterPicture } from '../../design/pictures/parts';
import { PeekContext } from '../../kit';
import { Plain } from '../Plain';
import type { StationProps } from '../station';
import { useTrial } from './coreTrial';
import { Buyers } from './featuresBuyers';
import { edgeOf } from './featuresParts';
import { Notepad, TillPicture } from './featuresPen';
import { drawOf } from './featuresSums';
import { Feature } from './featuresSwitch';
import { opensManyWays, UnlockPicture } from './featuresUnlock';
import { canBeSealed } from './featuresWater';

interface Extra {
  id: string;
  name: string;
  /** With its article, for "Gave Model One a stylus". */
  noun: string;
  blurb: string;
  who(year: number): string;
  /** What the camera turns to. */
  focus: Focus;
  has(d: PhoneDesign): boolean;
  set(on: boolean): (d: PhoneDesign) => PhoneDesign;
  picture(d: PhoneDesign): ReactNode;
}

const extras: Extra[] = [
  {
    id: 'stylus',
    name: 'Stylus',
    noun: 'a stylus',
    blurb: 'A pen that lives in the phone.',
    who: () => 'Farah signs with it, Ayo draws, and Tom loses his by Friday.',
    focus: 'bottom',
    has: (d) => d.details.stylus,
    set: (stylus) => patch('details', { stylus }),
    picture: ({ body, display, front, details, frame }) => (
      <StylusPicture {...{ body, display, front, details }} frame={frame.colour} />
    ),
  },
  {
    id: 'nfc',
    name: 'Tap to pay',
    noun: 'tap to pay',
    blurb: 'Pay in shops and open doors with a touch.',
    who: (year) =>
      year < 2014
        ? `In ${year} few shops have a till that understands it.`
        : 'Tom leaves his wallet at home.',
    focus: 'back',
    has: (d) => d.inside.nfc,
    set: (nfc) => patch('inside', { nfc }),
    picture: ({ body, back }) => <TillPicture body={body} colour={back.colour} />,
  },
  {
    id: 'simTray',
    name: 'SIM tray',
    noun: 'a SIM tray',
    blurb: 'Swap networks in seconds. One more opening to seal.',
    who: (year) =>
      year < 2018
        ? 'Without one it cannot join a network at all.'
        : 'Farah does it at every border.',
    focus: 'profile',
    has: (d) => d.details.simTray,
    set: (simTray) => patch('details', { simTray }),
    picture: (d) => <EdgePicture {...edgeOf(d)} side="left" at="tray" span={30} tall simTray />,
  },
  {
    id: 'antennaLines',
    name: 'Antenna lines',
    noun: 'antenna lines',
    blurb: 'Thin breaks that let the signal out of a metal frame. Plastic does without.',
    who: () => 'Nobody asks for them until a call drops.',
    focus: 'profile',
    has: (d) => d.details.antennaLines,
    set: (antennaLines) => patch('details', { antennaLines }),
    picture: (d) => (
      <EdgePicture {...edgeOf(d)} side="left" at="antenna" span={30} tall antennaLines />
    ),
  },
];
/** The phone with none of them. */
const bare = (d: PhoneDesign) => extras.reduce((next, { set }) => set(false)(next), d);

export function ExtrasPage({ design, edit, look }: StationProps) {
  const trial = useTrial(design, edit);
  // Worked out once for each design, not each time a finger rests on something.
  const answers = useMemo(
    () =>
      extras.map(({ has, set, picture }) => {
        const having = set(true)(design);
        return {
          ...verdict(design, () => having, has),
          draw: drawOf(set(false)(design), having),
          picture: picture(design),
        };
      }),
    [design],
  );
  return (
    <PeekContext value={trial.peek}>
      <Notepad design={trial.shown} />
      {extras.map(({ id, name, noun, set, has, blurb, who, focus }, i) => {
        const on = has(design);
        const { blocked, tag, draw, picture } = answers[i]!;
        return (
          <Feature
            key={id}
            id={id}
            name={name}
            blurb={blurb}
            who={who(design.year)}
            on={on}
            draw={draw}
            blocked={blocked}
            trouble={tag}
            picture={picture}
            onFlip={() => {
              trial.edit(
                set(!on),
                `extra.${id}`,
                on
                  ? `Took ${noun.replace(/^a /, 'the ')} off ${design.name}`
                  : `Gave ${design.name} ${noun}`,
              );
              look(focus);
            }}
          />
        );
      })}
      <Buyers against="none of them" before={bare(design)} after={trial.shown} />
      <AsItIs design={design} />
    </PeekContext>
  );
}

/** How it opens and what water does to it, where a year sells one answer and there is no page for it. */
function AsItIs({ design }: { design: PhoneDesign }) {
  const { body, back, inside } = design;
  const [lock, water] = [
    pick(choices.unlock, inside.unlock),
    pick(choices.water, inside.water),
  ] as const;
  return (
    <>
      {!opensManyWays(design) && (
        <Plain name={lock.name} picture={<UnlockPicture design={design} unlock={inside.unlock} />}>
          {lock.blurb}
        </Plain>
      )}
      {!canBeSealed(design) && (
        <Plain
          name={water.name}
          picture={<WaterPicture kind={inside.water} body={body} back={back.colour} />}
        >
          {water.blurb}
        </Plain>
      )}
    </>
  );
}
