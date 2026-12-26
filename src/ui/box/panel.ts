import type { BoxDesign, PhoneDesign } from '../../design/types';
import type { Spot } from './useBoxCamera';

/** What every section of the packaging studio is given. */
export interface BoxPanelProps {
  design: PhoneDesign;
  edit: EditBox;
  /** Turn the camera to a part of the box, opening or shutting it to get there. */
  look(spot: Spot): void;
  /** Shut the box and open it again, to show how it works. */
  demonstrate(): void;
}

/**
 * Change some fields of the box. `group` joins quick changes to the same thing into
 * one undo step. `note` is a plain past-tense sentence for the recap.
 */
export type EditBox = (fields: Partial<BoxDesign>, group: string, note?: string) => void;
