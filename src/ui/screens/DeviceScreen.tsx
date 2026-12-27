import { Pencil } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Vector3 } from 'three';
import { sound } from '../../audio';
import type { PhoneDesign } from '../../design/types';
import { type Screen, useGame } from '../../state/store';
import { EDGE_ON } from '../../three/phone/views';
import { aim } from '../../three/studio';
import type { ProductView } from '../device/captions';
import '../device/device.css';
import { HeroTitle, HeroTools } from '../device/Hero';
import { Costs, History } from '../device/Making';
import { figuresOf, type Phone } from '../device/phones';
import { PhotoSet } from '../device/PhotoSet';
import { Points } from '../device/Points';
import { pointsOf } from '../device/pointsOf';
import { Scores } from '../device/Scores';
import { SpecSheet } from '../device/SpecSheet';
import { Actions, Summary, type SummaryActions } from '../device/Summary';
import { useHero } from '../device/useHero';
import { useMedia, WIDE } from '../design/useMedia';
import { floorShadow } from '../home/floorShadow';
import { useTurntable } from '../home/useTurntable';
import { Button, Empty, Sheet, toast } from '../kit';
import { usePhoneModel } from '../usePhone';

export function DeviceScreen({ id }: { id: string }) {
  const design = useGame((s) => s.designs.find((d) => d.id === id));
  return design ? <Product design={design} /> : <Gone />;
}

/** Height of the handle, the buttons and the space above the summary. */
const HEAD = 22 + 76 + 28;
/** Enough of the first heading to show that there is more to pull up. */
const TEASER = 50;

/** The product page for one of the player's phones. */
function Product({ design }: { design: PhoneDesign }) {
  const { id } = design;
  const company = useGame((s) => s.company);
  const units = useGame((s) => s.settings.units);
  const wide = useMedia(WIDE);
  const [view, setView] = useState<ProductView>('whole');
  const model = usePhoneModel(design);
  const hero = useHero(wide);
  useEffect(() => {
    if (model) model.apart = view === 'inside' ? 1 : 0;
  }, [model, view]);
  useTurntable(model, model && (view === 'profile' ? edgeOn(design) : model.viewOf(view)), {
    floor: () => floorShadow(design.body),
  });

  const phone = useMemo<Phone>(
    () => ({ id, name: design.name, design, company, own: true }),
    [id, design, company],
  );
  const figures = figuresOf(design);
  const points = useMemo(() => pointsOf(figures), [figures]);
  const actions = useMemo<SummaryActions>(() => {
    const open = (screen: Screen) => {
      sound('open');
      useGame.getState().go(screen);
    };
    return {
      edit: () => open({ name: 'design', id }),
      box: () => open({ name: 'box', id }),
      unbox: () => open({ name: 'unbox', id }),
      compare: () => open({ name: 'compare', ids: [id] }),
    };
  }, [id]);

  const [top, topHeight] = useHeight();
  const short = useMedia('(max-height: 700px)');
  // Kept as it is while only the view changes.
  const details = useMemo(
    () => (
      <div className="device-details">
        <Summary ref={top} design={design} />
        <Unfinished design={design} onEdit={actions.edit} />
        <Points points={points} />
        <Scores figures={figures} year={design.year} />
        <SpecSheet phone={phone} units={units} />
        <Costs cost={figures.cost} />
        <History design={design} />
      </div>
    ),
    [top, figures, points, design, phone, units, actions],
  );
  const head = <Actions actions={actions} signed={design.stage === 'locked'} />;
  return (
    <div className={wide ? 'device device-wide' : 'device'} data-view={view}>
      <PhotoSet colour={design.backdrop} />
      <HeroTitle ref={hero.title} design={design} units={units} view={view} />
      <HeroTools
        ref={hero.tools}
        view={view}
        onView={setView}
        onCopy={() => duplicate(design)}
        onScrap={() => scrap(design)}
      />
      {wide ? (
        <section className="device-side" aria-label="About this phone" data-clear>
          {head}
          {details}
        </section>
      ) : (
        <Sheet
          label="About this phone"
          header={head}
          stop="peek"
          peek={topHeight && !short ? HEAD + topHeight + TEASER : undefined}
          half={0.62}
          gap={60}
          onHeight={hero.onHeight}
        >
          {details}
        </Sheet>
      )}
    </div>
  );
}

/** The height of an element, kept up to date. */
function useHeight() {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  useLayoutEffect(() => {
    if (!ref.current) return undefined;
    const watch = new ResizeObserver(() => setHeight(ref.current?.offsetHeight ?? 0));
    watch.observe(ref.current);
    return () => watch.disconnect();
  }, []);
  return [ref, height] as const;
}

/** The whole phone from the side, with only a sliver of the screen. */
const edgeOn = ({ body }: PhoneDesign) =>
  aim(new Vector3(), EDGE_ON, 0.06, body.width / 20, (body.height / 10) * 1.09);

/** A phone that cannot be built yet says so before anything else. */
function Unfinished({ design, onEdit }: { design: PhoneDesign; onEdit(): void }) {
  const stops = figuresOf(design).problems.filter((p) => p.level === 'stop');
  const [first] = stops;
  if (!first) return null;
  return (
    <section className="device-unfinished">
      <h2>It cannot be built yet</h2>
      <p>
        {first.title}. {first.detail}
        {stops.length > 1 &&
          ` There ${stops.length === 2 ? 'is 1 more problem' : `are ${stops.length - 1} more problems`}.`}
      </p>
      <Button icon={Pencil} onClick={onEdit}>
        Put it right
      </Button>
    </section>
  );
}

function duplicate({ id, name }: PhoneDesign) {
  const copy = useGame.getState().duplicate(id);
  if (!copy) return;
  sound('success');
  toast({
    text: `Made a copy of ${name}.`,
    action: { label: 'Open it', run: () => useGame.getState().go({ name: 'device', id: copy }) },
  });
}

/** Leaves every screen that shows this phone, then scraps it. It can be brought back. */
function scrap(design: PhoneDesign) {
  sound('close');
  useGame.setState(({ stack }) => {
    const left = stack.filter((s) => !('id' in s && s.id === design.id));
    return { stack: left.length ? left : [{ name: 'home' }] };
  });
  useGame.getState().remove(design.id);
  toast({
    text: `${design.name} is scrapped.`,
    action: {
      label: 'Undo',
      run: () => {
        sound('undo');
        useGame.getState().restore(design);
      },
    },
  });
}

function Gone() {
  return (
    <div className="device-gone">
      <Empty
        title="This phone is no longer here"
        action={
          <Button onClick={() => useGame.setState({ stack: [{ name: 'home' }] })}>Go home</Button>
        }
      >
        It may have been scrapped.
      </Empty>
    </div>
  );
}
