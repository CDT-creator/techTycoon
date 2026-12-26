import { ArrowRight, Scale, Settings } from 'lucide-react';
import { useMemo, useState } from 'react';
import { sound } from '../../audio';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { Button, Icon, IconButton } from '../kit';
import { useBackdrop, usePhoneModel } from '../usePhone';
import { blankPhone, LAST_YEAR } from './blank';
import { Mark } from './LogoPicker';
import { offerNewPhone } from './starting';
import { NowPlaying } from './NowPlaying';
import { HoldPhotos } from './Photo';
import { greet, ROOM } from './recap';
import { RecapDialog } from './RecapDialog';
import { NewSlot, Shelf } from './Shelf';
import { Stage } from './Stage';
import { useTurntable } from './useTurntable';

const byLatest = (a: PhoneDesign, b: PhoneDesign) => b.updatedAt - a.updatedAt;
const newest = (a: PhoneDesign, b: PhoneDesign) => b.createdAt - a.createdAt;

/** The latest phone on set, what you were doing, and everything you have made. */
export function Hub() {
  const company = useGame((s) => s.company);
  const designs = useGame((s) => s.designs);
  const go = useGame((s) => s.go);
  const [reading, setReading] = useState(false);

  const last = useMemo(() => designs.toSorted(byLatest)[0], [designs]);
  const shelf = useMemo(() => designs.toSorted(newest), [designs]);
  const hero = useMemo(() => last ?? blankPhone(LAST_YEAR), [last]);
  const model = usePhoneModel(hero);
  const rested = useTurntable(model, model && model.viewOf('whole'));
  useBackdrop(hero.backdrop);

  const hello = useGreeting(last);
  const offer = () => {
    sound('open');
    offerNewPhone();
  };
  const openPhone = (d: PhoneDesign) => {
    sound('open');
    go({ name: 'device', id: d.id });
  };

  return (
    <Stage
      label="Your phones"
      top={
        <div className="home-greet">
          <h1>{hello.title}</h1>
          <IconButton
            label="Settings"
            icon={Settings}
            onClick={() => {
              sound('tap');
              go({ name: 'settings' });
            }}
          />
          <p>
            {hello.text}{' '}
            {hello.groups.length > 0 && (
              <button type="button" aria-haspopup="dialog" onClick={() => setReading(true)}>
                See it all
              </button>
            )}
          </p>
        </div>
      }
      foot={
        <button
          type="button"
          className="home-cta"
          onClick={() => {
            if (!last) return offer();
            sound('open');
            return go({ name: 'design', id: last.id });
          }}
        >
          <span>{last ? `Carry on with ${last.name}` : 'Design your first phone'}</span>
          <Icon of={ArrowRight} />
        </button>
      }
    >
      <header className="home-sign">
        {company && <Mark logo={company.logo} name={company.name} size={28} />}
        <h2>{company?.name}</h2>
        {last && (
          <Button
            size="s"
            icon={Scale}
            onClick={() => {
              sound('tap');
              go({ name: 'compare', ids: [last.id] });
            }}
          >
            Compare
          </Button>
        )}
      </header>
      <HoldPhotos value={!rested}>
        <Shelf
          label="Your phones, newest first"
          designs={shelf}
          company={company}
          onOpen={openPhone}
          first={<NewSlot onClick={offer} />}
        />
      </HoldPhotos>
      <NowPlaying />
      <RecapDialog
        open={reading}
        groups={hello.groups}
        designs={designs}
        company={company}
        onOpen={openPhone}
        onClose={() => setReading(false)}
      />
    </Stage>
  );
}

function useGreeting(last: PhoneDesign | undefined) {
  const founder = useGame((s) => s.company?.founder ?? '');
  const diary = useGame((s) => s.diary);
  const designs = useGame((s) => s.designs);
  const previousVisit = useGame((s) => s.previousVisit);
  const room = innerHeight < 640 ? ROOM.short : ROOM.usual;
  return useMemo(
    () => greet({ founder, diary, designs, last, previousVisit, room }, Date.now()),
    [founder, diary, designs, last, previousVisit, room],
  );
}
