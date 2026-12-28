import { Pencil } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { sound } from '../../audio';
import { freedomOf, mayScrap, productOf } from '../../business';
import type { PhoneDesign } from '../../design/types';
import { type Screen, useGame } from '../../state/store';
import type { ProductView } from '../device/captions';
import '../device/device.css';
import { edgeOn } from '../device/edgeOn';
import { Facts } from '../device/Facts';
import { HeroTitle, HeroTools } from '../device/Hero';
import { figuresOf } from '../device/phones';
import { PhotoSet } from '../device/PhotoSet';
import { leadsOn, Standing } from '../device/Standing';
import { Actions, type SummaryActions } from '../device/Summary';
import { useHero } from '../device/useHero';
import { useMedia, WIDE } from '../design/useMedia';
import { floorShadow } from '../home/floorShadow';
import { useTurntable } from '../home/useTurntable';
import { Button, Empty, Sheet, toast } from '../kit';
import { ProductPage } from '../product/ProductPage';
import { usePhoneModel } from '../usePhone';

/** The page of a phone: how it sells once it has been in the shops, and before that what it is. */
export function DeviceScreen({ id }: { id: string }) {
  const design = useGame((s) => s.designs.find((d) => d.id === id));
  const business = useGame((s) => s.business);
  const product = productOf(business, id);
  const now = business?.showing[0];
  const unseen = now?.kind === 'launch' && now.design === id;
  if (!design) return <Gone />;
  if (unseen) return <LaunchFirst id={id} />;
  return business && product ? (
    <ProductPage product={product} design={design} business={business} />
  ) : (
    <Drawn design={design} />
  );
}

/** Height of the handle, the buttons and the space above the summary. */
const HEAD = 22 + 76 + 28;
/** Enough of the first heading to show that there is more to pull up. */
const TEASER = 50;

/** Nobody reads the score on the page of a phone before its launch day has been seen. */
function LaunchFirst({ id }: { id: string }) {
  useEffect(() => useGame.getState().replace({ name: 'launch', id }), [id]);
  return null;
}

/** A phone that nobody can buy yet: a draft, a concept, or the one on the bench. */
function Drawn({ design }: { design: PhoneDesign }) {
  const { id } = design;
  const business = useGame((s) => s.business);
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
      <Facts design={design} top={top}>
        <Unfinished design={design} onEdit={actions.edit} />
      </Facts>
    ),
    [top, design, actions],
  );
  const freedom = freedomOf(design, business);
  const boxed = freedom !== 'none' && !leadsOn(design, business);
  const main = design.stage === 'draft' ? 'edit' : boxed ? 'box' : null;
  const head = (
    <>
      <Standing design={design} />
      <Actions actions={actions} main={main} free={freedom === 'all'} id={id} />
    </>
  );
  return (
    <div className={wide ? 'device device-wide' : 'device'} data-view={view}>
      <PhotoSet colour={design.backdrop} />
      <HeroTitle ref={hero.title} design={design} units={units} view={view} />
      <HeroTools
        ref={hero.tools}
        view={view}
        onView={setView}
        onCopy={() => duplicate(design)}
        onScrap={mayScrap(design, business) ? () => scrap(design) : undefined}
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
