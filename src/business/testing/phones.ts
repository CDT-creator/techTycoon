/** Helpers for the tests of the business: phones and luck. `play.ts` has the players. */
import { catalog, choices } from '../../design/catalog';
import { settle } from '../../design/templates/settle';
import { klasses, template } from '../../design/templates';
import type { PhoneDesign } from '../../design/types';
import { factsOf, stopsOf } from '../../design/worked';
import { FIRST_YEAR, YEARS } from '../../design/years';

/** The same numbers every time, so a failure can be looked at again. */
export function dice(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}
type Roll = () => number;
export const pick = <T>(list: readonly T[], roll: Roll): T =>
  list[Math.floor(roll() * list.length)]!;

export const signed = (design: PhoneDesign, id = design.id): PhoneDesign => ({
  ...design,
  id,
  stage: 'locked',
});
export const middle = (year = FIRST_YEAR) =>
  signed({ ...template(year, 'middle'), aim: 'everyday' });

/** A phone that can be built, a good way off from the class it began as. */
export function anyPhone(roll: Roll, year = pick(YEARS, roll), changes = 6): PhoneDesign {
  let phone = signed(template(year, pick(klasses, roll)), `any-${Math.floor(roll() * 1e9)}`);
  phone.aim = pick(['students', 'everyday', 'creators', 'power', 'business'] as const, roll);
  const sold = <T extends { year: number }>(list: readonly T[]) =>
    pick(
      list.filter((o) => o.year <= year),
      roll,
    );
  const set = <
    K extends
      'inside' | 'display' | 'body' | 'back' | 'frame' | 'details' | 'front' | 'box' | 'camera',
  >(
    group: K,
    values: Partial<PhoneDesign[K]>,
  ): PhoneDesign => ({ ...phone, [group]: { ...phone[group], ...values } });
  const ways: (() => PhoneDesign)[] = [
    () => set('inside', { chip: sold(catalog.chips).id }),
    () => set('inside', { cooling: sold(catalog.coolings).id }),
    () => set('inside', { modem: sold(catalog.modems).id }),
    () => set('inside', { battery: Math.round((phone.inside.battery * (0.6 + roll())) / 50) * 50 }),
    () => set('inside', { ram: sold(catalog.ram).value, storage: sold(catalog.storage).value }),
    () => set('inside', { water: sold(choices.water).id as PhoneDesign['inside']['water'] }),
    () => set('inside', { unlock: sold(choices.unlock).id as PhoneDesign['inside']['unlock'] }),
    () => set('inside', { nfc: roll() < 0.5, infrared: roll() < 0.3 }),
    () => {
      const panel = sold(catalog.panels);
      const brightness = Math.min(panel.maxBrightness, phone.display.brightness);
      return set('display', { panel: panel.id, refresh: 60, brightness, curve: 0 });
    },
    () => set('display', { resolution: sold(catalog.resolutions).id }),
    () =>
      set('body', { thickness: Number((phone.body.thickness * (0.85 + roll() * 0.4)).toFixed(1)) }),
    () => set('body', { width: phone.body.width + Math.round(roll() * 10 - 5) }),
    () => {
      const back = sold(catalog.backs);
      return set('back', {
        material: back.id,
        finish: pick(back.finishes, roll),
        colour: back.colours[0]!,
      });
    },
    () => {
      const frame = sold(catalog.frames);
      return set('frame', { material: frame.id, finish: pick(frame.finishes, roll) });
    },
    () => set('details', { stylus: roll() < 0.3, headphone: roll() < 0.5 }),
    () => set('front', { button: sold(choices.frontButton).id as PhoneDesign['front']['button'] }),
    () => set('box', { ribbon: roll() < 0.5, contents: roll() < 0.3 ? [] : phone.box.contents }),
    () =>
      set('camera', {
        lenses: [sold(catalog.lenses.filter((l) => l.type === 'wide')).id],
        arrangement: 'single',
      }),
  ];
  for (let i = 0; i < changes; i++) {
    const next = settle(phone, pick(ways, roll)());
    if (!stopsOf(next).length && factsOf(next).fits) phone = next;
  }
  return phone;
}

/** A seed with the luck a test needs. */
export function seedWhere(lucky: (seed: number) => boolean): number {
  for (let seed = 1; seed < 20_000; seed++) if (lucky(seed)) return seed;
  throw new Error('No such luck');
}
