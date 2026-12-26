import { ArrowLeft, ArrowRight, Check, Moon, Plus, Sun, Trash2, X } from 'lucide-react';
import {
  memo,
  type PointerEvent,
  type ReactNode,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { sound } from '../../../audio';
import { catalog, choices, pick } from '../../../design/catalog';
import type { Lens } from '../../../design/catalog/types';
import { type Facts, limits } from '../../../design/engineering';
import type { PhoneDesign } from '../../../design/types';
import {
  Button,
  ChipRow,
  Icon,
  IconButton,
  OptionGrid,
  SectionHeading,
  Slider,
  type Sort,
  SwatchGrid,
} from '../../kit';
import { useStable } from '../../kit/shared';
import { factsOf } from '../figures';
import { type PanelProps, patch } from '../panel';
import '../parts.css';
import {
  Advice,
  BackPicture,
  coloursFor,
  DepthPicture,
  LensPicture,
  PartTabs,
  problemsIn,
  SamplePicture,
  SelfiePicture,
  serious,
  Tagged,
  verdict,
  verdicts,
} from '../pictures/parts';
import { useUnits } from '../units';
import { inline } from '../words';

type Camera = PhoneDesign['camera'];
type Kind = Lens['type'];

const TABS = {
  lenses: 'Lenses',
  layout: 'Layout',
  housing: 'Housing',
  colours: 'Colours',
  flash: 'Flash',
  selfie: 'Selfie',
};
type Tab = keyof typeof TABS;
/** Kept while the game is open, so coming back lands on the same part. */
let lastTab: Tab = 'lenses';

/** The lenses, where they sit and what holds them. */
export const CamerasPanel = memo(function CamerasPanel({ design, edit, look }: PanelProps) {
  const [tab, setTab] = useState(lastTab);
  const focus = tab === 'selfie' ? 'front' : 'camera';
  useEffect(() => {
    lastTab = tab;
    look(focus);
  }, [tab, focus, look]);
  const change: Change = useStable((fields, what, note) => {
    edit(patch('camera', fields), `camera.${what}`, note);
    look('camera');
  });
  const choose: Change = useStable((fields, what, note) => {
    sound('pick');
    change(fields, what, note);
  });
  const troubles = problemsIn(design, 'camera');
  return (
    <div className="parts">
      <PartTabs label="Part of the camera" tabs={TABS} value={tab} onChange={(id) => setTab(id)} />
      {tab === 'lenses' ? (
        <Lenses design={design} choose={choose}>
          <Advice problems={troubles} edit={edit} />
        </Lenses>
      ) : (
        <Advice problems={troubles.filter(serious)} edit={edit} />
      )}
      {tab === 'layout' && <Layout design={design} choose={choose} />}
      {tab === 'housing' && <Housing design={design} choose={choose} slide={change} />}
      {tab === 'colours' && <Colours design={design} choose={change} />}
      {tab === 'flash' && <FlashChoice design={design} choose={choose} />}
      {tab === 'selfie' && <Selfie design={design} edit={edit} look={look} />}
    </div>
  );
});

type Change = (fields: Partial<Camera>, what: string, note: string) => void;
interface PartProps {
  design: PhoneDesign;
  choose: Change;
}

// ----------------------------------------------------------------- lenses

const MOST = 5;
const KINDS: Record<Kind, { name: string; plural: string }> = {
  wide: { name: 'An everyday camera', plural: 'Everyday' },
  ultrawide: { name: 'An ultrawide', plural: 'Ultrawide' },
  tele: { name: 'A zoom', plural: 'Zoom' },
  periscope: { name: 'A long zoom', plural: 'Long zoom' },
  macro: { name: 'A close-up lens', plural: 'Close-up' },
  mono: { name: 'A black and white lens', plural: 'Black and white' },
  depth: { name: 'A depth sensor', plural: 'Depth' },
};
const kinds = (Object.keys(KINDS) as Kind[]).map((id) => ({ id, label: KINDS[id].plural }));
/** Newest first: the ones worth looking at in any year. */
const byKind = Object.fromEntries(
  kinds.map(({ id }) => [
    id,
    catalog.lenses.filter((l) => l.type === id).sort((a, b) => b.year - a.year),
  ]),
) as Record<Kind, Lens[]>;
const lensSorts: Sort<Lens>[] = [
  { id: 'quality', label: 'Best pictures', by: (l) => l.quality, descending: true },
  { id: 'depth', label: 'Thinnest', by: (l) => l.depth },
];

/** A copy of a list with one item in another place. */
export function moved<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

/** Millimetres of depth there are for a lens, between the screen and the top of the bump. */
export function lensRoom({
  body,
  lensReach,
  lenses,
}: Pick<Facts, 'body' | 'lensReach' | 'lenses'>) {
  return body.thickness + body.bump - (lensReach - Math.max(...lenses.map((l) => l.depth)));
}
/** How much too deep a lens is, to a tenth of a millimetre. Zero when it fits. */
export const tooDeep = (lens: Pick<Lens, 'depth'>, room: number) =>
  Math.max(0, Math.ceil((lens.depth - room) * 10 - 1e-6) / 10);

/** The kind of lens a phone would gain most from next. */
export function missingKind(lenses: Pick<Lens, 'type'>[]): Kind {
  const has = (...types: Kind[]) => lenses.some((l) => types.includes(l.type));
  if (!has('wide')) return 'wide';
  if (!has('ultrawide')) return 'ultrawide';
  if (!has('tele', 'periscope')) return 'tele';
  return has('macro') ? 'depth' : 'macro';
}

function Lenses({ design, choose, children }: PartProps & { children: ReactNode }) {
  const { camera, name } = design;
  const lenses = useMemo(
    () => camera.lenses.map((id) => pick(catalog.lenses, id)),
    [camera.lenses],
  );
  const [wanted, setAt] = useState(0);
  // One past the end is the empty place a new lens will go.
  const at = Math.min(wanted, lenses.length, MOST - 1);
  const lens = lenses[at];
  const [kind, setKind] = useState<Kind>(lens?.type ?? 'wide');
  const [night, setNight] = useState(false);
  const { thick } = useUnits();
  const room = lensRoom(factsOf(design));

  const open = (i: number) => {
    sound('tap');
    setAt(i);
    setKind(lenses[i]?.type ?? missingKind(lenses));
  };
  const move = (from: number, to: number) => {
    choose(
      { lenses: moved(camera.lenses, from, to) },
      'order',
      `Moved the lenses of ${name} around`,
    );
    setAt(to);
  };
  const remove = () => {
    choose(
      { lenses: camera.lenses.filter((_, i) => i !== at) },
      'lenses',
      `Took a lens off ${name}`,
    );
    setAt(Math.max(0, at - 1));
  };
  const use = (next: Lens) => {
    if (next.id === lens?.id) return;
    const list = [...camera.lenses];
    list[at] = next.id;
    choose({ lenses: list }, `lens${at}`, `Gave ${name} the ${next.name} camera`);
  };
  return (
    <>
      <div className="parts-slots">
        <div className="parts-map">
          <BackPicture
            body={design.body}
            back={design.back}
            camera={camera}
            aspect={1}
            view="close"
            chosen={lens && at}
          />
        </div>
        <LensRow lenses={lenses} at={at} ring={camera.ring} onOpen={open} onMove={move} />
      </div>
      {lens ? (
        <Chosen
          lens={lens}
          at={at}
          count={lenses.length}
          room={room}
          onMove={(by) => move(at, at + by)}
          onRemove={remove}
        />
      ) : (
        <SectionHeading
          small
          title={`Choose lens ${at + 1}`}
          hint={`${KINDS[missingKind(lenses)].name} is what this phone lacks most.`}
          action={
            <Button kind="quiet" size="s" onClick={() => open(0)}>
              Not now
            </Button>
          }
        />
      )}
      {children}
      <div className="parts-group">
        <div className="parts-pick">
          <ChipRow
            label="Kind of lens"
            options={kinds}
            value={kind}
            onChange={(id) => setKind(id)}
          />
          <IconButton
            label={night ? 'Show pictures by day' : 'Show pictures by night'}
            icon={night ? Moon : Sun}
            kind="solid"
            pressed={night}
            onClick={() => {
              sound('tap');
              setNight(!night);
            }}
          />
        </div>
        <OptionGrid
          key={kind}
          label={`Lenses: ${KINDS[kind].plural.toLowerCase()}`}
          options={byKind[kind]}
          value={lens?.id ?? ''}
          onChange={(_, next) => use(next)}
          year={design.year}
          sorts={lensSorts}
          figure={(l) => `${thick(l.depth)} deep`}
          fill
          picture={(l) => {
            const over = tooDeep(l, room);
            return (
              <Tagged tag={over > 0 && `${thick(over)} too deep`}>
                <SamplePicture lens={l} night={night} />
              </Tagged>
            );
          }}
        />
      </div>
    </>
  );
}

interface ChosenProps {
  lens: Lens;
  at: number;
  count: number;
  room: number;
  onMove(by: 1 | -1): void;
  onRemove(): void;
}

/** The lens in the chosen place: whether it fits, and what can be done with it. */
function Chosen({ lens, at, count, room, onMove, onRemove }: ChosenProps) {
  const { thick } = useUnits();
  const over = tooDeep(lens, room);
  const spare = Math.floor((room - lens.depth) * 10 + 1e-6) / 10;
  const fit = spare ? `Fits, with ${thick(spare)} to spare` : 'Fits exactly';
  return (
    <div className="parts-lens">
      <div aria-live="polite">
        <h3>{lens.name}</h3>
        <p data-fits={over ? 'no' : 'yes'}>
          <Icon of={over ? X : Check} size={14} />
          {over ? `${thick(over)} too deep to fit` : fit}
        </p>
      </div>
      <IconButton
        label="Move earlier"
        icon={ArrowLeft}
        kind="solid"
        disabled={at === 0}
        onClick={() => onMove(-1)}
      />
      <IconButton
        label="Move later"
        icon={ArrowRight}
        kind="solid"
        disabled={at === count - 1}
        onClick={() => onMove(1)}
      />
      <IconButton
        label="Remove this lens"
        icon={Trash2}
        kind="solid"
        disabled={count === 1}
        onClick={onRemove}
      />
    </div>
  );
}

/** What to call a lens in one short word. */
const shortName = (l: Lens, i: number) =>
  i === 0
    ? 'Main'
    : {
        wide: '1x',
        ultrawide: `${l.zoom}x`,
        tele: `${l.zoom}x`,
        periscope: `${l.zoom}x`,
        macro: 'Macro',
        mono: 'Mono',
        depth: 'Depth',
      }[l.type];
const pixels = (l: Lens) =>
  l.type === 'depth' ? '3D' : `${l.megapixels < 10 ? l.megapixels : Math.round(l.megapixels)} MP`;

interface RowProps {
  lenses: Lens[];
  at: number;
  ring: PhoneDesign['camera']['ring'];
  onOpen(i: number): void;
  onMove(from: number, to: number): void;
}

/** Five places in a row. Tap one to change it, or drag it to put it somewhere else. */
function LensRow({ lenses, at, ring, onOpen, onMove }: RowProps) {
  const row = useRef<HTMLDivElement>(null);
  const drag = useRef({ from: -1, to: -1, x: 0, on: false });
  const slots = () => [...row.current!.querySelectorAll<HTMLElement>('.parts-slot')];
  const settle = () => {
    row.current?.removeAttribute('data-moving');
    for (const slot of slots()) {
      slot.style.transform = '';
      slot.removeAttribute('data-held');
    }
  };
  // The new order is on the page before the next frame, so nothing jumps.
  useLayoutEffect(settle, [lenses]);

  const down = (e: PointerEvent) => {
    const from = slots().findIndex((s) => s.contains(e.target as Node));
    drag.current = {
      from: from < lenses.length && e.button === 0 ? from : -1,
      to: from,
      x: e.clientX,
      on: false,
    };
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (d.from < 0 || !e.buttons) return;
    const by = e.clientX - d.x;
    if (!d.on) {
      if (Math.abs(by) < 6 || lenses.length < 2) return;
      d.on = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.setAttribute('data-moving', '');
    }
    const all = slots();
    const pitch = all[1]!.offsetLeft - all[0]!.offsetLeft;
    const last = lenses.length - 1;
    const shift = Math.min((last - d.from + 0.3) * pitch, Math.max((-d.from - 0.3) * pitch, by));
    const to = Math.min(last, Math.max(0, d.from + Math.round(shift / pitch)));
    if (to !== d.to) sound('tick');
    d.to = to;
    all.forEach((slot, i) => {
      slot.toggleAttribute('data-held', i === d.from);
      const aside = i > d.from && i <= to ? -1 : i < d.from && i >= to ? 1 : 0;
      slot.style.transform = `translateX(${i === d.from ? shift : aside * pitch}px)`;
    });
  };
  const up = () => {
    const { from, to, on } = drag.current;
    drag.current.from = -1;
    if (!on) return;
    if (from === to) settle();
    else onMove(from, to);
  };
  return (
    <div
      ref={row}
      className="parts-row"
      role="group"
      aria-label="Lenses, main one first"
      data-own-drag
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => {
        drag.current.from = -1;
        settle();
      }}
    >
      {Array.from({ length: MOST }, (_, i) => {
        const lens = lenses[i];
        const next = i === lenses.length;
        return (
          <button
            key={i}
            type="button"
            className="parts-slot"
            aria-pressed={i === at}
            aria-label={lens ? `Lens ${i + 1}: ${lens.name}` : next ? 'Add a lens' : 'Empty place'}
            disabled={!lens && !next}
            onClick={() => {
              // The end of a drag also counts as a click.
              if (!drag.current.on) onOpen(i);
              drag.current.on = false;
            }}
          >
            {lens ? (
              <LensPicture type={lens.type} size={lens.ring} ring={ring} />
            ) : (
              <span className="parts-slot-free">{next && <Icon of={Plus} size={20} />}</span>
            )}
            <span className="figure">{lens ? pixels(lens) : next ? 'Add' : '\u00a0'}</span>
            <small>{lens ? shortName(lens, i) : '\u00a0'}</small>
          </button>
        );
      })}
    </div>
  );
}

