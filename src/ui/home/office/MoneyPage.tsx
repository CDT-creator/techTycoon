import { useMemo, useState } from 'react';
import { sound } from '../../../audio';
import { creditOf, INTEREST, owed, yearToday } from '../../../business';
import { useGame } from '../../../state/store';
import { Dialog } from '../../kit';
import { objects } from '../../lab/objects';
import { dollars } from '../../project/costs';
import { type BookPage, booksOf } from './books';
import './office.css';

interface MoneyPageProps {
  /** The month to open at, by its key. Without one it is the present one. */
  month?: string;
  onClose(): void;
}

/** What there is, what came in and what went out, month by month, and what the bank would do. */
export function MoneyPage({ month, onClose }: MoneyPageProps) {
  const business = useGame((s) => s.business!);
  const books = useMemo(() => booksOf(business.money.periods), [business.money.periods]);
  const [chosen, setChosen] = useState(month || books[0]?.key);
  const page = books.find((b) => b.key === chosen) ?? books[0]!;
  const top = Math.max(...books.map((b) => Math.max(b.income, -b.costs)), 1);
  const debt = owed(business);
  const credit = dollars(creditOf(yearToday(business)));
  return (
    <Dialog open title="Money" onClose={onClose}>
      <div className="office">
        <div className="office-side">
          <p className="office-sum" data-debt={debt > 0 || undefined}>
            <img src={objects.cash} alt="" />
            <b className="figure">{dollars(business.money.cash)}</b>
            <span>
              {debt
                ? `The bank has stepped in, at ${INTEREST * 100}% a month. It lends up to ${credit}.`
                : `If it ever runs out, the bank steps in with up to ${credit}, at ${INTEREST * 100}% a month.`}
            </span>
          </p>
          <ul className="office-months" aria-label="Months">
            {books.map((b, i) => (
              <li key={b.key}>
                <button
                  type="button"
                  aria-pressed={b === page}
                  onClick={() => {
                    sound('tap');
                    setChosen(b.key);
                  }}
                >
                  <b>{i ? b.title : `${b.title} so far`}</b>
                  <Bars page={b} top={top} />
                  <span className="figure" data-tone={b.change < 0 ? 'bad' : 'good'}>
                    {signed(b.change)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <section className="office-page" aria-live="polite">
          <h3>{page.title}</h3>
          <dl className="office-lines">
            {page.lines.map((line) => (
              <div key={line.kind}>
                <dt>{line.name}</dt>
                <dd className="figure" data-tone={line.amount > 0 ? 'good' : undefined}>
                  {signed(line.amount)}
                </dd>
              </div>
            ))}
            <div data-total>
              <dt>{page.change < 0 ? 'Less than before' : 'More than before'}</dt>
              <dd className="figure">{signed(page.change)}</dd>
            </div>
          </dl>
        </section>
      </div>
    </Dialog>
  );
}

const signed = (cents: number) => `${cents > 0 ? '+' : ''}${dollars(cents)}`;

/** Money in over money out, to one scale for all months. */
function Bars({ page, top }: { page: BookPage; top: number }) {
  const width = (sum: number) => `${Math.max(sum ? 2 : 0, (Math.abs(sum) / top) * 100)}%`;
  return (
    <i className="office-bars" aria-hidden>
      <i style={{ width: width(page.income) }} />
      <i style={{ width: width(page.costs) }} />
    </i>
  );
}
