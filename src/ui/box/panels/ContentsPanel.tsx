import { memo, useMemo } from 'react';
import { sound } from '../../../audio';
import { catalog, pick } from '../../../design/catalog';
import type { BoxItem } from '../../../design/catalog/types';
import { isOut } from '../../../design/days';
import type { PhoneDesign } from '../../../design/types';
import { useGame } from '../../../state/store';
import { figuresOf } from '../../design/figures';
import { money, OptionGrid, SectionHeading } from '../../kit';
import { toggleItem } from '../expected';
import { showWeight } from '../facts';
import type { BoxPanelProps } from '../panel';
import { ThingPhoto } from '../pictures/pictures';
import { Expected } from './Expected';
import { Notices } from './Notices';

const SHELVES: [title: string, ids: string[]][] = [
  ['Power', ['cable', 'cableBraided', 'charger', 'chargerFast', 'chargerDesk']],
  ['Sound', ['earphones', 'earbuds', 'adapter']],
  ['Protection', ['caseClear', 'caseLeather', 'screenFilm', 'strap', 'cloth']],
  ['Paper', ['guide', 'letter', 'stickers', 'postcards', 'poster']],
  ['Extras', ['simPin', 'memoryCard', 'stand', 'pin', 'toteBag']],
];
const shelfOf = ({ id }: BoxItem) => SHELVES.find(([, ids]) => ids.includes(id))?.[0] ?? 'Extras';
/** The catalogue in shelf order, so the headings come out in this order too. */
const items = [...catalog.boxItems].sort((a, b) => {
  const place = (item: BoxItem) => SHELVES.findIndex(([title]) => title === shelfOf(item));
  return place(a) - place(b);
});

const REASONS: Record<string, string> = {
  'The box is too small for what is in it': 'Too big for this box',
  'Something in the box does not fit this phone': 'No use with this phone',
};
/** Why things would not work in this box, found by asking the engineering about each one. */
function misfits(d: PhoneDesign): Record<string, string> {
  const found: Record<string, string> = {};
  for (const item of catalog.boxItems) {
    if (!isOut(item, d)) continue;
    const { id } = item;
    const alone = figuresOf({ ...d, box: { ...d.box, contents: [id] } });
    const reason = alone.problems.find((p) => p.title in REASONS);
    if (reason) found[id] = REASONS[reason.title]!;
  }
  return found;
}

/** Everything that comes with the phone, as a list to tick. */
export const ContentsPanel = memo(function ContentsPanel(p: BoxPanelProps) {
  const { design, edit, look } = p;
  const units = useGame((s) => s.settings.units);
  const { box, name, year, day } = design;
  const { contents } = box;
  const reasons = useMemo(
    () => misfits(design),
    // Each thing is tried by itself, so what else is in the box makes no difference.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [design.id, year, day, box.style, box.room],
  );
  const chosen = contents.map((id) => pick(catalog.boxItems, id));
  const sum = (part: 'cost' | 'weight') => chosen.reduce((total, item) => total + item[part], 0);
  const change = (id: string) => {
    const next = toggleItem(contents, id);
    const added = next.includes(id);
    const item = pick(catalog.boxItems, id).name.toLowerCase().replace('sim', 'SIM');
    sound(added ? 'pick' : 'tap');
    const note = added
      ? `Put the ${item} in the box with ${name}`
      : `Took the ${item} out of the ${name} box`;
    edit({ contents: next }, 'contents', note);
    look('contents');
  };
  return (
    <>
      <Notices design={design} />
      <Expected design={design} onAdd={change} />
      <section className="design-stack">
        <SectionHeading
          title="In the box"
          hint="The phone goes in for nothing. The rest is up to you."
        />
        <p className="box-total" role="status">
          <span>{contents.length ? `${contents.length} with the phone` : 'Only the phone'}</span>
          <span className="figure">{money(sum('cost'))}</span>
          <span className="figure">{showWeight(sum('weight'), units)}</span>
        </p>
        <OptionGrid
          label="Things in the box"
          options={items}
          value={contents}
          shelves={design}
          section={shelfOf}
          disabled={(o) => (contents.includes(o.id) ? undefined : reasons[o.id])}
          figure={(o) => showWeight(o.weight, units)}
          picture={(o) => <ThingPhoto id={o.id} />}
          onChange={change}
        />
      </section>
    </>
  );
});
