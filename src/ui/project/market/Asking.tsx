import { type CSSProperties, useMemo } from 'react';
import { askingOf, priceOf, type Range, spendable, wordKnown, yearToday } from '../../../business';
import { sound } from '../../../audio';
import { buyerBy } from '../../../design/buyers';
import { useGame } from '../../../state/store';
import { Button, Dialog, measure } from '../../kit';
import { Face } from '../../lab/sheet/Face';
import { called } from '../../lab/sheet/people';
import { dollars } from '../costs';
import { meaningOf, replyOf } from './reply';
import { crowd } from './say';
import { type Offer, offerFor } from './sums';

/** What an answer of the buyers narrows. */
interface Told {
  phones: Range;
  pays: Range;
}

interface AskingProps {
  offer: Offer;
  price: number;
  onClose(): void;
}

/**
 * Asking buyers before the order: what it costs and how much narrower the forecast gets, and once they
 * have been asked, what they said.
 */
export function Asking({ offer, price, onClose }: AskingProps) {
  const { job, group } = offer;
  const cost = priceOf('market', job.project.year);
  const short = cost > spendable(job.business, yearToday(job.business));
  const who = called(group);
  const asked = job.project.asked === group;
  const [before, after] = useMemo(() => {
    const forecast = askingOf(job);
    return [forecast.before, forecast.after].map((outlook) => ({
      phones: offerFor(job, group, outlook).answer(price).phones,
      pays: outlook.willPay,
    })) as [Told, Told];
  }, [job, group, price]);
  const word = wordKnown(job);
  return (
    <Dialog
      open
      title={asked ? `What ${who} said` : `Ask ${who} first?`}
      onClose={onClose}
      actions={
        asked ? (
          <Button kind="primary" onClick={onClose}>
            Good to know
          </Button>
        ) : (
          <Button
            kind="primary"
            disabled={short}
            onClick={() => sound(useGame.getState().askMarket() ? 'reveal' : 'error')}
          >
            Ask them for {dollars(cost)}
          </Button>
        )
      }
    >
      <div className="market-ask">
        <Face id={group} />
        {asked ? (
          <p>
            <q>{replyOf(group, word)}</q> <small>{buyerBy(group).face}</small>
            <span>{meaningOf(word)}</span>
          </p>
        ) : (
          <p>
            A few hundred of them live with {job.design.name} for a week and say what they make of
            it. It will not change their minds. It only tells you what is in them.
            {short && <span data-refused>Neither the company nor the bank has that much.</span>}
          </p>
        )}
      </div>
      <div className="market-narrows">
        <Narrower
          label="Would buy one"
          before={before.phones}
          after={after.phones}
          say={crowd}
          asked={asked}
        />
        <Narrower
          label="May pay"
          before={before.pays}
          after={after.pays}
          say={(n) => `$${measure(Math.round(n))}`}
          asked={asked}
        />
      </div>
    </Dialog>
  );
}

interface NarrowerProps {
  label: string;
  before: Range;
  after: Range;
  say(n: number): string;
  asked: boolean;
}

/** A forecast without the answer of the buyers, and the shorter stretch that is left of it with one. */
function Narrower({ label, before, after, say, asked }: NarrowerProps) {
  const words = ({ low, high }: Range) => `${say(low)} to ${say(high)}`;
  const wide = Math.max(0.01, before.high - before.low);
  const style = {
    '--from': (after.low - before.low) / wide,
    '--share': (after.high - after.low) / wide,
  } as CSSProperties;
  return (
    <p className="market-narrow">
      <span>{label}</span>
      <span className="figure">{asked ? words(after) : words(before)}</span>
      <i data-asked={asked || undefined} style={style} />
      <small>
        {asked
          ? `It was ${words(before)} before.`
          : `Afterwards a stretch of only ${say(after.high - after.low)}, somewhere in there.`}
      </small>
    </p>
  );
}
