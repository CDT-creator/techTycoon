import { memo, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { sound } from '../../../audio';
import { catalog, choices, pick } from '../../../design/catalog';
import type { Amount, Chip, Cooling } from '../../../design/catalog/types';
import { type Facts, limits, type Typical } from '../../../design/engineering';
import type { PhoneDesign } from '../../../design/types';
import {
  Button,
  ChipRow,
  measure,
  money,
  OptionGrid,
  SectionHeading,
  SegmentedControl,
  signed,
  Slider,
  type Sort,
  toast,
  Toggle,
} from '../../kit';
import { groupKeys, useStable } from '../../kit/shared';
import { factsOf } from '../figures';
import { type PanelProps, patch } from '../panel';
import '../parts.css';
import {
  Advice,
  ChargePicture,
  ChipPicture,
  CoolingPicture,
  type Effect,
  Effects,
  gigabytes,
  HapticPicture,
  lasting,
  MemoryPicture,
  ModemPicture,
  PartTabs,
  type Portion,
  problemsIn,
  serious,
  ShareBar,
  SpeakerPicture,
  Tagged,
  verdict,
  verdicts,
  WaterPicture,
} from '../pictures/parts';
import { inline } from '../words';

type Inside = PhoneDesign['inside'];

const TABS = {
  chip: 'Chip',
  memory: 'Memory',
  battery: 'Battery',
  cooling: 'Cooling',
  charging: 'Charging',
  network: 'Network',
  sound: 'Sound and feel',
  water: 'Water',
};
type Tab = keyof typeof TABS;
/** Kept while the game is open, so coming back lands on the same part. */
let lastTab: Tab = 'chip';

/** Everything under the back. The phone comes apart while this is open. */
export const InsidePanel = memo(function InsidePanel({ design, edit, look }: PanelProps) {
  const [tab, setTab] = useState(lastTab);
  useEffect(() => {
    lastTab = tab;
    look('inside');
  }, [tab, look]);
  const slide: Change = (fields, what, note) => {
    edit(patch('inside', fields), `inside.${what}`, note);
    look('inside');
  };
  const choose: Change = (fields, what, note) => {
    sound('pick');
    slide(fields, what, note);
  };
  const shared = { design, choose };
  const troubles = problemsIn(design, 'inside').concat(
    problemsIn(design, 'back', 'details').filter((p) => CHARGING.includes(p.title)),
  );
  return (
    <div className="parts">
      <PartTabs label="Part of the inside" tabs={TABS} value={tab} onChange={(id) => setTab(id)} />
      <Advice
        problems={troubles.filter((p) => serious(p) || TIPS[p.title]?.includes(tab))}
        edit={edit}
      />
      {tab === 'chip' && <Chips {...shared} />}
      {tab === 'memory' && <Memory {...shared} />}
      {tab === 'battery' && <Battery {...shared} slide={slide} />}
      {tab === 'cooling' && <CoolingChoice {...shared} />}
      {tab === 'charging' && <Charging {...shared} />}
      {tab === 'network' && <Network {...shared} />}
      {tab === 'sound' && <Sound {...shared} />}
      {tab === 'water' && <Water {...shared} />}
    </div>
  );
});

/** Where a suggestion is worth reading. Warnings show everywhere. */
const TIPS: Record<string, Tab[]> = {
  'Better cooling would pay off': ['cooling'],
  'There is room for a larger battery': ['battery'],
  'The charging electronics do nothing': ['charging'],
  'It cannot pay in shops': ['network'],
  'There is only one speaker': ['sound'],
};
/** Problems of other menus that come from how it charges. */
const CHARGING = ['The back blocks wireless charging', 'There is no way to charge it'];

type Change = (fields: Partial<Inside>, what: string, note: string) => void;
interface PartProps {
  design: PhoneDesign;
  choose: Change;
}

const percent = (n: number) => `${Math.round(n * 100)}%`;
const hoursText = (n: number) => `${n.toFixed(1)} h`;

/** How well the phone keeps its cool, marked at the point where nobody notices. */
function staysFast(design: PhoneDesign): Effect {
  const { heat } = factsOf(design);
  return {
    label: 'Speed when hot',
    value: percent(heat.held),
    at: heat.held,
    note: `Back at ${Math.round(heat.skin)} °C`,
    bad: heat.held < 0.62,
  };
}

// ----------------------------------------------------------------- chips

type Tier = 'all' | NonNullable<Chip['tier']>;
const TIERS: { id: Tier; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'budget', label: 'Budget' },
  { id: 'mid', label: 'Mid' },
  { id: 'flagship', label: 'Flagship' },
];
const makers = [...new Set(catalog.chips.map((c) => c.maker))].sort();
const MAKERS = [{ id: '', label: 'Every maker' }, ...makers.map((id) => ({ id, label: id }))];
/** Chips this many years old still turn up in new phones. */
const RECENT = 4;

