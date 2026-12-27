import { ArrowLeft, Check, ChevronDown, X } from 'lucide-react';
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { sound } from '../../audio';
import { LAST_YEAR } from '../../design/years';
import { useGame } from '../../state/store';
import { Button, ChipRow, IconButton, SectionHeading } from '../kit';
import { useStable } from '../kit/shared';
import { ScalePhoto } from './Photo';
import { allPhones, MOST, type Phone, shelvesIn } from './phones';
import { Poster } from './Poster';

interface PickerProps {
  /** Phones in the comparison so far. */
  phones: Phone[];
  /**
   * The place to fill, when a comparison is open behind: one tap then does it.
   * Null when there is nothing to compare yet, and two or three are chosen first.
   */
  slot: number | null;
  onDone(ids: string[]): void;
  onClose(): void;
}

/** Every phone there is, each on its own colour like a page from a catalogue. */
export function Picker({ phones, slot, onDone, onClose }: PickerProps) {
  const designs = useGame((s) => s.designs);
  const company = useGame((s) => s.company);
  const [chosen, setChosen] = useState(() => phones.map((p) => p.id));
  const [maker, setMaker] = useState('all');
  /** Phones from after this year are folded away, because nobody there has seen them yet. */
  const [ahead, setAhead] = useState(false);
  const { own, rivals } = useMemo(() => allPhones(designs, company), [designs, company]);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  const makers = useMemo(() => {
    const names = [...new Set(rivals.map((p) => p.company!.name))].sort();
    return [
      { id: 'all', label: 'Everyone' },
      ...(own.length ? [{ id: 'own', label: 'Yours' }] : []),
      ...names.map((name) => ({ id: name, label: name })),
    ];
  }, [own.length, rivals]);

  // Posters are drawn once, so what they call has to stay the same function.
  const pick = useStable((id: string) => {
    sound('pick');
    if (slot !== null) {
      const ids = phones.map((p) => p.id);
      ids[slot] = id;
      onDone(ids);
    } else if (chosen.includes(id)) setChosen(chosen.filter((c) => c !== id));
    else setChosen([...chosen.slice(0, MOST - 1), id]);
  });
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
  };
  const show = (title: string, list: Phone[]) =>
    list.length > 0 && (
      <section className="compare-shelf">
        <SectionHeading title={title} />
        <ul>
          {list.map((p) => (
            <li key={p.id}>
              <Poster
                phone={p}
                chosen={chosen.includes(p.id)}
                fixed={slot !== null && chosen.includes(p.id)}
                onPick={pick}
              />
            </li>
          ))}
        </ul>
      </section>
    );
  const all = [...own, ...rivals];
  const first = all.find((p) => p.id === chosen[0]) ?? own[0];
  const year = first?.design.year ?? LAST_YEAR;
  const from = maker === 'all' ? rivals : rivals.filter((p) => p.company!.name === maker);
  const { onSale, earlier, later } = shelvesIn(year, maker === 'own' ? [] : from);

  return (
    <section
      className="compare-picker"
      aria-label="Choose phones"
      data-tray={slot === null || undefined}
      onKeyDown={keys}
    >
      <header>
        <IconButton
          label={slot === null ? 'Go back' : 'Close'}
          icon={slot === null ? ArrowLeft : X}
          word={slot === null ? 'Back' : undefined}
          onClick={onClose}
        />
        <h1 ref={heading} tabIndex={-1}>
          {titleFor(phones, slot)}
        </h1>
      </header>
      <div className="compare-choices">
        <ChipRow label="Made by" options={makers} value={maker} onChange={setMaker} />
        {show(`On sale in ${year}`, onSale)}
        {(maker === 'all' || maker === 'own') && show('Yours', own)}
        {show('Earlier', earlier)}
        {later.length > 0 && (
          <Button
            className="compare-ahead"
            aria-expanded={ahead}
            iconEnd={ChevronDown}
            onClick={() => {
              sound('tap');
              setAhead(!ahead);
            }}
          >
            {later.length === 1 ? 'One phone' : `${later.length} phones`} from after {year}
          </Button>
        )}
        {ahead && show('Still to come', later)}
      </div>
      {slot === null && (
        <Tray
          phones={all.filter((p) => chosen.includes(p.id))}
          order={chosen}
          onRemove={pick}
          onDone={() => {
            sound('open');
            onDone(chosen);
          }}
        />
      )}
    </section>
  );
}

function titleFor(phones: Phone[], slot: number | null): string {
  if (slot === null) return 'Which phones?';
  const old = phones[slot];
  return old ? `Swap ${old.name} for` : 'Add a phone';
}

interface TrayProps {
  phones: Phone[];
  order: string[];
  onRemove(id: string): void;
  onDone(): void;
}

/** What has been chosen so far, and the way on. */
function Tray({ phones, order, onRemove, onDone }: TrayProps) {
  const list = order.map((id) => phones.find((p) => p.id === id)).filter((p) => p !== undefined);
  const missing = 2 - list.length;
  const next = missing === 2 ? 'Choose two' : missing === 1 ? 'Choose one more' : 'Compare';
  return (
    <footer className="compare-tray">
      {/* Beside the button and not in it, or the button would have no name. */}
      <p className="visually-hidden" role="status">
        {next}
      </p>
      <ul>
        {list.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => onRemove(p.id)}>
              <ScalePhoto phone={p} side="back" pixels={760} />
              <span className="visually-hidden">Take out {p.name}</span>
            </button>
          </li>
        ))}
        {Array.from({ length: MOST - list.length }, (_, i) => (
          <li key={i} data-empty aria-hidden />
        ))}
      </ul>
      <Button
        kind="primary"
        size="l"
        icon={missing > 0 ? undefined : Check}
        disabled={missing > 0}
        onClick={onDone}
      >
        {next}
      </Button>
    </footer>
  );
}
