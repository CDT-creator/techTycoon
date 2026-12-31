import { useState } from 'react';
import { sound } from '../../../audio';
import { changeTest, hasEveryPart, withEveryPart } from '../../../state/dev';
import { useGame } from '../../../state/store';
import { Button, money, Toggle } from '../../kit';
import { changeCompany, useWorld, worldNow } from '../act';
import { Row } from '../Row';
import { stocked, withCash } from '../run/stock';

const CASH = [0, 100_000, 1_000_000, 10_000_000, 1_000_000_000];
const FANS = [0, 1_000, 50_000, 1_000_000];
/** More than any company here could ever count. */
const MOST = 100_000_000_000;

const setCash = (dollars: number) => changeCompany((b) => withCash(b, dollars * 100));
const setFans = (fans: number) => changeCompany((b) => ({ ...b, fans }));

function stockEverything(on: boolean) {
  const { diary } = useGame.getState();
  const designs = stocked(worldNow(), on);
  const done = changeTest(useGame, { designs, diary: withEveryPart(diary, on) });
  sound(done ? 'success' : 'error');
}

export function Stock() {
  const { business } = useWorld();
  const every = useGame(hasEveryPart);
  return (
    <>
      <Row
        name="Cash"
        hint={`Now ${money(business.money.cash / 100)}. It counts as money from the opening.`}
      >
        {CASH.map((dollars) => (
          <Button key={dollars} onClick={() => setCash(dollars)}>
            {money(dollars).replace('.00', '')}
          </Button>
        ))}
        <Amount label="Cash in dollars" onSet={setCash} />
      </Row>
      <Row name="Fans" hint={`Now ${business.fans.toLocaleString('en-GB')}.`}>
        {FANS.map((fans) => (
          <Button key={fans} onClick={() => setFans(fans)}>
            {fans.toLocaleString('en-GB')}
          </Button>
        ))}
        <Amount label="Number of fans" onSet={setFans} />
      </Row>
      <Row name="Parts">
        <Toggle
          label="Every part, whatever the year"
          hint="For all phones that are still being drawn, and those begun later. One on the bench or in the shops stays as it is."
          checked={every}
          onChange={stockEverything}
        />
      </Row>
    </>
  );
}

/** Any whole number, typed. */
function Amount({ label, onSet }: { label: string; onSet(amount: number): void }) {
  const [text, setText] = useState('');
  const amount = Number(text);
  const fine = text !== '' && Number.isInteger(amount) && amount <= MOST;
  return (
    <span className="dev-amount">
      <input
        inputMode="numeric"
        aria-label={label}
        placeholder="or type it"
        value={text}
        onChange={(e) => setText(e.target.value.replace(/\D/g, ''))}
      />
      <Button disabled={!fine} onClick={() => onSet(amount)}>
        Set
      </Button>
    </span>
  );
}
