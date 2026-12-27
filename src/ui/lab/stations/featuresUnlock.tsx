import type { FrontButton, PhoneDesign, Unlock } from '../../../design/types';
import type { Focus } from '../../../three/phone/model';
import { patch } from '../../design/panel';
import { BackPicture, EdgePicture, FrontPicture } from '../../design/pictures/parts';
import { inline } from '../../design/words';
import { PeekContext } from '../../kit';
import { Family } from '../Family';
import { Meter } from '../Meter';
import type { StationProps } from '../station';
import { useTrial } from './coreTrial';
import { withButton } from './featuresButton';
import { Buyers } from './featuresBuyers';
import { edgeOf, Only, useGroup } from './featuresParts';
import { LOOKS_A_DAY, secondsToOpen, timeSpent } from './featuresSums';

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
const opening = (id: string) => patch('inside', { unlock: id as Unlock });

export function UnlockPage({ design, edit, look }: StationProps) {
  const { inside, name, year } = design;
  const trial = useTrial(design, edit, () => look(READERS[inside.unlock]));
  const group = useGroup('unlock', design, opening, (d) => d.inside.unlock);
  const { unlock } = trial.shown.inside;
  return (
    <PeekContext value={trial.peek}>
      <Meter
        label="Time to open"
        value={secondsToOpen[unlock]}
        max={secondsToOpen.pin}
        text={`${secondsToOpen[unlock]} s`}
        note={`${LOOKS_A_DAY} looks a day: ${timeSpent(unlock)} spent at the door.`}
      />
      {group.only ? (
        <Only option={group.only} group="unlock" year={year} />
      ) : (
        <>
          <div className="in-order">
            <Family
              label="Unlocking"
              options={group.options.toReversed()}
              value={inside.unlock}
              year={year}
              disabled={group.blocked}
              trouble={group.trouble}
              facts={(o) => [`${secondsToOpen[o.id as Unlock]} s`, ...group.bill(o)]}
              onPick={(o) => {
                trial.edit(
                  opening(o.id),
                  'inside.unlock',
                  `Chose how ${name} unlocks: ${inline(o.name)}`,
                );
                look(READERS[o.id as Unlock]);
              }}
              fill
              picture={(o) =>
                group.settled && <UnlockPicture design={group.settled} unlock={o.id as Unlock} />
              }
            />
          </div>
          <Buyers against="a code" before={opening('pin')(design)} after={trial.shown} />
        </>
      )}
    </PeekContext>
  );
}

/** This very phone, being opened. */
function UnlockPicture({ design, unlock }: { design: PhoneDesign; unlock: Unlock }) {
  const { body, back, camera, display, front, frame } = design;
  const face = { body, display, front, frame: frame.colour, aspect: 1.32, unlock };
  switch (unlock) {
    case 'rear':
      return <BackPicture {...{ body, back, camera, unlock }} view="top" aspect={1.32} />;
    case 'side':
      return <EdgePicture {...edgeOf(design)} side="right" at="power" span={26} tall finger />;
    case 'pin':
      return <FrontPicture {...face} crop="bottom" mark="code" />;
    case 'home': {
      const button: FrontButton = front.button === 'pill' ? 'pill' : 'round';
      const { bezelBottom } = withButton(design, button).display;
      return <FrontPicture {...face} {...{ button, bezelBottom }} crop="bottom" mark="finger" />;
    }
    case 'underScreen':
      return <FrontPicture {...face} crop="bottom" mark="finger" />;
    default:
      return <FrontPicture {...face} mark={unlock === 'face' ? 'face' : 'both'} />;
  }
}
