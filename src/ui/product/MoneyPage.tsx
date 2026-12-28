import { type CSSProperties, Fragment, useState } from 'react';
import { sound } from '../../audio';
import { type PageLine, type PaymentKind, prospectOf, tiedIn } from '../../business';
import { exact } from '../kit';
import { count } from './figures';
import { ledgerOf, lineStory } from './ledger';
import './ledger.css';
import type { PageProps } from './page';
import { Panel } from './Panel';

const sumText = ({ count: many, each }: PageLine) =>
  many !== undefined && each !== undefined ? `${count(many)} × ${exact(each)}` : 'One bill';

/**
 * The honest page: all that came in and all that went out for this phone. Every line begins where the
 * last one ended, so they can be seen to add up to the one figure at the foot.
 */
export function MoneyPage({ product, business }: PageProps) {
  const [asked, setAsked] = useState<PaymentKind | null>(null);
  const { lines, zero, total } = ledgerOf(product);
  const open = product.closed === null;
  const lost = total < 0;
  return (
    <Panel
      title="The honest page"
      lead="Every cent of this phone. Pay and rent are not in it."
      className="product-money"
    >
      <table className="ledger" style={{ '--zero': zero } as CSSProperties}>
        <caption className="visually-hidden">Money in and money out for this phone</caption>
        <tbody>
          {lines.map((line) => (
            <Fragment key={line.kind}>
              <tr data-in={line.amount > 0 || undefined}>
                <th scope="row">
                  <button
                    type="button"
                    aria-expanded={asked === line.kind}
                    onClick={() => {
                      sound('tap');
                      setAsked(asked === line.kind ? null : line.kind);
                    }}
                  >
                    {line.name}
                    <small className="figure">{sumText(line)}</small>
                  </button>
                </th>
                <td className="ledger-step" aria-hidden>
                  <i style={{ '--from': line.from, '--to': line.to } as CSSProperties} />
                </td>
                <td className="figure">{exact(line.amount)}</td>
              </tr>
              {asked === line.kind && (
                <tr className="ledger-story">
                  <td colSpan={3}>{lineStory(line, product, business.opened)}</td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={2}>
              {open ? 'In minus out, so far' : lost ? 'Lost' : 'Profit'}
            </th>
            <td className="figure" data-lost={(!open && lost) || undefined}>
              {exact(total)}
            </td>
          </tr>
          {open && <Tied product={product} />}
        </tfoot>
      </table>
    </Panel>
  );
}

/** While it sells, the sum at the foot is only half of the story. The other half stands in the warehouse. */
function Tied({ product }: Pick<PageProps, 'product'>) {
  const { phones, cost } = tiedIn(product);
  const { end } = prospectOf(product);
  return (
    <>
      {phones > 0 && (
        <tr className="ledger-more">
          <th scope="row" colSpan={2}>
            Tied up in {count(phones)} phones
          </th>
          <td className="figure">{exact(cost)}</td>
        </tr>
      )}
      {product.tally.weeks.length > 0 && (
        <tr className="ledger-more">
          <th scope="row" colSpan={2}>
            At the end, by the curve
          </th>
          <td className="figure">{exact(end.profit)}</td>
        </tr>
      )}
    </>
  );
}
