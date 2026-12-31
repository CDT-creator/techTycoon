import type { Bug } from '../../../business';
import type { PhoneModel } from '../../../three/phone/model';
import type { Pin } from './Pins';

const TONES = { 1: undefined, 2: 'warn', 3: 'bad' } as const;

interface TagsProps {
  bugs: readonly Bug[];
  /** Those that have not got their tag yet. A place is kept for it from the start. */
  toCome: readonly Bug[];
  /** Those that the player has found, and that are mended already. */
  own: readonly Bug[];
  chosen: Bug | null;
  model: PhoneModel;
  onPick(bug: Bug): void;
}

/** Bugs by their names, each on a line to its part. A tap turns the phone to it. */
export const tagsFor = ({ bugs, toCome, own, chosen, model, onPick }: TagsProps): Pin[] =>
  bugs.map((bug, i) => ({
    id: bug.id,
    // Inside the phone the part itself has a mark, wherever it is on its way to.
    at: () => (bug === chosen && model.markedPlace()) || model.placeOf(bug, sameBefore(bugs, i)),
    toCome: toCome.includes(bug),
    tone: own.includes(bug) ? 'good' : TONES[bug.grave],
    label: (
      <button
        type="button"
        className="bug-tag"
        aria-pressed={bug === chosen}
        onClick={() => onPick(bug)}
      >
        {bug.name}
      </button>
    ),
  }));

/** How many before this one belong to the same page, so that their lines end in different places. */
const sameBefore = (bugs: readonly Bug[], i: number) =>
  bugs.slice(0, i).filter(({ bench, page }) => bench === bugs[i]!.bench && page === bugs[i]!.page)
    .length;
