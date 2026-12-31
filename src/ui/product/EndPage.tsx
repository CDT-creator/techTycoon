import { ArrowRight } from 'lucide-react';
import { useMemo } from 'react';
import { sound } from '../../audio';
import { type Lesson, lessonsOf, pageOf } from '../../business';
import { stationBy } from '../../design/stations';
import { useGame } from '../../state/store';
import { offerNewPhone } from '../home/starting';
import { Button, exact, Icon, toast } from '../kit';
import { type ObjectId, objects } from '../lab/objects';
import { useWords } from '../project';
import './end.css';
import { doBetter, nextModel, placeText } from './next';
import type { PageId, PageProps } from './page';
import { Panel } from './Panel';
import { ResultBar } from './ResultBar';
import { resultText, spanText } from './words';

interface EndPageProps extends PageProps {
  onPage(page: PageId): void;
}

/** The last page of a phone: what became of it in one picture, and what to do better next time. */
export function EndPage({ product, design, business, onPage }: EndPageProps) {
  const lessons = useMemo(() => lessonsOf(product, design), [product, design]);
  const { profit } = pageOf(product);
  const next = () => {
    const copy = nextModel(design.id);
    if (!copy) return;
    sound('success');
    useGame.getState().go({ name: 'design', id: copy });
    if (lessons.some(({ id, place }) => id !== 'good' && place.at === 'lab'))
      toast({ text: `A white dot marks a bench where ${design.name} has taught something.` });
  };
  return (
    <Panel
      title={`The end of ${design.name}`}
      lead={resultText(product)}
      className="product-end"
      foot={
        <>
          <Button
            onClick={() => {
              sound('open');
              offerNewPhone();
            }}
          >
            Something new
          </Button>
          <Button kind="primary" iconEnd={ArrowRight} onClick={next}>
            Design the next model
          </Button>
        </>
      }
    >
      <button
        type="button"
        className="end-sum"
        data-lost={profit < 0 || undefined}
        onClick={() => {
          sound('tap');
          onPage('money');
        }}
      >
        <strong className="figure">{exact(Math.abs(profit))}</strong>
        <span>{profit < 0 ? 'lost' : 'of profit'}</span>
        <Icon of={ArrowRight} size={17} />
      </button>
      <ResultBar product={product} />
      <section className="end-lessons">
        <header>
          <h3>What it teaches</h3>
          <small>{spanText(product, business)}</small>
        </header>
        <ul>
          {lessons.map((lesson) => (
            <Taught key={lesson.id} lesson={lesson} phone={design.id} />
          ))}
        </ul>
      </section>
    </Panel>
  );
}

const PICTURES: Record<Lesson['id'], ObjectId> = {
  stock: 'stock',
  fit: 'drawing',
  price: 'cost',
  rival: 'rival',
  bugs: 'bug',
  fault: 'factory',
  box: 'carton',
  campaign: 'campaign',
  claim: 'carton',
  good: 'star',
};
const pictureOf = ({ id, place }: Lesson) =>
  objects[id === 'fit' && place.at === 'lab' ? place.bench : PICTURES[id]];

/** One lesson: what happened with its number, what would have helped, and the bench for it. */
function Taught({ lesson, phone }: { lesson: Lesson; phone: string }) {
  const { text, cure, place, id } = lesson;
  const words = useWords();
  const where = id === 'good' ? '' : placeText(place);
  return (
    <li>
      <img src={pictureOf(lesson)} alt="" />
      <div>
        <p>{words(text)}</p>
        <p>{words(cure)}</p>
        {where && (
          <button
            type="button"
            onClick={() => doBetter(phone, place)}
            title={place.at === 'lab' ? stationBy(place.bench).about : undefined}
          >
            Do it better: {where}
            <Icon of={ArrowRight} size={15} />
          </button>
        )}
      </div>
    </li>
  );
}