// ----------------------------------------------------------------- the rest

/** What engineering says about each choice for where the lenses go. */
function useRules(
  design: PhoneDesign,
  key: 'arrangement' | 'housing' | 'place',
  options: { id: string }[],
) {
  const { body, camera, inside, display } = design;
  const { lenses, arrangement, housing, place, scale, flash } = camera;
  return useMemo(
    () =>
      verdicts(options, (o) =>
        verdict(design, patch('camera', { [key]: o.id } as Partial<Camera>), (d) => d.camera[key]),
      ),
    // Nothing else changes where the lenses go.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      body,
      lenses,
      arrangement,
      housing,
      place,
      scale,
      flash,
      inside.unlock,
      display.curve,
      key,
      options,
    ],
  );
}

function Layout({ design, choose }: PartProps) {
  const { body, back, camera, inside, name } = design;
  const sets = useRules(design, 'arrangement', choices.arrangement);
  const places = useRules(design, 'place', choices.cameraPlace);
  const shared = { body, back, camera, unlock: inside.unlock };
  return (
    <>
      <div className="parts-group parts-plain">
        <OptionGrid
          label="Arrangement"
          options={choices.arrangement}
          value={camera.arrangement}
          onChange={(id, o) =>
            choose(
              { arrangement: id as Camera['arrangement'] },
              'arrangement',
              `Set the lenses of ${name} to ${inline(o.name)}`,
            )
          }
          year={design.year}
          disabled={(o) => sets.get(o.id)!.blocked}
          variant="compact"
          fill
          picture={(o) => (
            <Tagged tag={sets.get(o.id)!.tag}>
              <BackPicture {...shared} arrangement={o.id as Camera['arrangement']} />
            </Tagged>
          )}
        />
      </div>
      <div className="parts-group">
        <SectionHeading small title="Place on the back" />
        <OptionGrid
          label="Place"
          options={choices.cameraPlace}
          value={camera.place}
          onChange={(id, o) =>
            choose(
              { place: id as Camera['place'] },
              'place',
              `Moved the camera of ${name} to the ${inline(o.name)}`,
            )
          }
          disabled={(o) => places.get(o.id)!.blocked}
          variant="compact"
          fill
          picture={(o) => (
            <Tagged tag={places.get(o.id)!.tag}>
              <BackPicture {...shared} place={o.id as Camera['place']} view="top" />
            </Tagged>
          )}
        />
      </div>
    </>
  );
}

