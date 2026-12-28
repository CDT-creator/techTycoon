import { catalog } from '../../../design/catalog';
import { isOut } from '../../../design/days';
import { type Facts, limits, minutesToFill, PORT_WATTS } from '../../../design/engineering';
import type { PhoneDesign, Port } from '../../../design/types';

/** The largest battery that goes in, in whole steps. Never less than the smallest there is. */
export function largestBattery({ batteryRoom }: Pick<Facts, 'batteryRoom'>): number {
  const { min, max, step } = limits.battery;
  return Math.min(max, Math.max(min, Math.floor((batteryRoom - 10) / step) * step));
}

/** Share of the battery filled after half an hour. The first half goes in fastest. */
export const halfAnHour = (mAh: number, watts: number) =>
  watts ? 1 - Math.max(0, 1 - 30 / minutesToFill(mAh, watts)) ** 1.7 : 0;

/** Another port. Watts it cannot carry are turned down to the most it can. */
export const withPort =
  (port: Port) =>
  (d: PhoneDesign): PhoneDesign => {
    const most = PORT_WATTS[port];
    const steps = catalog.charge.filter((a) => isOut(a, d) && a.value <= most);
    const charge =
      port === 'none' || d.inside.charge <= most
        ? d.inside.charge
        : Math.max(...steps.map((a) => a.value));
    return { ...d, details: { ...d.details, port }, inside: { ...d.inside, charge } };
  };
