import { Check, PackageMinus, PackagePlus } from 'lucide-react';
import { sound } from '../../audio';
import { mayReorder } from '../../business';
import { useGame } from '../../state/store';
import { Button } from '../kit';
import type { PageProps, StepId } from './page';
import { Panel } from './Panel';
import { SalesChart } from './SalesChart';
import { salesLead } from './words';

interface SalesPageProps extends PageProps {
  onStep(step: StepId): void;
}

/** How it sells: week by week against the forecast, the stock running down, and what can be done about it. */
export function SalesPage({ product, business, onStep }: SalesPageProps) {
  const { closed, tally, coming } = product;
  // Before the first week is counted nobody knows more than the forecast, and that has been acted on.
  const decide = closed === null && tally.weeks.length > 0;
  const open = (step: StepId) => {
    sound('open');
    onStep(step);
  };
  const late = decide ? mayReorder(product, business.day) : null;
  const waiting = tally.stock + (coming?.units ?? 0);
  return (
    <Panel
      title={closed === null ? 'How it sells' : 'How it sold'}
      lead={salesLead(product, business)}
      className="product-sales"
      foot={
        decide && (
          <>
            {waiting > 0 && (
              <Button icon={PackageMinus} onClick={() => open('clear')}>
                Sell off the rest
              </Button>
            )}
            {!late ? (
              <Button icon={PackagePlus} onClick={() => open('reorder')}>
                Order more
              </Button>
            ) : waiting ? (
              <p>{late}</p>
            ) : (
              // Nothing left to sell and no time for more, so nothing is lost by ending it here.
              <Button icon={Check} onClick={() => useGame.getState().clearStock(product.design)}>
                Close the sale
              </Button>
            )}
          </>
        )
      }
    >
      <SalesChart product={product} clock={business} />
    </Panel>
  );
}
