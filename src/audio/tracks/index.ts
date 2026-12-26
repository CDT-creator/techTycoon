import type { Track } from '../score';
import { clearDesk } from './clearDesk';
import { courtyard } from './courtyard';
import { lampOn } from './lampOn';
import { nightBus } from './nightBus';
import { saturday } from './saturday';
import { twoSugars } from './twoSugars';
import { warmSolder } from './warmSolder';

/** Every tune in the game, in the order they are first heard. */
export const tracks: readonly Track[] = [
  warmSolder,
  saturday,
  clearDesk,
  courtyard,
  nightBus,
  twoSugars,
  lampOn,
];
