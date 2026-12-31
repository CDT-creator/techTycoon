import type { StationId } from '../../design/stations';
import type { PhoneDesign } from '../../design/types';
import { factsOf } from '../../design/worked';
import { luck, shuffled } from '../luck';
import type { TroubleId } from '../work/troubles/kinds';
import type { Bug, BugRow } from './bug';
import { features } from './features';
import { inside } from './inside';
import { sight } from './sight';
import { system } from './system';

export type { Bug, Grave } from './bug';

export const bugRows: BugRow[] = [...sight, ...inside, ...features, ...system];
const rowBy = new Map(bugRows.map((row) => [row[0], row]));

function inWords([id, place, grave, name, text, when]: BugRow, design: PhoneDesign): Bug {
  const [bench, page] = place.split('/') as [StationId, string];
  const says = typeof text === 'string' ? text : text(factsOf(design));
  return { id, name, text: says, grave, bench, page, own: !!when };
}

/** Bugs by id, as they are in this phone, the worst first. */
export const bugsIn = (ids: readonly string[], design: PhoneDesign): Bug[] =>
  ids
    .flatMap((id) => {
      const row = rowBy.get(id);
      return row ? [inWords(row, design)] : [];
    })
    .sort((a, b) => b.grave - a.grave);
export const isBug = (id: string) => rowBy.has(id);

/** What a phone has because of a choice breaks more often than what every phone has. */
const OWN = 3;

/** Every bug this phone could have, and how much likelier than an ordinary one it is. */
export function chancesOf(design: PhoneDesign): { id: string; weight: number }[] {
  const f = factsOf(design);
  return bugRows
    .filter(([, , , , , when]) => !when || when(f))
    .map((row) => ({ id: row[0], weight: row[5] ? OWN : 1 }));
}

/** Those of a list that this phone can still have. A trackball that is gone rolls on no more. */
export function stillIn(ids: readonly string[], design: PhoneDesign): string[] {
  const possible = new Set(chancesOf(design).map(({ id }) => id));
  return ids.filter((id) => possible.has(id));
}

/** Bugs that would tell the story of a trouble of the prototype once more. */
const TOLD: Partial<Record<TroubleId, readonly string[]>> = {
  signal: ['liftDrop', 'handSignal', 'networkFlaps'],
  lens: ['steadyTick', 'focusHunt', 'irisSticks'],
  light: ['sunDim', 'autoBright'],
  heat: ['warmSlow', 'hotDownload'],
  hours: ['suddenOff', 'coreAwake'],
};

/** So many bugs for this phone, in the order in which they are found. */
export function drawBugs(
  design: PhoneDesign,
  seed: number,
  count: number,
  trouble?: TroubleId,
): string[] {
  const roll = ({ id }: { id: string }) => luck(seed, design.id, 'bug', id);
  const told = (trouble && TOLD[trouble]) ?? [];
  const possible = chancesOf(design).filter(({ id }) => !told.includes(id));
  return shuffled(possible, roll, ({ weight }) => weight)
    .slice(0, count)
    .map(({ id }) => id);
}
