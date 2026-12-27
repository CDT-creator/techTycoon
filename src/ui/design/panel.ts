import type { PhoneDesign } from '../../design/types';
import type { Focus } from '../../three/phone/model';

/** What every section of the designer is given. */
export interface PanelProps {
  design: PhoneDesign;
  edit: EditPhone;
  /** Turn the camera to a part of the phone. */
  look(focus: Focus): void;
}

/**
 * `group` joins quick changes to the same thing into one undo step. `note` is a
 * plain past-tense sentence for the recap, such as "Gave Model One a walnut back".
 */
export type EditPhone = (
  change: (d: PhoneDesign) => PhoneDesign,
  group: string,
  note?: string,
) => void;

type Section = {
  [K in keyof PhoneDesign]-?: PhoneDesign[K] extends object ? K : never;
}[keyof PhoneDesign];

/** Change some fields of one section: `patch('body', { width: 74 })`. */
export function patch<K extends Section>(section: K, fields: Partial<PhoneDesign[K]>) {
  return (d: PhoneDesign): PhoneDesign => ({ ...d, [section]: { ...d[section], ...fields } });
}
