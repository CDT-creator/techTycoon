import type { Station } from '../station';
import { mayGoWithoutCable } from './offers';
import { BatteryPage } from './powerBattery';
import { ChargingPage } from './powerCharging';
import { PortFamily } from './powerPort';

/** The teal charging room, where the phone lies open. */
export const power: Station = {
  id: 'power',
  simple: 'inside',
  pages: [
    { id: 'battery', label: 'Battery', focus: 'inside', Page: BatteryPage },
    { id: 'charging', label: 'Charging', focus: 'bottom', Page: ChargingPage },
    {
      id: 'port',
      label: 'Port',
      focus: 'bottom',
      open: { if: mayGoWithoutCable, else: 'charging' },
      Page: PortFamily,
    },
  ],
};
