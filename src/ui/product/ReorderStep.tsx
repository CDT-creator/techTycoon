import { useMemo, useState } from 'react';
import { sound } from '../../audio';
import { type Ahead, mayReorder, type ReorderAnswer, reorderPlan } from '../../business';
import { useGame } from '../../state/store';
import { exact, signed, Slider } from '../kit';
import { dollars } from '../project';
import { Press } from '../project/market/Press';
import { count } from './figures';
import { HOLD, type PageProps } from './page';
import { Panel } from './Panel';
import { SalesChart } from './SalesChart';
import { dayOf } from './words';

/** An order that takes more than a third of the cash takes a longer press as well, as the first one does. */
const LARGE = 1 / 3;

interface StepProps extends PageProps {
  onDone(): void;
}

/** A second order: how many, what it costs, when it comes, and what the curve still has for it. */
export function ReorderStep({ product, business, onDone }: StepProps) {
  const plan = useMemo(() => reorderPlan(product, business), [product, business]);
  const [units, setUnits] = useState(plan ? Math.min(plan.suits, plan.most) : 0);
  if (!plan)
    return (
      <Panel title="Order more" onBack={onDone}>
        <p>{mayReorder(product, business.day)}</p>
      </Panel>
    );
  const answer = plan.at(units);
  const cash = business.money.cash - answer.cost;
  const large = answer.cost > business.money.cash * LARGE;
  const order = () => {
    if (!useGame.getState().reorder(product.design, units)) return false;
    sound('lock');
    onDone();
    return true;
  };
  return (
    <Panel
      title="Order more"
      lead={
        answer.refused ??
        `There on ${dayOf(business, answer.arrives)}: ${whatFor(answer, plan.without)}`
      }
      onBack={onDone}
      className="product-step product-order"
      foot={
        <Press
          hold={large ? HOLD : 0}
          terms={`${units} for ${answer.cost}`}
          disabled={!!answer.refused}
          onDone={order}
        >
          {large ? 'Hold to order' : 'Order'} {count(units)} for {dollars(answer.cost)}
        </Press>
      }
    >
      <Slider
        label="Phones"
        value={units}
        min={plan.least}
        max={Math.max(plan.most, plan.least + 100)}
        step={100}
        standard={plan.suits <= plan.most ? plan.suits : undefined}
        onChange={setUnits}
      />
      <dl className="product-sums">
        <div data-tone={answer.gain < 0 ? 'bad' : 'good'}>
          <dt>{answer.gain < 0 ? 'less profit' : 'more profit'}</dt>
          <dd className="figure">
            {answer.gain < 0 ? dollars(-answer.gain) : signed(answer.gain, dollars)}
          </dd>
        </div>
        <div>
          <dt>each, 5% dearer</dt>
          <dd className="figure">{exact(answer.each)}</dd>
        </div>
        <div data-tone={cash < 0 ? 'bad' : undefined}>
          <dt>{cash < 0 ? 'owed to the bank' : 'left in cash'}</dt>
          <dd className="figure">{dollars(Math.abs(cash))}</dd>
        </div>
      </dl>
      <SalesChart
        low
        product={{ ...product, coming: { units, arrives: answer.arrives } }}
        clock={business}
      />
    </Panel>
  );
}

/** What becomes of the phones that are ordered now, in one line. */
function whatFor({ units, end }: ReorderAnswer, without: Ahead): string {
  const sells = Math.max(0, end.sold - without.sold);
  if (sells >= units) return `all ${count(units)} sell.`;
  if (sells === 0) return 'nobody buys them any more.';
  return `${count(sells)} sell, ${count(units - sells)} are left.`;
}