export interface ChipFilter {
  year: number;
  tier: Tier;
  maker: string;
  chosen: string;
}
/** Splits the chips into the ones to look at, older ones and the next few to come. */
export function chipLists(chips: readonly Chip[], { year, tier, maker, chosen }: ChipFilter) {
  const wanted = chips
    .filter((c) => (tier === 'all' || c.tier === tier) && (!maker || c.maker === maker))
    .sort((a, b) => b.year - a.year || b.single + b.graphics - a.single - a.graphics);
  const made = wanted.filter((c) => c.year <= year);
  const current = made.filter((c) => c.year > year - RECENT || c.id === chosen);
  return {
    current,
    older: made.filter((c) => !current.includes(c)),
    later: wanted.filter((c) => c.year > year && c.year <= year + 3).reverse(),
  };
}

/** Another chip. Memory it cannot use comes out again. */
export const withChip = (inside: Inside, chip: Chip): Partial<Inside> => ({
  chip: chip.id,
  ram: Math.min(inside.ram, chip.maxRam),
});

function Chips({ design, choose }: PartProps) {
  const { inside, name, year } = design;
  const chosen = pick(catalog.chips, inside.chip);
  const [tier, setTier] = useState<Tier>(chosen.tier ?? 'all');
  const [maker, setMaker] = useState('');
  const [old, setOld] = useState(false);
  const { best } = factsOf(design).usual;
  const { current, older, later } = useMemo(
    () => chipLists(catalog.chips, { year, tier, maker, chosen: inside.chip }),
    [year, tier, maker, inside.chip],
  );
  const effects = useMemo(
    () =>
      new Map(catalog.chips.map((c) => [c.id, factsOf(patch('inside', { chip: c.id })(design))])),
    [design],
  );
  const use = (chip: Chip) => {
    if (chip.id === chosen.id) return;
    const fields = withChip(inside, chip);
    choose(fields, 'chip', `Put a ${chip.name} in ${name}`);
    if (fields.ram !== inside.ram)
      toast({
        text: `The ${chip.name} can use ${gigabytes(chip.maxRam)} at most, so the memory is smaller now.`,
      });
  };
  const shown = [...current, ...(old ? older : []), ...later];
  const tabStop = shown.some((c) => c.id === chosen.id) ? chosen.id : shown[0]?.id;
  return (
    <>
      <Effects effects={[lasting(design), staysFast(design)]} />
      <div className="parts-group">
        <SegmentedControl
          label="Class of chip"
          options={TIERS}
          value={tier}
          onChange={(id) => setTier(id)}
        />
        <ChipRow label="Maker" options={MAKERS} value={maker} onChange={setMaker} />
        <div className="parts-list" role="radiogroup" aria-label="Chip" onKeyDown={groupKeys}>
          {shown.map((chip) => (
            <ChipCard
              key={chip.id}
              chip={chip}
              best={best}
              selected={chip.id === chosen.id}
              saving={chip.cost - chosen.cost}
              locked={chip.year > year}
              hours={effects.get(chip.id)!.hours}
              held={effects.get(chip.id)!.heat.held}
              tabIndex={chip.id === tabStop ? 0 : -1}
              onPick={use}
            />
          ))}
        </div>
        {!shown.length && <p className="parts-note">{maker} has made nothing like this yet.</p>}
        {older.length > 0 && (
          <Button wide onClick={() => setOld(!old)}>
            {old
              ? 'Hide the older chips'
              : `Show ${older.length} older chip${older.length > 1 ? 's' : ''}`}
          </Button>
        )}
      </div>
    </>
  );
}

