import type { Modem } from '../catalog/types';

/** Reaches a satellite where there is no mast. Dear, rare, and never what anybody expects. */
export const satellite = ({ id }: Modem) => /atellite/.test(id);

/** How a radio compares with what the shops of its year advertise, whose generation is `usual`. */
export function networkOf(modem: Modem, usual: number): 'ahead' | 'expected' | 'behind' | 'slow' {
  const reach = modem.generation - usual;
  if (reach >= 0.25 || (satellite(modem) && reach >= 0)) return 'ahead';
  if (reach >= -0.6) return 'expected';
  return reach >= -1.2 ? 'behind' : 'slow';
}
