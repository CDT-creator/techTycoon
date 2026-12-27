import '../../design/parts.css';
import type { Station } from '../station';
import './core.css';
import { ChipPage } from './coreChip';
import { CoolingPage } from './coreCooling';
import { MemoryPage } from './coreMemory';
import { RadioPage } from './coreRadio';

/** The amber clean room, where the phone stands pulled apart. */
export const core: Station = {
  id: 'core',
  pages: [
    { id: 'chip', label: 'Chip', focus: 'inside', Page: ChipPage },
    { id: 'memory', label: 'Memory', focus: 'inside', Page: MemoryPage },
    { id: 'cooling', label: 'Cooling', focus: 'inside', Page: CoolingPage },
    { id: 'radio', label: 'Radio', focus: 'inside', Page: RadioPage },
  ],
};