const HousingChoice = memo(function HousingChoice({ design, choose }: PartProps) {
  const { body, back, camera, inside, name } = design;
  const rules = useRules(design, 'housing', choices.housing);
  return (
    <div className="parts-group parts-plain">
      <OptionGrid
        label="Housing"
        options={choices.housing}
        value={camera.housing}
        onChange={(id, o) =>
          choose(
            { housing: id as Camera['housing'] },
            'housing',
            `Chose the camera housing of ${name}: ${inline(o.name)}`,
          )
        }
        year={design.year}
        disabled={(o) => rules.get(o.id)!.blocked}
        variant="compact"
        fill
        picture={(o) => (
          <Tagged tag={rules.get(o.id)!.tag}>
            <BackPicture
              body={body}
              back={back}
              camera={camera}
              unlock={inside.unlock}
              housing={o.id as Camera['housing']}
            />
          </Tagged>
        )}
      />
    </div>
  );
});

function Housing({ design, choose, slide }: PartProps & { slide: Change }) {
  const { body, camera, name } = design;
  const { thick } = useUnits();
  // While a slider moves, the drawings of the housings catch up when there is time.
  const settled = useDeferredValue(design);
  const facts = factsOf(design);
  const front = facts.lensReach - Math.max(...facts.lenses.map((l) => l.depth));
  const need = Math.max(0, Math.ceil((facts.lensReach - body.thickness) * 10 - 1e-6) / 10);
  return (
    <>
      <HousingChoice design={settled} choose={choose} />
      <div className="parts-group">
        <SectionHeading
          small
          title="How far it stands out"
          hint={
            need
              ? `These lenses need a bump of ${thick(need)}.`
              : 'These lenses fit inside the body.'
          }
        />
        <DepthPicture
          thickness={body.thickness}
          bump={camera.bump}
          front={front}
          lenses={facts.lenses}
        />
        <Slider
          label="Bump"
          value={camera.bump}
          {...limits.bump}
          standard={Math.min(limits.bump.max, need)}
          format={thick}
          ends={['Flush', 'Tall']}
          onChange={(bump) => slide({ bump }, 'bump', `Set the camera bump of ${name}`)}
        />
        <Slider
          label="Size of the rings"
          value={camera.scale}
          {...limits.scale}
          standard={1}
          format={(n) => `${Math.round(n * 100)}%`}
          ends={['Discreet', 'Bold']}
          onChange={(scale) => slide({ scale }, 'scale', `Resized the lens rings of ${name}`)}
        />
      </div>
    </>
  );
}