interface ChipCardProps {
  chip: Chip;
  best: Typical['best'];
  selected: boolean;
  locked: boolean;
  /** Dollars more than the chip in use. */
  saving: number;
  hours: number;
  held: number;
  tabIndex: number;
  onPick(chip: Chip): void;
}

const ChipCard = memo(
  function ChipCard({
    chip,
    best,
    selected,
    locked,
    saving,
    hours,
    held,
    tabIndex,
    onPick,
  }: ChipCardProps) {
    const bars = [
      ['Single', chip.single, best.single],
      ['Multi', chip.multi, best.multi],
      ['Graphics', chip.graphics, best.graphics],
    ] as const;
    return (
      <button
        type="button"
        data-item
        className="k-card parts-card"
        role="radio"
        aria-checked={selected}
        aria-disabled={locked || undefined}
        tabIndex={tabIndex}
        onClick={() => !locked && onPick(chip)}
      >
        <ChipPicture chip={chip} />
        <span className="parts-card-text">
          <span className="parts-card-top">
            <b>{chip.name}</b>
            <span className="figure">{selected ? money(chip.cost) : signed(saving, money)}</span>
          </span>
          <small>
            {chip.maker}, {chip.cores} core{chip.cores > 1 ? 's' : ''} at {chip.clock.toFixed(1)}{' '}
            GHz, {chip.power} W
          </small>
          <span className="parts-bars">
            {bars.map(([label, value, top]) => (
              <span key={label}>
                <span>{label}</span>
                <i style={{ '--at': Math.min(1, value / top) } as React.CSSProperties} />
                <span className="figure">{value < 10 ? value.toFixed(1) : Math.round(value)}</span>
              </span>
            ))}
          </span>
        </span>
        <span className="parts-card-foot">
          {locked ? (
            <strong>Arrives {chip.year}</strong>
          ) : (
            <strong data-bad={held < 0.62 || undefined}>
              Here: {percent(held)} speed when hot, lasts {hoursText(hours)}
            </strong>
          )}
          <span>{chip.blurb}</span>
        </span>
      </button>
    );
  },
  // Everything but the handler, which is new every time and does the same.
  (a, b) =>
    (Object.keys(a) as (keyof ChipCardProps)[]).every((k) => k === 'onPick' || a[k] === b[k]),
);

// ----------------------------------------------------------------- memory

const ladder = (list: Amount[], name: (value: number) => string) =>
  list
    .map((a) => ({ ...a, id: `${a.value}`, name: name(a.value) }))
    .sort((a, b) => b.value - a.value);
const rams = ladder(catalog.ram, (n) => gigabytes(n));
const storages = ladder(catalog.storage, (n) => gigabytes(n));

function Memory({ design, choose }: PartProps) {
  const { inside, name, year } = design;
  const chip = pick(catalog.chips, inside.chip);
  return (
    <>
      <div className="parts-group parts-plain">
        <SectionHeading small title="Memory" hint="How much it can keep going at once." />
        <OptionGrid
          label="Memory"
          options={rams}
          value={`${inside.ram}`}
          onChange={(_, o) => choose({ ram: o.value }, 'ram', `Gave ${name} ${o.name} of memory`)}
          year={year}
          disabled={(o) =>
            o.value > chip.maxRam && `${chip.name} stops at ${gigabytes(chip.maxRam)}`
          }
          variant="compact"
          picture={(o) => <MemoryPicture kind="ram" gb={o.value} />}
        />
      </div>
      <div className="parts-group parts-plain">
        <SectionHeading small title="Storage" hint="How much it can hold on to." />
        <OptionGrid
          label="Storage"
          options={storages}
          value={`${inside.storage}`}
          onChange={(_, o) =>
            choose({ storage: o.value }, 'storage', `Gave ${name} ${o.name} of storage`)
          }
          year={year}
          variant="compact"
          picture={(o) => <MemoryPicture kind="storage" gb={o.value} />}
        />
      </div>
    </>
  );
}

// ----------------------------------------------------------------- battery

/** The largest battery that goes in, in whole steps. Never less than the smallest there is. */
export function largestBattery({ batteryRoom }: Pick<Facts, 'batteryRoom'>): number {
  const { min, max, step } = limits.battery;
  return Math.min(max, Math.max(min, Math.floor((batteryRoom - 10) / step) * step));
}

/** How often a dragged battery reaches the phone, in milliseconds. */
const EVERY = 160;

