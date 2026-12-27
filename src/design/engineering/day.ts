import type { Facts } from './measure';
import { addUp } from './rounding';
import { VOLTS } from './typical';

/** One thing that empties the battery. */
export interface Drinker {
  id: 'screen' | 'chip' | 'radio' | 'rest';
  label: string;
  watts: number;
  /** Of the whole, in hundredths that add up to 1, so that every page writes the same per cent. */
  share: number;
}
const LABELS: Record<Drinker['id'], string> = {
  screen: 'Screen',
  chip: 'Chip',
  radio: 'Radio',
  rest: 'Touch, sound and sensors',
};

/** Where the battery goes, the thirstiest first. */
export function drinkersOf({ drains }: Facts): Drinker[] {
  const all = drains.screen + drains.chip + drains.radio + drains.rest;
  const ids = Object.keys(LABELS) as Drinker['id'][];
  const shares = addUp(
    ids.map((id) => drains[id] / all),
    0.01,
  );
  return ids
    .map((id, i) => ({ id, label: LABELS[id], watts: drains[id], share: shares[i]! }))
    .sort((a, b) => b.watts - a.watts);
}

/** Minutes from empty to full. The last fifth goes in slowly, so it takes longer than the watts say. */
export const minutesToFill = (mAh: number, watts: number) =>
  (2.2 * 60 * mAh * VOLTS) / 1000 / watts;

/** People take the phone off the charger at seven and put it down at eleven. */
const MORNING = 7;
const AWAKE = 16;
/** Share of a day's use that is lost in a night, while the phone only waits for a call. */
const NIGHT = 0.08;
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** The moment a full battery is empty, for a phone unplugged at seven on a Monday. */
export interface Flat {
  /** 0 on the first day. */
  day: number;
  /** 0 to 24. */
  hour: number;
  /** "9pm on Monday" or "noon on Tuesday". */
  text: string;
}
export function flatAt(days: number): Flat {
  const nights = Math.floor(days / (1 + NIGHT));
  const left = Math.min(1, days - nights * (1 + NIGHT));
  const at = MORNING + left * AWAKE;
  const hour = Math.round(at);
  const clock = hour === 12 ? 'noon' : hour > 12 ? `${hour - 12}pm` : `${hour}am`;
  const day = DAYS[nights];
  return { day: nights, hour: at, text: day ? `${clock} on ${day}` : 'the week after' };
}