const HOUSING_COLOURS = [
  'True black',
  'Graphite',
  'Slate',
  'Silver',
  'Pure white',
  'Linen',
  'Navy',
  'Pine',
  'Cherry',
  'Tangerine',
  'Sunflower',
  'Sky',
  'Wisteria',
  'Blush',
];
const RING_COLOURS = [
  'Silver',
  'Gunmetal',
  'True black',
  'Raw titanium',
  'Champagne',
  'Gold',
  'Rose gold',
  'Copper',
  'Bronze',
  'Pure white',
  'Signal red',
  'Tangerine',
  'Cobalt',
  'Emerald',
];

function Colours({ design, choose }: PartProps) {
  const { back, frame, camera, name } = design;
  const housing = useMemo(() => coloursFor({ back, frame }, HOUSING_COLOURS), [back, frame]);
  const rings = useMemo(() => coloursFor({ back, frame }, RING_COLOURS), [back, frame]);
  return (
    <>
      {camera.housing === 'none' ? (
        <p className="parts-note">
          There is no housing to colour. The lenses sit straight in the back.
        </p>
      ) : (
        <SwatchGrid
          label="Housing"
          colours={housing}
          value={camera.colour}
          onChange={(colour) => choose({ colour }, 'colour', `Recoloured the camera of ${name}`)}
        />
      )}
      <SwatchGrid
        label="Lens rings"
        colours={rings}
        value={camera.ring}
        onChange={(ring) => choose({ ring }, 'ring', `Recoloured the lens rings of ${name}`)}
      />
    </>
  );
}