/**
 * Taking the inside apart again for every step would make the slider drag its feet.
 * The figures follow the finger, and the phone hears about it a few times a second.
 */
function useDraft(value: number, send: (value: number) => void) {
  const [draft, setDraft] = useState<number | null>(null);
  const pending = useRef<{ value: number; timer: number } | null>(null);
  const flush = useStable(() => {
    if (!pending.current) return;
    clearTimeout(pending.current.timer);
    send(pending.current.value);
    pending.current = null;
    setDraft(null);
  });
  useEffect(() => flush, [flush]);
  const change = (next: number) => {
    setDraft(next);
    const timer = pending.current?.timer ?? window.setTimeout(flush, EVERY);
    pending.current = { value: next, timer };
  };
  return [draft ?? value, change] as const;
}

function Battery({ design: saved, choose, slide }: PartProps & { slide: Change }) {
  const { name } = saved;
  const [battery, setBattery] = useDraft(saved.inside.battery, (value) =>
    slide({ battery: value }, 'battery', `Changed the battery of ${name}`),
  );
  const design = useMemo(
    () => (battery === saved.inside.battery ? saved : patch('inside', { battery })(saved)),
    [saved, battery],
  );
  const facts = factsOf(design);
  const { space, drains, usual } = facts;
  const most = largestBattery(facts);
  const left = space.total - space.used;
  const parts: Portion[] = space.lines.map((l) => ({
    label: l.label,
    amount: l.volume,
    note: l.volume.toFixed(1),
  }));
  const watts = drains.screen + drains.chip + drains.radio;
  const uses: Portion[] = [
    { label: 'Screen', amount: drains.screen, note: percent(drains.screen / watts) },
    { label: 'Chip', amount: drains.chip, note: percent(drains.chip / watts) },
    { label: 'Radio', amount: drains.radio, note: percent(drains.radio / watts) },
  ];
  return (
    <>
      <Effects
        effects={[
          lasting(design),
          {
            label: 'Space left',
            value: `${left < 0 ? '−' : ''}${Math.abs(left).toFixed(1)} cm³`,
            at: space.used / space.total,
            note: left < 0 ? 'More parts than room' : `Of ${space.total.toFixed(1)} cm³`,
            bad: left < 0,
          },
        ]}
      />
      <Slider
        label="Battery"
        value={battery}
        {...limits.battery}
        standard={Math.round(usual.battery / 50) * 50}
        unit="mAh"
        ends={['Light', 'Endless']}
        onChange={setBattery}
      />
      <div className="parts-row-end">
        <p className="parts-note">This body holds up to {measure(most, 1, 'mAh')}.</p>
        <Button
          size="s"
          disabled={most === battery}
          onClick={() => choose({ battery: most }, 'battery', `Filled ${name} with battery`)}
        >
          Fill the space
        </Button>
      </div>
      <div className="parts-group">
        <SectionHeading
          small
          title="What takes the space"
          hint={`${space.total.toFixed(1)} cm³ in all`}
        />
        <ShareBar label="What takes the space" portions={parts} total={space.total} />
      </div>
      <div className="parts-group">
        <SectionHeading small title="What drinks the battery" hint="In ordinary mixed use" />
        <ShareBar label="What drinks the battery" portions={uses} total={watts} />
      </div>
    </>
  );
}

// ----------------------------------------------------------------- cooling

const coolings = [...catalog.coolings].sort((a, b) => b.watts - a.watts);
const coolingSorts: Sort<Cooling>[] = [{ id: 'thin', label: 'Thinnest', by: (c) => c.thickness }];

