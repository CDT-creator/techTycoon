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
  simple: 'chip',
  pages: [
    { id: 'chip', label: 'Chip', focus: 'chip', Page: ChipPage },
    { id: 'memory', label: 'Memory', focus: 'memory', Page: MemoryPage },
    { id: 'cooling', label: 'Cooling', focus: 'cooling', Page: CoolingPage },
    { id: 'radio', label: 'Radio', focus: 'radio', Page: RadioPage },
  ],
};
