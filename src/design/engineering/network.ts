import type { Modem } from '../catalog/types';
import type { Facts } from './measure';

/** Reaches a satellite where there is no mast. Dear, rare, and never what anybody expects. */
export const satellite = ({ id }: Modem) => /atellite/.test(id);

/** How a radio compares with what the shops of its year advertise, whose generation is `usual`. */
export function networkOf(modem: Modem, usual: number): 'ahead' | 'expected' | 'behind' | 'slow' {
  const reach = modem.generation - usual;
  if (reach >= 0.25 || (satellite(modem) && reach >= 0)) return 'ahead';
  if (reach >= -0.6) return 'expected';
  return reach >= -1.2 ? 'behind' : 'slow';
}

/** Share of the signal that gets out of the body, 0 to 1. */
export const signalOf = ({ back, frame, d }: Facts) =>
  1 - (1 - back.radio) * 0.5 - (frame.radio < 0.5 ? (d.details.antennaLines ? 0.05 : 0.3) : 0);
