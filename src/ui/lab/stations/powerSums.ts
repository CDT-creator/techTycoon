import { catalog } from '../../../design/catalog';
import { type Facts, limits, PORT_WATTS } from '../../../design/engineering';
import type { PhoneDesign, Port } from '../../../design/types';

/** The largest battery that goes in, in whole steps. Never less than the smallest there is. */
export function largestBattery({ batteryRoom }: Pick<Facts, 'batteryRoom'>): number {
  const { min, max, step } = limits.battery;
  return Math.min(max, Math.max(min, Math.floor((batteryRoom - 10) / step) * step));
}

/** The same sum engineering uses: a battery fills slower as it gets full. */
export const minutesToFill = (mAh: number, watts: number) => (2.2 * 60 * mAh * 3.82) / 1000 / watts;

/** "25 minutes" or "1.5 hours", as a clock on the wall would say it. */
export const duration = (minutes: number) =>
  minutes < 100
    ? `${Math.max(5, Math.round(minutes / 5) * 5)} minutes`
    : `${(Math.round(minutes / 30) / 2).toFixed(1).replace('.0', '')} hours`;

/** Share of the battery filled after half an hour. The first half goes in fastest. */
export const halfAnHour = (mAh: number, watts: number) =>
  watts ? 1 - Math.max(0, 1 - 30 / minutesToFill(mAh, watts)) ** 1.7 : 0;

/** Another port. Watts it cannot carry are turned down to the most it can. */
export const withPort =
  (port: Port) =>
  (d: PhoneDesign): PhoneDesign => {
    const most = PORT_WATTS[port];
    const steps = catalog.charge.filter((a) => a.year <= d.year && a.value <= most);
    const charge =
      port === 'none' || d.inside.charge <= most
        ? d.inside.charge
        : Math.max(...steps.map((a) => a.value));
    return { ...d, details: { ...d.details, port }, inside: { ...d.inside, charge } };
  };
