import { Pencil } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Vector3 } from 'three';
import { useStudio, useSubject } from '../../app/studio';
import { sound } from '../../audio';
import type { PhoneDesign } from '../../design/types';
import { type Screen, useGame } from '../../state/store';
import { aim } from '../../three/studio';
import type { ProductView } from '../device/captions';
import '../device/device.css';
import { goBack } from '../device/goBack';
import { HeroTitle, HeroTools } from '../device/Hero';
import { Costs, History } from '../device/Making';
import { figuresOf, type Phone } from '../device/phones';
import { Reviews } from '../device/Reviews';
import { review } from '../device/reviews';
import { Scores } from '../device/Scores';
import { SpecSheet } from '../device/SpecSheet';
import { Actions, Summary, type SummaryActions } from '../device/Summary';
import { useHero } from '../device/useHero';
import { useMedia, WIDE } from '../design/useMedia';
import { Button, Empty, Sheet, toast } from '../kit';
import { useBackdrop, usePhoneModel } from '../usePhone';

export function DeviceScreen({ id }: { id: string }) {
  const design = useGame((s) => s.designs.find((d) => d.id === id));
  return design ? <Product design={design} /> : <Gone />;
}

/** Height of the handle, the buttons and the space above the score. */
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
  const { studio } = useStudio();
  const hero = useHero(wide);
  useSubject(model);
  useBackdrop(design.backdrop);
  useEffect(() => {
    if (!studio || !model) return;
    model.apart = view === 'inside' ? 1 : 0;
    studio.look(view === 'profile' ? edgeOn(design) : model.viewOf(view));
    // A design only changes on other screens, where this one is not open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studio, model, view]);

  const phone = useMemo<Phone>(
    () => ({ id, name: design.name, design, company, own: true }),
    [id, design, company],
  );
  const figures = figuresOf(design);
  const critics = useMemo(() => review(figures), [figures]);
  const actions = useMemo<SummaryActions>(() => {
    const open = (screen: Screen, name: 'tap' | 'open' = 'open') => {
      sound(name);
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
        <Summary ref={top} figures={figures} review={critics} />
        <Unfinished design={design} onEdit={actions.edit} />
        <Reviews review={critics} />
        <Scores figures={figures} year={design.year} />
        <SpecSheet phone={phone} units={units} />
        <Costs cost={figures.cost} />
        <History design={design} />
      </div>
    ),
    [top, figures, critics, design, phone, units, actions],
  );
  return (
    <div className={wide ? 'device device-wide' : 'device'}>
      <HeroTitle
        ref={hero.title}
        design={design}
        onBack={goBack}
        onDuplicate={() => duplicate(design)}
        onScrap={() => scrap(design)}
      />
      <HeroTools ref={hero.tools} design={design} units={units} view={view} onView={setView} />
      {wide ? (
        <section className="device-side" aria-label="About this phone">
          <Actions actions={actions} />
          {details}
        </section>
      ) : (
        <Sheet
          label="About this phone"
          header={<Actions actions={actions} />}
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

/** The whole phone from the side, turned just enough to catch the screen. */
const edgeOn = ({ body }: PhoneDesign) =>
  aim(new Vector3(), 1.3, 0.06, body.width / 20, (body.height / 10) * 1.09);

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
