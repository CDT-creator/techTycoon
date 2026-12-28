import { ArrowLeft, Camera, type LucideIcon, PackageOpen, Scale } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { sound } from '../../audio';
import { type Business, pageOf, type Product, type Showing } from '../../business';
import type { PhoneDesign } from '../../design/types';
import { type Screen, useGame } from '../../state/store';
import { PhoneApart, PhoneBack, PhoneEdge, PhoneFront } from '../design/icons';
import { type ProductView, views } from '../device/captions';
import { edgeOn } from '../device/edgeOn';
import { goBack } from '../device/goBack';
import { PhotoSet } from '../device/PhotoSet';
import { floorShadow } from '../home/floorShadow';
import { useAir } from '../home/useAir';
import { useTurntable } from '../home/useTurntable';
import { Icon, IconButton } from '../kit';
import '../lab/lab.css';
import { objects } from '../lab/objects';
import { StoryPanel } from '../project/Story';
import { NotSaved } from '../saves';
import { usePhoneModel } from '../usePhone';
import { type FigureId, figuresFor } from './figures';
import { leftAt, type PageId, type StepId } from './page';
import './product.css';
import { Rail } from './Rail';
import { Side } from './Side';
import { stateText } from './words';

interface ProductPageProps {
  product: Product;
  design: PhoneDesign;
  business: Business;
}

/**
 * The page of a phone that is in the shops or was: the phone itself in its own colour, what it has
 * done so far beside it, and on the dark side how it sells, where the money went and what was
 * written about it.
 */
export function ProductPage({ product, design, business }: ProductPageProps) {
  const { id } = design;
  const closed = product.closed !== null;
  const [page, setPage] = useState<PageId>(() => leftAt.get(id) ?? (closed ? 'end' : 'sales'));
  const [step, setStep] = useState<StepId | null>(null);
  const [asked, setAsked] = useState<FigureId | null>(null);
  const [view, setView] = useState<ProductView>('whole');

  const air = useRef<HTMLDivElement>(null);
  useAir(air);
  const model = usePhoneModel(design);
  useEffect(() => {
    if (model) model.apart = view === 'inside' ? 1 : 0;
  }, [model, view]);
  useTurntable(model, model && (view === 'profile' ? edgeOn(design) : model.viewOf(view)), {
    floor: () => floorShadow(design.body),
  });

  const goTo = useCallback(
    (to: PageId) => {
      leftAt.set(id, to);
      setAsked(null);
      setStep(null);
      setPage(to);
    },
    [id],
  );
  useEnd(product, goTo);
  const closeStory = useCallback(() => setAsked(null), []);

  const figures = figuresFor(product);
  const story = figures.find((f) => f.id === asked)?.story();
  return (
    <div className="lab product" data-view={view}>
      <PhotoSet colour={design.backdrop} />
      <Rail page={page} closed={closed} onOpen={goTo} />
      <header className="lab-bar">
        <IconButton label="Go back" icon={ArrowLeft} word="Back" onClick={goBack} />
        <div>
          <h1 title={design.name} dir="auto" data-long={design.name.length > 9 || undefined}>
            {design.name}
          </h1>
          <p className="figure">{stateText(product)}</p>
        </div>
      </header>
      <ul className="lab-readouts product-figures" aria-label="What it has done so far">
        {figures.map((f) => (
          <li key={f.id} data-over={f.over || undefined}>
            <button
              type="button"
              data-figure={f.id}
              onClick={() => {
                sound('tap');
                setAsked(f.id);
              }}
            >
              <img src={objects[f.picture]} alt="" />
              <span>
                <b className="figure">
                  {f.text}
                  {f.unit && <small> {f.unit}</small>}
                </b>
                <i>{f.label}</i>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div ref={air} className="product-air" />
      <NotSaved className="lab-lost" />
      <Tools id={id} view={view} onView={setView} />
      <Side
        page={page}
        step={step}
        product={product}
        design={design}
        business={business}
        onPage={goTo}
        onStep={setStep}
      />
      {story && <StoryPanel story={story} onClose={closeStory} />}
    </div>
  );
}

/**
 * When a sale is over, by itself or because the player ended it, the story of all of it comes first. The clock
 * may be waiting for that. Being here is having seen it.
 */
function useEnd(product: Product, goTo: (page: PageId) => void) {
  const { design, closed } = product;
  const lost = pageOf(product).profit < 0;
  const over = closed !== null;
  const wasOver = useRef(over);
  const waits = useGame((s) => isEndOf(s.business?.showing[0], design));
  useEffect(() => {
    if (waits || (over && !wasOver.current)) {
      sound(lost ? 'close' : 'success');
      goTo('end');
    }
    wasOver.current = over;
    // Read afresh, so that nothing else is ever put away unseen.
    const { business, seen } = useGame.getState();
    if (isEndOf(business?.showing[0], design)) seen();
  }, [waits, over, lost, design, goTo]);
}
const isEndOf = (showing: Showing | undefined, design: string) =>
  showing?.kind === 'closed' && showing.design === design;

const LOOKS: Record<ProductView, LucideIcon> = {
  whole: PhoneFront,
  back: PhoneBack,
  profile: PhoneEdge,
  camera: Camera,
  inside: PhoneApart,
};

interface ToolsProps {
  id: string;
  view: ProductView;
  onView(view: ProductView): void;
}

/** The film of its box, a comparison, and the places to stand. As in the lab, a word under every picture. */
function Tools({ id, view, onView }: ToolsProps) {
  const open = (screen: Screen) => {
    sound('open');
    useGame.getState().go(screen);
  };
  const look = (to: ProductView) => {
    const shut = to === view && to === 'inside';
    sound(to === 'inside' && !shut ? 'open' : 'tap');
    onView(shut ? 'whole' : to);
  };
  return (
    <div className="lab-tools">
      <div>
        <button type="button" onClick={() => open({ name: 'unbox', id })}>
          <Icon of={PackageOpen} />
          <span>Unbox</span>
        </button>
        <button type="button" onClick={() => open({ name: 'compare', ids: [id] })}>
          <Icon of={Scale} />
          <span>Compare</span>
        </button>
      </div>
      <div role="group" aria-label="View">
        {views.map((v) => (
          <button key={v.id} type="button" aria-pressed={v.id === view} onClick={() => look(v.id)}>
            <Icon of={LOOKS[v.id]} />
            <span>{v.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
