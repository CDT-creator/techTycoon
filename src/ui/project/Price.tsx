import { ChevronDown, MessageCircle, MessageCircleQuestion } from 'lucide-react';
import { useState } from 'react';
import { useBack } from '../../app/back';
import { sound } from '../../audio';
import type { Neighbour } from '../../business';
import { buyerBy } from '../../design/buyers';
import type { BuyerId } from '../../design/types';
import { useGame } from '../../state/store';
import { Button, Icon, measure } from '../kit';
import { Face } from '../lab/sheet/Face';
import { called } from '../lab/sheet/people';
import { Decide } from './Answers';
import { StopFrame } from './Frame';
import { Asking } from './market/Asking';
import { billBefore } from './market/bill';
import { Groups } from './market/Groups';
import './market/market.css';
import { priceFigures } from './market/priceFigures';
import { PriceShelf } from './market/PriceShelf';
import { profitStory } from './market/profitStory';
import { Reset } from './market/Reset';
import { Result } from './market/Result';
import { Tag } from './market/Tag';
import { Typed } from './market/Typed';
import { usePricing } from './market/usePricing';
import { useChoice } from './useChoice';
import { settle, type StopProps } from './useJob';
import { useStagePhone } from './useStagePhone';

type Step = 'who' | 'price';
/** Where each phone was left, for coming back from a comparison. */
const leftIn = new Map<string, Step>();

/** Who is it for, and for how much? Both stay open until the order is signed. */
export function PriceStop({ job }: StopProps) {
  const { design, project } = job;
  const company = useGame((s) => s.company);
  // Reopened from the launch plan, it is the price that is asked about.
  const reopened = project.waits === 'plan';
  const [step, setStep] = useState<Step>(
    () => leftIn.get(design.id) ?? (reopened ? 'price' : 'who'),
  );
  const goTo = (to: Step) => {
    sound('open');
    leftIn.set(design.id, to);
    setStep(to);
  };
  const pricing = step === 'price';
  useBack(pricing && !reopened ? () => goTo('who') : null);
  useStagePhone(design, 'whole');
  const [asking, setAsking] = useState(false);

  const choice = useChoice<BuyerId>(design.aim);
  const p = usePricing(job, choice, pricing);
  const { offer, card, price, now, hill } = p;
  const { name, wish, face } = buyerBy(card.id);
  const asked = project.asked === card.id;
  const compare = (rival: Neighbour) => {
    sound('open');
    useGame.getState().go({ name: 'compare', ids: [design.id, rival.design.id] });
  };

  const forWhom = (
    <button type="button" className="market-who" onClick={() => goTo('who')}>
      <Face id={card.id} round />
      {name}
      <Icon of={ChevronDown} size={14} />
      <span className="visually-hidden">Choose other buyers</span>
    </button>
  );
  const number = (
    <>
      {price !== offer.fair && !p.held && (
        <Reset word="Fair" label="Fair price again" onReset={() => p.set(offer.fair)} />
      )}
      <Typed
        label="Price in the shop"
        value={price}
        format={(n) => `$${measure(n)}`}
        onDone={p.set}
      />
    </>
  );
  const ask = (
    <Button
      icon={asked ? MessageCircle : MessageCircleQuestion}
      onClick={() => {
        sound('open');
        setAsking(true);
      }}
    >
      {asked ? 'What they said' : 'Ask them first'}
    </Button>
  );
  const goOn = pricing ? (
    <Decide
      onClick={() =>
        reopened ? useGame.getState().back() : settle(useGame.getState().settlePrice())
      }
    >
      Go with ${measure(price)}
    </Decide>
  ) : (
    <Decide
      onClick={() => {
        useGame.getState().aimAt(choice.picked!);
        goTo('price');
      }}
    >
      Set a price for {called(choice.picked!)}
    </Decide>
  );
  return (
    <StopFrame
      stop="price"
      job={job}
      wide
      title={pricing ? 'At what price?' : 'Who is it for?'}
      aside={
        pricing && (
          <>
            {forWhom}
            {number}
          </>
        )
      }
      figures={priceFigures(offer, card, now, p.was)}
      over={<Tag price={price} name={design.name} />}
      foot={
        <>
          {pricing && ask}
          {goOn}
        </>
      }
    >
      <div className="market">
        {hill ? (
          <PriceShelf
            {...{ offer, company, hill, price }}
            onSlide={p.set}
            onHeld={p.setHeld}
            rivals={[card.below, card.above].filter((r) => r !== undefined)}
            onRival={compare}
          />
        ) : (
          <Groups cards={p.cards} choice={choice} />
        )}
        <Result
          bill={billBefore(now, offer.spent, offer.unitCost)}
          phones={now.phones}
          scale={p.scale}
          profit={now.profit.middle}
          when="with just the right order"
          says={pricing ? p.why : `\u201c${wish}\u201d ${face}`}
          story={() =>
            profitStory({
              made: now.phones.middle,
              sold: now.phones.middle,
              price,
              unitCost: offer.unitCost,
              spent: offer.spent,
              campaign: 0,
              profit: now.profit.middle,
            })
          }
        />
      </div>
      {asking && <Asking offer={offer} price={price} onClose={() => setAsking(false)} />}
    </StopFrame>
  );
}