function CoolingChoice({ design, choose }: PartProps) {
  const { body, inside, name, year } = design;
  const { load, carry } = factsOf(design);
  const [heat, rules] = useMemo(() => {
    const swap = (o: Cooling) => patch('inside', { cooling: o.id });
    return [
      new Map(coolings.map((o) => [o.id, factsOf(swap(o)(design)).heat])),
      verdicts(coolings, (o) => verdict(design, swap(o), (d) => d.inside.cooling)),
    ];
  }, [design]);
  const most = Math.max(load, carry) * 1.1;
  return (
    <>
      <Effects
        effects={[
          {
            label: 'Heat it makes',
            value: `${load.toFixed(1)} W`,
            at: load / most,
            bad: load > carry / 0.62 ** 2,
          },
          {
            label: 'Heat it sheds',
            value: `${carry.toFixed(1)} W`,
            at: carry / most,
            mark: load / most,
          },
          staysFast(design),
        ]}
      />
      <p className="parts-note">This phone after half an hour of games, through a heat camera.</p>
      <OptionGrid
        label="Cooling"
        options={coolings}
        value={inside.cooling}
        onChange={(id, o) =>
          choose({ cooling: id }, 'cooling', `Changed the cooling of ${name}: ${inline(o.name)}`)
        }
        year={year}
        sorts={coolingSorts}
        disabled={(o) => rules.get(o.id)!.blocked}
        figure={(o) => `Keeps ${percent(heat.get(o.id)!.held)}`}
        fill
        picture={(o) => (
          <Tagged tag={rules.get(o.id)!.tag}>
            <CoolingPicture cooling={o} skin={heat.get(o.id)!.skin} body={body} />
          </Tagged>
        )}
      />
    </>
  );
}

// ----------------------------------------------------------------- charging

/** The same sum engineering uses: a battery fills slower as it gets full. */
export const minutesToFill = (mAh: number, watts: number) => (2.2 * 60 * mAh * 3.82) / 1000 / watts;
const duration = (minutes: number) =>
  minutes < 100
    ? `${Math.max(5, Math.round(minutes / 5) * 5)} min`
    : `${Math.round(minutes / 30) / 2} h`;
/** Share of the battery filled after half an hour. The first half goes in fastest. */
export const halfAnHour = (mAh: number, watts: number) =>
  watts ? 1 - Math.max(0, 1 - 30 / minutesToFill(mAh, watts)) ** 1.7 : 0;

const wired = ladder(catalog.charge, (n) => (n ? `${n} W` : 'No cable'));
const pads = ladder(catalog.wireless, (n) => (n ? `${n} W` : 'No pad'));

function Charging({ design, choose }: PartProps) {
  const { details, inside, name, year } = design;
  const { battery, charge, wireless } = inside;
  const padRules = useMemo(
    () =>
      verdicts(pads, (o) =>
        verdict(design, patch('inside', { wireless: o.value }), (d) => d.inside.wireless),
      ),
    [design],
  );
  const cable = details.port !== 'none' && charge > 0;
  const time = (watts: number) =>
    watts ? `Full in ${duration(minutesToFill(battery, watts))}` : 'Never';
  return (
    <>
      <Effects
        effects={[
          {
            label: 'By cable, in half an hour',
            value: cable ? percent(halfAnHour(battery, charge)) : 'None',
            at: cable ? halfAnHour(battery, charge) : 0,
            note: cable ? time(charge) : 'Cannot be plugged in',
          },
          {
            label: 'On a pad, in half an hour',
            value: wireless ? percent(halfAnHour(battery, wireless)) : 'None',
            at: halfAnHour(battery, wireless),
            note: wireless ? time(wireless) : 'Not possible',
          },
        ]}
      />
      <div className="parts-group parts-plain">
        <SectionHeading small title="With a cable" />
        <OptionGrid
          label="Charging with a cable"
          options={wired}
          value={`${charge}`}
          onChange={(_, o) =>
            choose(
              { charge: o.value },
              'charge',
              o.value ? `Set ${name} to charge at ${o.name}` : `Took cable charging out of ${name}`,
            )
          }
          year={year}
          variant="compact"
          picture={(o) => <ChargePicture share={halfAnHour(battery, o.value)} />}
        />
      </div>
      <div className="parts-group parts-plain">
        <SectionHeading small title="Without one" />
        <OptionGrid
          label="Wireless charging"
          options={pads}
          value={`${wireless}`}
          onChange={(_, o) =>
            choose(
              { wireless: o.value },
              'wireless',
              o.value
                ? `Gave ${name} wireless charging at ${o.name}`
                : `Took wireless charging out of ${name}`,
            )
          }
          year={year}
          disabled={(o) => padRules.get(o.id)!.blocked}
          variant="compact"
          picture={(o) => (
            <Tagged tag={padRules.get(o.id)!.tag}>
              <ChargePicture share={halfAnHour(battery, o.value)} pad />
            </Tagged>
          )}
        />
      </div>
    </>
  );
}

// ----------------------------------------------------------------- the rest

