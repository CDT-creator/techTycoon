import { ArrowRight, NotebookText, Package, Plus, Scale, Settings } from 'lucide-react';
import { type CSSProperties, useMemo, useRef } from 'react';
import { useAppSize } from '../../../app/turn';
import { sound, type SoundName } from '../../../audio';
import type { PhoneDesign } from '../../../design/types';
import { type Screen, useGame } from '../../../state/store';
import { fit, type View } from '../../../three/studio';
import { Icon } from '../../kit';
import { useRoom } from '../../lab/Backroom';
import { usePhoneModel, useTap } from '../../usePhone';
import { NowPlaying } from '../NowPlaying';
import { HoldPhotos } from '../Photo';
import { offerNewPhone, putOnBench, useHome } from '../starting';
import { useAir } from '../useAir';
import { useTurntable } from '../useTurntable';
import './garage.css';
import { Hello } from './Hello';
import { placesIn } from './place';
import { floorShadow } from './shadow';
import { Shelf } from './Shelf';
import { Sign } from './Sign';
import { Tag } from './Tag';

/** Tall enough for every phone, and a small one still looks small. */
const inView = (tall: number) => 7 + tall * 0.6;

function benchView({ body }: PhoneDesign): View {
  const tall = body.height / 10;
  const seen = inView(tall);
  return {
    yaw: -0.46,
    pitch: 0.09,
    distance: fit(0, seen),
    aspect: 0.5,
    x: 0,
    // Its foot at the bottom of the space it has, which ends on the bench.
    y: (seen - tall) / 2,
  };
}

const go = (screen: Screen, noise: SoundName = 'open') => {
  sound(noise);
  useGame.getState().go(screen);
};

/** Home: the garage at night, with the phone you are working on under the lamp. */
export function Garage() {
  const company = useGame((s) => s.company);
  const designs = useGame((s) => s.designs);
  const chosen = useHome((s) => s.bench);
  const onBench = useMemo(
    () =>
      designs.find((d) => d.id === chosen) ??
      designs.toSorted((a, b) => b.updatedAt - a.updatedAt)[0],
    [designs, chosen],
  );
  const others = useMemo(
    () => designs.filter((d) => d !== onBench).toSorted((a, b) => b.createdAt - a.createdAt),
    [designs, onBench],
  );
  const size = useAppSize();
  const places = useMemo(() => placesIn(size), [size]);

  useRoom('garage');
  const air = useRef<HTMLDivElement>(null);
  useAir(air);
  const model = usePhoneModel(onBench);
  const rested = useTurntable(model, onBench ? benchView(onBench) : null, {
    floor: onBench && (() => floorShadow(onBench.body)),
  });
  useTap(air, onBench ? () => go({ name: 'design', id: onBench.id }) : null);

  const take = (design: PhoneDesign) => {
    sound('pick');
    putOnBench(design.id);
  };
  const offer = () => {
    sound('open');
    offerNewPhone();
  };
  const style = {
    '--foot-x': `${places.foot.x}px`,
    '--foot-y': `${places.foot.y}px`,
  } as CSSProperties;
  return (
    <div className="garage" style={style}>
      <Hello last={onBench} />
      <div ref={air} className="garage-air" />
      <HoldPhotos value={!!onBench && !rested}>
        <Shelf designs={others} company={company} place={places.shelf} onTake={take} />
      </HoldPhotos>
      {onBench ? (
        <OnBench key={onBench.id} design={onBench} />
      ) : (
        <button type="button" className="garage-chalk" onClick={offer}>
          Your first phone goes here
        </button>
      )}
      {company && <Sign company={company} />}
      <button
        type="button"
        className="garage-settings"
        onClick={() => go({ name: 'settings' }, 'tap')}
      >
        <Icon of={Settings} size={20} />
        Settings
      </button>
      <NowPlaying />
      <div className="garage-go">
        {onBench ? (
          <>
            <button type="button" onClick={offer}>
              <Icon of={Plus} size={20} />
              New phone
            </button>
            <Onward
              small={onBench.stage === 'locked' ? 'Open again' : 'Carry on with'}
              large={onBench.name}
              onClick={() => go({ name: 'design', id: onBench.id })}
            />
          </>
        ) : (
          <Onward small="Start with" large="Your first phone" onClick={offer} />
        )}
      </div>
    </div>
  );
}

/** The one large button: on to the lab. */
function Onward(p: { small: string; large: string; onClick(): void }) {
  return (
    <button type="button" data-main onClick={p.onClick}>
      <span>
        {p.small} <b>{p.large}</b>
      </span>
      <Icon of={ArrowRight} size={22} />
    </button>
  );
}

/** The label beside the phone, and the other things to do with it. */
function OnBench({ design }: { design: PhoneDesign }) {
  const { id, name } = design;
  return (
    <>
      <div className="garage-label">
        <Tag design={design} />
      </div>
      <div className="garage-keys" role="group" aria-label={name}>
        <button type="button" onClick={() => go({ name: 'device', id })}>
          <Icon of={NotebookText} size={20} />
          Its page
        </button>
        <button type="button" onClick={() => go({ name: 'box', id })}>
          <Icon of={Package} size={20} />
          Its box
        </button>
        <button type="button" onClick={() => go({ name: 'compare', ids: [id] })}>
          <Icon of={Scale} size={20} />
          Compare
        </button>
      </div>
    </>
  );
}
