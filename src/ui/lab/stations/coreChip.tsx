import { TriangleAlert } from 'lucide-react';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { sound } from '../../../audio';
import { catalog, pick } from '../../../design/catalog';
import type { Chip as ChipPart } from '../../../design/catalog/types';
import { isOut, type Shelves } from '../../../design/days';
import { MakerMark } from '../../design/pictures/parts';
import { factsOf } from '../../design/figures';
import { Chip, Icon, OptionCard, PeekContext } from '../../kit';
import { type Differences, DifferencesContext } from '../../kit/OptionCard';
import { centreIn, groupKeys, useEdges } from '../../kit/shared';
import { ChipLid } from '../pictures/coreLid';
import type { StationProps } from '../station';
import { useOutcomes } from '../useOutcomes';
import { ChipSheet } from './coreSheet';
import { chipShelf, degrees, type Klass, KLASSES, MAKERS, memoryLost, withChip } from './coreSums';
import { PartTag } from './coreTag';
import { useTrial } from './coreTrial';

/** Below this a buyer notices that games slow down. */
const SLOWS = 0.85;
/** With fewer chips than this on the market there is nothing to sort out. */
const FEW = 6;

export function ChipPage({ design, edit, look, expert }: StationProps) {
  const { inside, name, year, day, own } = design;
  const shelves = useMemo(() => ({ year, day, own }), [year, day, own]);
  const trial = useTrial(design, edit);
  const [klass, setKlass] = useState<Klass | null>(null);
  const [maker, setMaker] = useState<string | null>(null);
  const [old, setOld] = useState(false);
  const everything = chipShelf({ shelves, klass: null, maker: null, chosen: inside.chip });
  const { current, older } = useMemo(
    () => chipShelf({ shelves, klass, maker, chosen: inside.chip }),
    [shelves, klass, maker, inside.chip],
  );
  const shown = useMemo(
    () => (old ? [...older, ...current].toSorted((a, b) => a.cost - b.cost) : current),
    [old, older, current],
  );
  /** The one card a keyboard reaches first. */
  const tabStop = shown.find((c) => c.id === inside.chip) ?? shown[0];
  const troubled = useMemo(
    () =>
      new Set(
        catalog.chips
          .filter((c) => isOut(c, design) && factsOf(withChip(c)(design)).heat.held < SLOWS)
          .map((c) => c.id),
      ),
    [design],
  );
  const choose = (chip: ChipPart) => {
    trial.edit(withChip(chip), 'inside.chip', `Put the ${chip.name} in ${name}`);
    look('chip');
  };
  const { differences } = useOutcomes(shown, inside.chip, choose);
  const filter = everything.current.length > FEW && (
    <Filter {...{ shelves, klass, setKlass, maker, setMaker }} />
  );
  return (
    <PeekContext value={trial.peek}>
      <PartTag>
        {pick(catalog.chips, trial.shown.inside.chip).name},{' '}
        {degrees(factsOf(trial.shown).heat.skin)}
      </PartTag>
      <div className="core-pick">
        {filter}
        <Strip chosen={inside.chip} differences={differences} name={`${klass}${maker}${old}`}>
          {shown.map((chip) => (
            <OptionCard
              key={chip.id}
              id={chip.id}
              name={chip.name}
              blurb={chip.blurb}
              cost={chip.cost}
              variant="compact"
              selected={chip.id === inside.chip}
              tabIndex={chip === tabStop ? 0 : -1}
              onPick={() => choose(chip)}
              picture={
                <span className="lab-flagged">
                  <ChipLid chip={chip} />
                  {(troubled.has(chip.id) || !!memoryLost(inside, chip)) && (
                    <i>
                      <Icon of={TriangleAlert} size={13} />
                    </i>
                  )}
                </span>
              }
            />
          ))}
          {older.length > 0 && (
            <button type="button" className="core-older" onClick={() => setOld(!old)}>
              {old ? 'Put the old ones away' : `${older.length} older, for less`}
            </button>
          )}
          {!shown.length && (
            <p className="core-none">
              {maker} {klass ? 'makes nothing in this class' : 'has nothing newer'}.
            </p>
          )}
        </Strip>
      </div>
      <ChipSheet design={trial.shown} inUse={design} expert={expert} />
    </PeekContext>
  );
}

interface StripProps {
  chosen: string;
  /** What each of the others would do to the cost of the phone. */
  differences: Differences;
  /** Changes when other chips are laid out, which starts the row again. */
  name: string;
  children: React.ReactNode;
}

/** The chips of the year in a row, cheapest first, with the one in use in the middle. */
function Strip({ chosen, differences, name, children }: StripProps) {
  const row = useRef<HTMLDivElement>(null);
  useEdges(row);
  const settled = useRef(false);
  useLayoutEffect(() => {
    const card = row.current!.querySelector<HTMLElement>('.k-card[aria-checked=true]');
    if (card) centreIn(row.current!, card, settled.current);
    else row.current!.scrollLeft = 0;
    settled.current = true;
  }, [chosen, name]);
  return (
    <div
      ref={row}
      className="core-strip k-scroller"
      role="radiogroup"
      aria-label="Chip"
      onKeyDown={(e) => groupKeys(e)}
    >
      <DifferencesContext value={differences}>{children}</DifferencesContext>
    </div>
  );
}

interface FilterProps {
  shelves: Shelves;
  klass: Klass | null;
  setKlass(klass: Klass | null): void;
  maker: string | null;
  setMaker(maker: string | null): void;
}

/** By class and by maker. Each one again puts everything back. */
function Filter({ shelves, klass, setKlass, maker, setMaker }: FilterProps) {
  const row = useRef<HTMLDivElement>(null);
  useEdges(row);
  const makers = useMemo(
    () =>
      Object.keys(MAKERS).filter((id) =>
        catalog.chips.some((c) => c.maker === id && isOut(c, shelves)),
      ),
    [shelves],
  );
  const flip = <T,>(on: T | null, id: T, set: (id: T | null) => void) => {
    sound('tick');
    set(on === id ? null : id);
  };
  return (
    <div ref={row} className="core-filter k-scroller" role="group" aria-label="Show only">
      {KLASSES.map(({ id, label }) => (
        <Chip key={id} selected={klass === id} onClick={() => flip(klass, id, setKlass)}>
          {label}
        </Chip>
      ))}
      <i />
      {makers.map((id) => (
        <Chip key={id} selected={maker === id} onClick={() => flip(maker, id, setMaker)}>
          <MakerMark maker={id} size={15} />
          {id}
        </Chip>
      ))}
    </div>
  );
}
