import { useState } from 'react';
import { sound } from '../../../audio';
import { objects } from '../../lab/objects';
import { useGame } from '../../../state/store';
import { dollars } from '../../project/costs';
import { FansPage } from '../office/FansPage';
import { MoneyPage } from '../office/MoneyPage';
import { Sign } from './Sign';
import { useMoves } from './useMoves';

type Page = 'money' | 'fans';

/** The company in three things: its sign, its money and the people who follow it. */
export function TopBar() {
  const company = useGame((s) => s.company);
  const fans = useGame((s) => s.business!.fans);
  const [page, setPage] = useState<Page | null>(null);
  const open = (next: Page) => {
    sound('open');
    setPage(next);
  };
  const close = () => setPage(null);
  return (
    <div className="garage-bar">
      {company && <Sign company={company} />}
      <Cash onOpen={() => open('money')} />
      <button
        type="button"
        className="garage-figure"
        aria-haspopup="dialog"
        onClick={() => open('fans')}
      >
        <img src={objects.fans} alt="" />
        <b className="figure">{fans.toLocaleString('en-GB')}</b>
        <span>{fans === 1 ? 'fan' : 'fans'}</span>
      </button>
      {page === 'money' && <MoneyPage onClose={close} />}
      {page === 'fans' && <FansPage onClose={close} />}
    </div>
  );
}

/** What there is to spend. Money that moves says for a moment what it was for. */
function Cash({ onOpen }: { onOpen(): void }) {
  const cash = useGame((s) => s.business!.money.cash);
  const moves = useMoves();
  return (
    <button
      type="button"
      className="garage-figure garage-cash"
      aria-haspopup="dialog"
      data-debt={cash < 0 || undefined}
      onClick={onOpen}
    >
      <img src={objects.cash} alt="" />
      <b className="figure">{dollars(cash)}</b>
      <span>{cash < 0 ? 'owed to the bank' : 'in the bank'}</span>
      {moves && (
        <em key={moves.key} className="figure" data-tone={moves.amount < 0 ? 'bad' : 'good'}>
          {moves.amount > 0 ? '+' : ''}
          {dollars(moves.amount)} <i>{moves.name}</i>
        </em>
      )}
    </button>
  );
}
