import { sound } from '../../audio';
import { eachOf, prospectOf, soldBy, tiedIn } from '../../business';
import { useGame } from '../../state/store';
import { exact, signed } from '../kit';
import { dollars } from '../project';
import { Press } from '../project/market/Press';
import { count } from './figures';
import { HOLD, type PageProps } from './page';
import { Panel } from './Panel';

interface StepProps extends PageProps {
  onDone(): void;
}

/** Ending a sale before its time: what comes in at once, beside what the weeks to come would bring. */
export function ClearStep({ product, onDone }: StepProps) {
  const { weeks, end, clearedNow } = prospectOf(product);
  const { phones, cleared } = tiedIn(product);
  const more = end.sold - soldBy(product.tally);
  const difference = clearedNow - end.profit;
  const clear = () => {
    // The page turns to the end by itself, as it does when the last week is over.
    if (!useGame.getState().clearStock(product.design)) return false;
    sound('lock');
    return true;
  };
  const rows: [name: string, now: string, later: string][] = [
    ['Sold to buyers', '0', count(more)],
    ['Sold off', count(phones), count(end.left)],
    ['Fans won', '0', signed(end.fans - product.tally.fans, count)],
    ['Profit at the end', dollars(clearedNow), dollars(end.profit)],
  ];
  return (
    <Panel
      title="Sell off the rest"
      lead={`For ${exact(eachOf(product).cleared)} each, two fifths of their cost.`}
      onBack={onDone}
      className={difference < 0 ? 'product-step product-loss' : 'product-step'}
      foot={
        <Press hold={difference < 0 ? HOLD : 0} terms={`${phones} for ${cleared}`} onDone={clear}>
          {difference < 0 ? 'Hold to sell off' : 'Sell off'} {count(phones)} for {dollars(cleared)}
        </Press>
      }
    >
      <table className="product-ways">
        <caption className="visually-hidden">Selling off today beside waiting</caption>
        <thead>
          <tr>
            <td />
            <th scope="col">Today</th>
            <th scope="col">In {weeks === 1 ? 'a week' : `${weeks} weeks`}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, now, later]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td className="figure">{now}</td>
              <td className="figure">{later}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="product-says">
        {difference < 0
          ? `Waiting is worth ${dollars(-difference)} more. Selling off brings the money today, and ends the sale.`
          : `Waiting would cost ${dollars(difference)}: storage and repairs eat more than the last buyers bring.`}
      </p>
    </Panel>
  );
}
