import { ArrowLeft } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSubject } from '../../app/studio';
import { sound } from '../../audio';
import { useGame } from '../../state/store';
import { useMedia, WIDE } from '../design/useMedia';
import { list } from '../device/compare';
import '../device/device.css';
import '../device/compare.css';
import '../device/set.css';
import { ComparePrices } from '../device/ComparePrices';
import { goBack } from '../device/goBack';
import { Lineup } from '../device/Lineup';
import type { Side } from '../device/Photo';
import { findPhones, type Phone } from '../device/phones';
import { Picker } from '../device/Picker';
import { Differences, Rounds } from '../device/Rounds';
import { SizeOverlay } from '../device/SizeOverlay';
import { SpecTable } from '../device/SpecTable';
import { verdict } from '../device/verdict';
import { IconButton, SectionHeading } from '../kit';
import { useJob } from '../project';
import { useBackdrop } from '../usePhone';

const SIDES: { id: Side; label: string }[] = [
  { id: 'front', label: 'Front' },
  { id: 'back', label: 'Back' },
  { id: 'edge', label: 'Edge' },
];

export function CompareScreen({ ids }: { ids: string[] }) {
  const designs = useGame((s) => s.designs);
  const company = useGame((s) => s.company);
  const phones = useMemo(() => findPhones(ids, designs, company), [ids, designs, company]);
  /** The place being filled while a comparison is open. */
  const [slot, setSlot] = useState<number | null>(null);
  const asked = useRef<HTMLElement | null>(null);
  useSubject(null);
  useBackdrop(phones[0]?.design.backdrop ?? '#e6e3dc');
  useDiary(phones);

  const show = (next: string[]) => {
    setSlot(null);
    useGame.getState().replace({ name: 'compare', ids: next });
  };
  const open = useCallback((index: number) => {
    sound('open');
    asked.current = document.activeElement as HTMLElement;
    setSlot(index);
  }, []);
  const close = () => {
    sound('close');
    setSlot(null);
    // Once the page behind can take focus again.
    requestAnimationFrame(() => asked.current?.focus());
  };

  if (phones.length < 2)
    return <Picker phones={phones} slot={null} onDone={show} onClose={goBack} />;
  return (
    <>
      <Comparison
        phones={phones}
        hidden={slot !== null}
        onSwap={open}
        onRemove={(index) => {
          sound('tap');
          show(phones.filter((_, i) => i !== index).map((p) => p.id));
        }}
      />
      {slot !== null && <Picker phones={phones} slot={slot} onDone={show} onClose={close} />}
    </>
  );
}

interface ComparisonProps {
  phones: Phone[];
  /** The picker is open on top. */
  hidden: boolean;
  onSwap(index: number): void;
  onRemove(index: number): void;
}

function Comparison({ phones, hidden, onSwap, onRemove }: ComparisonProps) {
  const units = useGame((s) => s.settings.units);
  const wide = useMedia(WIDE);
  const large = useMedia('(min-width: 1000px) and (min-height: 600px)');
  const [side, setSide] = useState<Side>('front');
  const words = useMemo(() => verdict(phones), [phones]);
  const job = useJob();
  const pricing = job?.project.waits === 'price' || job?.project.waits === 'plan';
  return (
    <div className="compare" data-wide={wide || undefined} inert={hidden}>
      <div className="photo-set" aria-hidden />
      <header className="compare-bar">
        <IconButton label="Go back" icon={ArrowLeft} word="Back" onClick={goBack} />
        <h1>
          Compare<span className="visually-hidden"> {list(phones.map((p) => p.name))}</span>
        </h1>
      </header>
      <div className="device-views compare-views" role="group" aria-label="View">
        {SIDES.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={s.id === side}
            onClick={() => {
              sound('tap');
              setSide(s.id);
            }}
          >
            {s.label}
          </button>
        ))}
      </div>
      <Lineup
        phones={phones}
        side={side}
        units={units}
        pixels={large ? 1140 : 760}
        onSwap={onSwap}
        onRemove={onRemove}
      />
      <div className="compare-panel" data-clear>
        {job && pricing && <ComparePrices job={job} phones={phones} />}
        <section className="compare-section">
          <SectionHeading title="The verdict" />
          <p className="compare-verdict">
            <strong>{words.opening}</strong> {words.suits}
          </p>
          {words.caution && <p className="compare-note">{words.caution}</p>}
        </section>
        <Rounds phones={phones} units={units} />
        <Differences phones={phones} />
        <SizeOverlay phones={phones} units={units} />
        <SpecTable phones={phones} units={units} />
      </div>
    </div>
  );
}

/** Notes the comparison for the recap, once for each set of phones. */
function useDiary(phones: Phone[]) {
  const own = phones.find((p) => p.own);
  const others = phones.filter((p) => p !== own).map((p) => p.name);
  const text = own && others.length ? `Compared ${own.name} with ${list(others)}` : '';
  const id = own?.id;
  useEffect(() => {
    if (text) useGame.getState().note('compare', text, id);
  }, [text, id]);
}