const modems = [...catalog.modems].sort((a, b) => b.year - a.year);

function Network({ design, choose }: PartProps) {
  const { inside, name, year } = design;
  const hours = useMemo(
    () =>
      new Map(modems.map((m) => [m.id, factsOf(patch('inside', { modem: m.id })(design)).hours])),
    [design],
  );
  const extra = (key: 'nfc' | 'infrared', label: string, hint: string) => (
    <Toggle
      label={label}
      hint={hint}
      checked={inside[key]}
      onChange={(on) =>
        choose(
          { [key]: on },
          key,
          `${on ? 'Added' : 'Removed'} ${label.toLowerCase()} ${on ? 'to' : 'from'} ${name}`,
        )
      }
    />
  );
  return (
    <>
      <Effects effects={[lasting(design)]} />
      <div>
        {extra('nfc', 'Contactless payments', 'Pay in shops and open doors with a tap.')}
        {extra('infrared', 'Infrared remote', 'Turns the phone into a remote for the television.')}
      </div>
      <OptionGrid
        label="Network"
        options={modems}
        value={inside.modem}
        onChange={(id, o) => choose({ modem: id }, 'modem', `Put ${o.name} in ${name}`)}
        year={year}
        figure={(o) => `Lasts ${hoursText(hours.get(o.id)!)}`}
        picture={(o) => <ModemPicture modem={o} />}
      />
    </>
  );
}

/** What engineering says about each choice for one field. */
function useRules<K extends 'speakers' | 'haptics' | 'water'>(design: PhoneDesign, key: K) {
  return useMemo(
    () =>
      verdicts(choices[key], (o) =>
        verdict(design, patch('inside', { [key]: o.id } as Partial<Inside>), (d) => d.inside[key]),
      ),
    [design, key],
  );
}

function Sound({ design, choose }: PartProps) {
  const { back, body, details, inside, name, year } = design;
  const [speakers, haptics] = [useRules(design, 'speakers'), useRules(design, 'haptics')];
  const tagged = (tag: string | undefined, picture: ReactNode) => (
    <Tagged tag={tag}>{picture}</Tagged>
  );
  return (
    <>
      <div className="parts-group">
        <SectionHeading small title="Speakers" />
        <OptionGrid
          label="Speakers"
          options={choices.speakers}
          value={inside.speakers}
          onChange={(id, o) =>
            choose(
              { speakers: id as Inside['speakers'] },
              'speakers',
              `Chose the speakers of ${name}: ${inline(o.name)}`,
            )
          }
          year={year}
          disabled={(o) => speakers.get(o.id)!.blocked}
          variant="wide"
          fill
          picture={(o) =>
            tagged(
              speakers.get(o.id)!.tag,
              <SpeakerPicture
                body={body}
                details={details}
                inside={inside}
                back={back.colour}
                speakers={o.id as Inside['speakers']}
              />,
            )
          }
        />
      </div>
      <div className="parts-group">
        <SectionHeading small title="Vibration" />
        <OptionGrid
          label="Vibration"
          options={choices.haptics}
          value={inside.haptics}
          onChange={(id, o) =>
            choose(
              { haptics: id as Inside['haptics'] },
              'haptics',
              `Chose the vibration of ${name}: ${inline(o.name)}`,
            )
          }
          year={year}
          disabled={(o) => haptics.get(o.id)!.blocked}
          variant="wide"
          picture={(o) =>
            tagged(haptics.get(o.id)!.tag, <HapticPicture kind={o.id as Inside['haptics']} />)
          }
        />
      </div>
    </>
  );
}

function Water({ design, choose }: PartProps) {
  const { back, body, inside, name, year } = design;
  const rules = useRules(design, 'water');
  return (
    <OptionGrid
      label="Water resistance"
      options={choices.water}
      value={inside.water}
      onChange={(id, o) =>
        choose(
          { water: id as Inside['water'] },
          'water',
          `Chose how ${name} copes with water: ${inline(o.name)}`,
        )
      }
      year={year}
      disabled={(o) => rules.get(o.id)!.blocked}
      fill
      picture={(o) => (
        <Tagged tag={rules.get(o.id)!.tag}>
          <WaterPicture kind={o.id as Inside['water']} body={body} back={back.colour} />
        </Tagged>
      )}
    />
  );
}
