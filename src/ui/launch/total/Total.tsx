import { ArrowRight, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { sound } from '../../../audio';
import { meaningOf, type Piece, type Product, titleOf } from '../../../business';
import { useGame } from '../../../state/store';
import { Button } from '../../kit';
import { calmMotion } from '../../kit/shared';
import { FirstWeekCard } from './FirstWeekCard';
import { Span } from './Span';
import './total.css';

interface TotalProps {
  product: Product;
  pieces: readonly Piece[];
  onHome(): void;
  onPage(): void;
}

/** Milliseconds between two parts of the sum. */
const STEP = 620;

/** The four marks added up in sight, what they mean, and what the shops make of it. */
export function Total({ product, pieces, onHome, onPage }: TotalProps) {
  const [added, setAdded] = useState(() => (calmMotion() ? pieces.length : 0));
  const [selling, setSelling] = useState(false);
  const products = useGame((s) => s.business!.products);
  const done = added === pieces.length;
  useEffect(() => {
    if (done) return undefined;
    const timer = setTimeout(() => {
      setAdded(added + 1);
      sound(added + 1 === pieces.length ? 'success' : 'stamp');
    }, STEP);
    return () => clearTimeout(timer);
  }, [added, done, pieces.length]);

  const sum = pieces.slice(0, added).reduce((total, { mark }) => total + mark, 0);
  const { low, high } = product.order.score;
  return (
    <section className="total" aria-label="The total" data-done={done || undefined} data-clear>
      <header>
        <div className="total-sum figure" aria-hidden>
          {pieces.map(({ paper, mark }, i) => (
            <span key={paper.id} data-in={i < added || undefined}>
              {i > 0 && <i>+</i>}
              {mark.toFixed(1)}
            </span>
          ))}
        </div>
        <p className="total-score">
          <b className="figure">{sum.toFixed(1)}</b>
          <span>of 10</span>
        </p>
      </header>
      <Span
        from={0}
        to={10}
        expected={product.order.score}
        value={done ? product.score : null}
        label={`You expected ${low.toFixed(1)} to ${high.toFixed(1)}`}
        format={String}
      />
      {selling ? (
        <FirstWeekCard product={product} />
      ) : (
        <div className="total-meaning" role="status">
          {done && (
            <>
              <h2>{titleOf(product.score)}</h2>
              <p>{meaningOf(product, products).join(' ')}</p>
            </>
          )}
        </div>
      )}
      <footer>
        {selling ? (
          <>
            <Button onClick={onPage}>Its page</Button>
            <Button kind="primary" iconEnd={ArrowRight} onClick={onHome}>
              Back to the garage
            </Button>
          </>
        ) : (
          <Button
            kind="primary"
            iconEnd={ChevronRight}
            disabled={!done}
            onClick={() => {
              sound('open');
              setSelling(true);
            }}
          >
            The first week
          </Button>
        )}
      </footer>
    </section>
  );
}
