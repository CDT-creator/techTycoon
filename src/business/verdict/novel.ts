import type { Arriving } from '../../design/days';
import type { Facts } from '../../design/engineering';
import { article, coolingName, inline, lensName } from '../../design/engineering/words';
import type { StationId } from '../../design/stations';
import type { PhoneDesign } from '../../design/types';
import { choice } from '../../design/engineering/parts';

/** A part that somebody could be first with, in the middle of a sentence: "a leather back". */
export interface Novelty {
  id: string;
  what: string;
  /** The day it arrived. */
  part: Arriving;
  bench: StationId;
}

const READER: Partial<Record<PhoneDesign['inside']['unlock'], string>> = {
  home: 'a fingerprint reader in the home button',
  rear: 'a fingerprint reader on the back',
  side: 'a fingerprint reader in the power key',
  underScreen: 'a fingerprint reader under the screen',
  face: 'a lock that knows a face',
  faceAndUnder: 'a lock that knows a face and a finger',
};
const DRY: Partial<Record<PhoneDesign['inside']['water'], string>> = {
  splash: 'a phone that does not mind rain',
  ip67: 'a phone that survives the sink',
  ip68: 'a phone that survives the pool',
};

/** Everything in a phone that buyers would notice, with the day it arrived. */
export function noveltiesIn(f: Facts): Novelty[] {
  const { d, chip, panel, glass, selfie, modem, cooling, back, frame, resolution } = f;
  const { unlock, water } = d.inside;
  const all: (Novelty | false)[] = [
    // Only the quickest chips make the news. The rest are bought by the reel.
    chip.tier === 'flagship' && {
      id: chip.id,
      what: `the ${chip.name}`,
      part: chip,
      bench: 'core',
    },
    {
      id: panel.id,
      what: `${article(inline(panel.name))} screen`,
      part: panel,
      bench: 'display',
    },
    {
      id: resolution.id,
      what: `a screen ${resolution.across} dots wide`,
      part: resolution,
      bench: 'display',
    },
    { id: glass.id, what: inline(glass.name), part: glass, bench: 'display' },
    ...f.lenses.map((l): Novelty => ({
      id: l.id,
      what: l.type === 'wide' ? `${article(inline(l.name))} camera` : article(lensName(l)),
      part: l,
      bench: 'optics',
    })),
    selfie.megapixels > 0 && {
      id: selfie.id,
      what: `${article(inline(selfie.name))} front camera`,
      part: selfie,
      bench: 'optics',
    },
    { id: modem.id, what: modem.name, part: modem, bench: 'core' },
    cooling.watts > 0 && {
      id: cooling.id,
      what: coolingName(cooling),
      part: cooling,
      bench: 'core',
    },
    {
      id: `back ${back.id}`,
      what: `a back of ${inline(back.name)}`,
      part: back,
      bench: 'materials',
    },
    {
      id: `frame ${frame.id}`,
      what: `a frame of ${inline(frame.name)}`,
      part: frame,
      bench: 'materials',
    },
    unlock in READER && {
      id: unlock,
      what: READER[unlock]!,
      part: choice('unlock', unlock),
      bench: 'features',
    },
    water in DRY && {
      id: water,
      what: DRY[water]!,
      part: choice('water', water),
      bench: 'features',
    },
  ];
  return all.filter((n) => n !== false);
}
