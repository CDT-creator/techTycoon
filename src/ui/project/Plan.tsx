import { ChevronDown } from 'lucide-react';
import { useBack } from '../../app/back';
import { sound } from '../../audio';
import { LEAST_ORDER, orderStep } from '../../business';
import { useGame } from '../../state/store';
import { ClaimsCard } from '../hands';
import { Icon, measure } from '../kit';
import { Decide } from './Answers';
import { dollars } from './costs';
import { StopFrame } from './Frame';
import { Campaigns, saysOf } from './market/Campaigns';
import './market/market.css';
import { OrderDial } from './market/OrderDial';
import { Outcomes } from './market/Outcomes';
import { planFigures } from './market/planFigures';
import { Press } from './market/Press';
import { profitStory } from './market/profitStory';
import { Reset } from './market/Reset';
import { Result } from './market/Result';
import { Typed } from './market/Typed';
import { useOrder } from './market/useOrder';
import { usePile } from './market/usePile';
import { settle, type StopProps } from './useJob';

/** Milliseconds the button of a large order has to be held. */
const HOLD = 1100;
/** Above this share of the cash an order takes a longer press. */
const LARGE = 1 / 3;

/** How loudly, and how many: the bet itself. */
export function PlanStop({ job }: StopProps) {
  const { design } = job;
  const company = useGame((s) => s.company);
  const o = useOrder(job);
  const { plan, choice, campaign, loud, order, axis, bill, many } = o;
  const { units } = order;
  const { phones } = loud;
  useBack(many ? () => o.goTo('loud') : null);
  const pile = usePile(design, company, units, axis.most);
  const large = order.share > LARGE;

  const price = (
    <button
      type="button"
      className="market-who"
      onClick={() => {
        sound('open');
        useGame.getState().go({ name: 'price' });
      }}
    >
      {design.name} at <b className="figure">${measure(plan.price)}</b>
      <Icon of={ChevronDown} size={14} />
      <span className="visually-hidden">Change the price</span>
    </button>
  );
  const number = (
    <>
      {o.moved && <Reset word="Likely" label="Likely number again" onReset={o.reset} />}
      <Typed label="Phones to order" value={units} format={(n) => measure(n)} onDone={o.type} />
    </>
  );
  const goOn = (
    <Decide
      ready={!!choice.picked}
      onClick={() => {
        sound('open');
        o.goTo('many');
      }}
    >
      {choice.picked === 'none' ? 'Go without one' : `Go with the ${choice.picked} one`}
    </Decide>
  );
  const sign = (
    <>
      <p className="market-copy" data-refused={!!order.refused || undefined}>
        {order.refused ?? 'A copy of the game is kept first. The order itself cannot be undone.'}
      </p>
      <Press
        hold={large ? HOLD : 0}
        terms={`${units} for ${order.cost}, ${campaign} at ${plan.price}`}
        disabled={!!order.refused}
        onDone={() => settle(useGame.getState().order(units, campaign))}
      >
        <span>
          {large ? 'Hold to order' : 'Order'} {measure(units)}
        </span>{' '}
        <span>for {dollars(order.cost)}</span>
      </Press>
    </>
  );
  return (
    <StopFrame
      stop="plan"
      job={job}
      wide
      title={many ? 'How many?' : 'How loudly?'}
      aside={many ? number : price}
      figures={planFigures({
        job,
        plan,
        order,
        loud: loud.cost,
        phones,
        was: o.was,
      })}
      over={
        <>
          <div className="market-claims">
            <ClaimsCard design={design} />
          </div>
          {pile && (
            <p className="market-order-lot">
              1 carton is <b className="figure">{measure(pile.phonesInOne)}</b> phones
            </p>
          )}
        </>
      }
      foot={many ? sign : goOn}
    >
      <div className="market">
        {many ? (
          <>
            <OrderDial
              {...{ axis, bill, phones, order }}
              step={orderStep(phones.middle)}
              least={LEAST_ORDER}
              largest={o.largest}
              onSlide={o.set}
            />
            <Outcomes order={order} />
          </>
        ) : (
          <>
            <Campaigns plan={plan} choice={choice} />
            <Result
              bill={bill}
              phones={phones}
              scale={axis}
              profit={order.ends.middle.profit}
              when={o.moved ? `with ${measure(units)} phones` : 'with just the right order'}
              says={saysOf(campaign, plan)}
              story={() =>
                profitStory({
                  made: units,
                  sold: order.ends.middle.sold,
                  price: plan.price,
                  unitCost: plan.unitCost,
                  spent: plan.spent,
                  campaign: loud.cost,
                  profit: order.ends.middle.profit,
                })
              }
            />
          </>
        )}
      </div>
    </StopFrame>
  );
}
