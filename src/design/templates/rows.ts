import { catalog, type ChoiceGroup } from '../catalog';
import type { Amount } from '../catalog/types';
import { type Arriving, isOut, type Shelves } from '../days';
import { amount, choice, find } from '../engineering/parts';
import type { PhoneDesign } from '../types';
import { at, type Klass, type Since, usual } from './usual';

type Row = keyof typeof usual;
type Camera = PhoneDesign['camera'];
/** How the lenses stand on the back, as the table writes it. */
export type Stand = [Camera['arrangement'], Camera['housing'], Camera['place'], bump: number];

const part = (get: (id: string) => Arriving) => (id: unknown) => [get(id as string)];
const chosen = (group: ChoiceGroup) => part((id) => choice(group, id));
const step = (list: Amount[]) => (value: unknown) => [amount(list, value as number)];

/** The parts that a value of the table stands for. Rows without an entry are habits of a year. */
const NAMED: Partial<Record<Row, (value: unknown) => Arriving[]>> = {
  chip: part(find.chip),
  ram: step(catalog.ram),
  storage: step(catalog.storage),
  modem: part(find.modem),
  cooling: part(find.cooling),
  panel: part(find.panel),
  glass: part(find.glass),
  wide: part(find.lens),
  ultra: part(find.lens),
  tele: part(find.lens),
  selfie: part(find.selfie),
  flash: chosen('flash'),
  frame: part(find.frame),
  back: part(find.back),
  profile: chosen('profile'),
  button: chosen('frontButton'),
  cutout: chosen('cutout'),
  unlock: chosen('unlock'),
  port: chosen('port'),
  water: chosen('water'),
  speakers: chosen('speakers'),
  haptics: chosen('haptics'),
  sideKey: chosen('sideKey'),
  wireless: step(catalog.wireless),
  stand: (value) => {
    const [arrangement, housing] = value as Stand;
    return [choice('arrangement', arrangement), choice('housing', housing)];
  },
  contents: (value) => (value as string[]).map(find.boxItem),
};

/**
 * What a class uses by now, row by row of the table. The table holds ids that the types know under
 * narrower names, so say which one is meant.
 */
export function rowsOf(klass: Klass, shelves: Shelves) {
  return <T>(row: Row): T => {
    const steps: Since<unknown> = usual[row][klass];
    const parts = NAMED[row] ?? (() => []);
    return at(shelves.year, steps, (v) => parts(v).every((p) => isOut(p, shelves))) as T;
  };
}