function FlashChoice({ design, choose }: PartProps) {
  const { body, back, camera, name } = design;
  return (
    <OptionGrid
      label="Flash"
      options={choices.flash}
      value={camera.flash}
      onChange={(id, o) =>
        choose(
          { flash: id as Camera['flash'] },
          'flash',
          `Chose a flash for ${name}: ${inline(o.name)}`,
        )
      }
      year={design.year}
      fill
      picture={(o) => (
        <BackPicture
          body={body}
          back={back}
          camera={camera}
          flash={o.id as Camera['flash']}
          aspect={4 / 3}
          view="close"
        />
      )}
    />
  );
}

const selfies = [...catalog.selfies].sort(
  (a, b) => Number(!a.quality) - Number(!b.quality) || b.year - a.year,
);

function Selfie({ design, edit, look }: PanelProps) {
  return (
    <OptionGrid
      label="Selfie camera"
      options={selfies}
      value={design.front.selfie}
      onChange={(id, o) => {
        sound('pick');
        edit(
          patch('front', { selfie: id }),
          'front.selfie',
          `Gave ${design.name} a selfie camera: ${o.name}`,
        );
        look('front');
      }}
      year={design.year}
      fill
      picture={(o) => <SelfiePicture id={o.id} quality={o.quality} />}
    />
  );
}
