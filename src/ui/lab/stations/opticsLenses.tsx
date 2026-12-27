import { Moon, Sun, Trash2 } from 'lucide-react';
import { useMemo, useRef } from 'react';
import { boxOf } from '../../../app/turn';
import { sound } from '../../../audio';
import { catalog, pick, pricedIn } from '../../../design/catalog';
import type { Lens } from '../../../design/catalog/types';
import { factsOf } from '../../design/figures';
import { levelOf, SamplePicture } from '../../design/pictures/parts';
import { useUnits } from '../../design/units';
import { ChipRow, IconButton } from '../../kit';
import { calmMotion } from '../../kit/shared';
import { Family } from '../Family';
import type { StationProps } from '../station';
import {
  FIRST_PAIR,
  type Kind,
  KINDS,
  kindsInOrder,
  lensRoom,
  moved,
  nextLens,
  tooDeep,
  useOptics,
  withLenses,
} from './opticsRules';
import { LensSlots } from './opticsSlots';

const tenths = (share: number) => `${(share * 10).toFixed(1)}`;

/** The lenses of the phone, and every lens there is with a picture taken through it. */
export function LensesPage({ design, edit, look }: StationProps) {
  const { back, camera, name, year } = design;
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
    const next = nextLens(lenses, room, year);
    change([...camera.lenses, next.id], 'add', `Added ${KINDS[next.type].name} to ${name}`);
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
      <LensSlots
        lenses={lenses}
        at={at}
        plate={
          camera.housing === 'none' || camera.housing === 'islands' ? back.colour : camera.colour
        }
        ring={camera.ring}
        full={year < FIRST_PAIR ? `In ${FIRST_PAIR}` : undefined}
        onOpen={(i) => {
          sound('tap');
          useOptics.setState({ at: i });
          look('camera');
        }}
        onAdd={add}
        onMove={move}
      />
      <Catalogue
        lens={lens}
        at={at}
        room={room}
        night={night}
        year={year}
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
  year: number;
  onRemove?(): void;
  onUse(lens: Lens): void;
}

function Catalogue({ lens, room, night, year, onRemove, onUse }: CatalogueProps) {
  const { thick } = useUnits();
  const list = useRef<HTMLDivElement>(null);
  const options = useMemo(
    () =>
      pricedIn(catalog.lenses, year).toSorted(
        (a, b) => kindsInOrder.indexOf(a.type) - kindsInOrder.indexOf(b.type) || b.year - a.year,
      ),
    [year],
  );
  /** Kinds with something to choose, in the order they stand in the list. */
  const kinds = useMemo(
    () =>
      kindsInOrder.filter((k) =>
        options.some((o) => o.type === k && (o.year <= year || o.id === lens.id)),
      ),
    [options, year, lens.id],
  );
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
      <div className="optics-tools">
        {kinds.length > 1 ? (
          <ChipRow
            label="Jump to a kind of lens"
            options={kinds.map((id) => ({ id, label: KINDS[id].plural }))}
            value={lens.type}
            onChange={jump}
          />
        ) : (
          <h3>What each one sees</h3>
        )}
        <IconButton
          label={night ? 'Show pictures by day' : 'Show pictures by night'}
          icon={night ? Moon : Sun}
          pressed={night}
          onClick={() => {
            sound('tap');
            useOptics.setState({ night: !night });
          }}
        />
        <IconButton
          label="Take this lens off"
          icon={Trash2}
          disabled={!onRemove}
          onClick={onRemove}
        />
      </div>
      <Family
        label="Lens"
        options={options}
        value={lens.id}
        year={year}
        section={(l) => KINDS[l.type].plural}
        facts={(l) => [
          `By day ${tenths(levelOf(l.quality))}`,
          `At night ${tenths(levelOf(l.quality) ** 2)}`,
          `${thick(l.depth)} deep`,
        ]}
        trouble={(l) => {
          const over = tooDeep(l, room);
          return over
            ? `${thick(over)} too deep. It needs a taller bump or a thicker body.`
            : undefined;
        }}
        onPick={(l) => l.id !== lens.id && onUse(l)}
        fill
        picture={(l) => <SamplePicture lens={l} night={night} />}
      />
    </div>
  );
}
