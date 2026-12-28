import type { StationId } from '../../design/stations';
import type { PhoneDesign } from '../../design/types';
import { factsOf } from '../../design/worked';
import { luck, shuffled } from '../luck';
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

/** So many bugs for this phone, in the order in which they are found. */
export function drawBugs(design: PhoneDesign, seed: number, count: number): string[] {
  const f = factsOf(design);
  const can = bugRows.filter(([, , , , , when]) => !when || when(f));
  const roll = ([id]: BugRow) => luck(seed, design.id, 'bug', id);
  return shuffled(can, roll, (row) => (row[5] ? OWN : 1))
    .slice(0, count)
    .map(([id]) => id);
}
