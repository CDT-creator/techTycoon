import { Trash2 } from 'lucide-react';
import { useMemo, useRef } from 'react';
import { boxOf } from '../../../app/turn';
import { sound } from '../../../audio';
import { catalog, pick, pricedIn } from '../../../design/catalog';
import type { Lens } from '../../../design/catalog/types';
import { newestFirst } from '../../../design/days';
import type { PhoneDesign } from '../../../design/types';
import { factsOf } from '../../design/figures';
import { SamplePicture } from '../../design/pictures/parts';
import { useUnits } from '../../design/units';
import { ChipRow } from '../../kit';
import { calmMotion } from '../../kit/shared';
import { Family } from '../Family';
import type { StationProps } from '../station';
import { offered } from './offers';
import {
  bestOfKind,
  inTenths,
  type Kind,
  KINDS,
  kindsInOrder,
  lensRoom,
  marksOf,
  mayHavePair,
  moved,
  oneMore,
  tooDeep,
  useOptics,
  withLenses,
} from './opticsRules';
import { LensSlots } from './opticsSlots';
import { TimeOfDay, Tool } from './opticsTools';

/** The lenses of the phone, and every lens there is with a picture taken through it. */
export function LensesPage({ design, edit, look }: StationProps) {
  const { back, camera, name } = design;
  const { night } = useOptics();
  const lenses = useMemo(
    () => camera.lenses.map((id) => pick(catalog.lenses, id)),
    [camera.lenses],
  );
  const at = Math.min(
    useOptics((s) => s.at),
    lenses.length - 1,
  );
  const lens = lenses[at]!;
  const room = lensRoom(factsOf(design));

  const change = (list: string[], group: string, note: string) => {
    sound('pick');
    edit((d) => withLenses(d, list), `camera.${group}`, note);
    look('camera');
  };
  const add = () => {
    const more = oneMore(design);
    change(more.lenses, 'add', more.note);
    useOptics.setState({ at: lenses.length });
  };
  const remove = () => {
    const left = camera.lenses.filter((_, i) => i !== at);
    change(left, 'remove', `Took a lens off ${name}`);
    useOptics.setState({ at: Math.max(0, at - 1) });
  };
  const move = (from: number, to: number) => {
    change(moved(camera.lenses, from, to), 'order', `Moved the lenses of ${name} around`);
    useOptics.setState({ at: to });
  };
  return (
    <div className="optics-lenses">
      {mayHavePair(design) && (
        <LensSlots
          lenses={lenses}
          at={at}
          plate={
            camera.housing === 'none' || camera.housing === 'islands' ? back.colour : camera.colour
          }
          ring={camera.ring}
          onOpen={(i) => {
            sound('tap');
            useOptics.setState({ at: i });
            look('camera');
          }}
          onAdd={add}
          onMove={move}
        />
      )}
      <Catalogue
        lens={lens}
        at={at}
        room={room}
        night={night}
        design={design}
        pair={mayHavePair(design)}
        onRemove={lenses.length > 1 ? remove : undefined}
        onUse={(next) =>
          change(
            camera.lenses.map((id, i) => (i === at ? next.id : id)),
            `lens${at}`,
            `Gave ${name} the ${next.name} camera`,
          )
        }
      />
    </div>
  );
}

interface CatalogueProps {
  lens: Lens;
  at: number;
  room: number;
  night: boolean;
  design: PhoneDesign;
  /** Whether there can be another lens at all. */
  pair: boolean;
  onRemove?(): void;
  onUse(lens: Lens): void;
}

function Catalogue({ lens, room, night, design, pair, onRemove, onUse }: CatalogueProps) {
  const { year } = design;
  const { thick } = useUnits();
  const list = useRef<HTMLDivElement>(null);
  const options = useMemo(
    () =>
      pricedIn(catalog.lenses, year).toSorted(
        (a, b) => kindsInOrder.indexOf(a.type) - kindsInOrder.indexOf(b.type) || newestFirst(a, b),
      ),
    [year],
  );
  /** Kinds with something to choose, in the order they stand in the list. */
  const kinds = useMemo(() => {
    const sold = offered(options, design, lens.id);
    return kindsInOrder.filter((k) => sold.some((o) => o.type === k));
  }, [options, design, lens.id]);
  const jump = (kind: Kind) => {
    sound('tick');
    const section = list.current!.querySelectorAll('.k-options-section')[kinds.indexOf(kind)]!;
    const panel = list.current!.closest('.lab-side-body')!;
    const tools = list.current!.querySelector<HTMLElement>('.optics-tools')!;
    // By then the tools have come to rest along the top of the panel.
    const by = boxOf(section).top - boxOf(panel).top - tools.offsetHeight - 6;
    panel.scrollBy({ top: by, behavior: calmMotion() ? 'instant' : 'smooth' });
  };
  return (
    <div ref={list} className="optics-catalogue">
      <div className="optics-tools" data-alone={!pair || undefined}>
        {!pair ? null : kinds.length > 1 ? (
          <ChipRow
            label="Jump to a kind of lens"
            options={kinds.map((id) => ({ id, label: KINDS[id].plural }))}
            value={lens.type}
            onChange={jump}
          />
        ) : (
          <h3>What each one sees</h3>
        )}
        <TimeOfDay />
        {pair && <Tool label="Remove this lens" word="Remove" icon={Trash2} onClick={onRemove} />}
      </div>
      <Family
        label="Lens"
        options={options}
        value={lens.id}
        shelves={design}
        section={(l) => KINDS[l.type].plural}
        facts={(l) => {
          const { day, night } = marksOf(l.quality, bestOfKind(l.type, design));
          return [
            `By day ${inTenths(day)}`,
            `At night ${inTenths(night)}`,
            '10 is the best on sale',
            `${thick(l.depth)} deep`,
          ];
        }}
        trouble={(l) => {
          const over = tooDeep(l, room);
          return over
            ? `${thick(over)} too deep. It needs a taller bump or a thicker body.`
            : undefined;
        }}
        onPick={(l) => l.id !== lens.id && onUse(l)}
        fill
        picture={(l) => <SamplePicture lens={l} night={night} loupe />}
      />
    </div>
  );
}
