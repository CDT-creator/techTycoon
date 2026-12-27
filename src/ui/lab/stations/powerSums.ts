import { type Facts, limits } from '../../../design/engineering';

/** The largest battery that goes in, in whole steps. Never less than the smallest there is. */
export function largestBattery({ batteryRoom }: Pick<Facts, 'batteryRoom'>): number {
  const { min, max, step } = limits.battery;
  return Math.min(max, Math.max(min, Math.floor((batteryRoom - 10) / step) * step));
}

/** The same sum engineering uses: a battery fills slower as it gets full. */
export const minutesToFill = (mAh: number, watts: number) => (2.2 * 60 * mAh * 3.82) / 1000 / watts;

/** Share of the battery filled after half an hour. The first half goes in fastest. */
export const halfAnHour = (mAh: number, watts: number) =>
  watts ? 1 - Math.max(0, 1 - 30 / minutesToFill(mAh, watts)) ** 1.7 : 0;
