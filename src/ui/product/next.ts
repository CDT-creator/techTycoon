import { sound } from '../../audio';
import { type Place, standingOf } from '../../business';
import { type StationId, stationBy } from '../../design/stations';
import { useGame } from '../../state/store';
import { toast } from '../kit';
import { leaveAt, setDepth, setPage, useLeft } from '../lab/depths';

/**
 * The phone that follows one that was sold: a copy that is still being drawn. There is one at a time, so
 * four lessons lead to four benches of the same phone and not to four phones.
 */
export function nextModel(id: string): string | null {
  const { designs, business, duplicate, bringUp, edit } = useGame.getState();
  const begun = designs.find((d) => d.after === id && standingOf(d, business) === 'draft');
  if (begun) return begun.id;
  const copy = duplicate(id);
  // A promise belongs to the phone it was made for. The next one has to earn its own.
  if (copy) edit(copy, (d) => ({ ...d, box: { ...d.box, claims: [] } }));
  // A year may have gone by since the first one was drawn.
  if (copy) bringUp(copy);
  return copy;
}

const nameOf = (id: string) => useGame.getState().designs.find((d) => d.id === id)?.name ?? '';

/** Where a thing is decided that no bench of the lab decides. */
const LATER: Partial<Record<Place['at'], string>> = {
  price: 'Its price is set on the way to the shops.',
  tests: 'The test lab asks again, once it is on the bench.',
  factory: 'What brings the fault is in the design.',
  order: 'How many to make is decided shortly before the launch.',
};

/** Opens the copy at the place where a cause can be put right. */
export function doBetter(id: string, place: Place) {
  const copy = nextModel(id);
  if (!copy) return;
  sound('open');
  const { go } = useGame.getState();
  if (place.at === 'box') {
    go({ name: 'box', id: copy });
    toast({ text: `This is the box of ${nameOf(copy)}.` });
    return;
  }
  if (place.at === 'lab') openBench(copy, place.bench, place.page);
  else go({ name: 'design', id: copy });
  toast({ text: LATER[place.at] ?? `This is ${nameOf(copy)}. ${nameOf(id)} stays as it was.` });
}

function openBench(id: string, bench: StationId, page?: string) {
  if (page) {
    setPage(bench, page);
    // The ready-made answers have no pages.
    if (useLeft.getState().depth[bench] === 'simple') setDepth(bench, 'detailed');
  }
  leaveAt(id, bench);
  useGame.getState().go({ name: 'design', id });
}

/** The place a lesson leads to, or nothing where it is decided on the way to the shops. */
export function placeText(place: Place): string {
  if (place.at === 'lab') return stationBy(place.bench).name;
  return place.at === 'box' ? 'Its box' : '';
}
