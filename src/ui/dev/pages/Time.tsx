import { useState } from 'react';
import { monthName, today } from '../../../business';
import { FIRST_YEAR, LAST_YEAR } from '../../../design/years';
import { Button, Stepper } from '../../kit';
import { travel, useWorld } from '../act';
import { Row } from '../Row';
import { goToDay, skip, toNext } from '../run/days';
import { type Goal, jump } from '../run/stops';

const SKIPS: [name: string, days: number][] = [
  ['A day', 1],
  ['A week', 7],
  ['A month', 30],
];
const GOALS: [Goal, string][] = [
  ['prototype', 'Prototype'],
  ['lab', 'Test lab'],
  ['sample', 'Factory'],
  ['price', 'Price'],
  ['plan', 'Plan'],
  ['launch', 'Launch evening'],
  ['firstWeek', 'First week'],
  ['lastWeek', 'Last week'],
];
/** The calendar runs on after the last year of the catalogue, as it does in the game. */
const LATEST = LAST_YEAR + 5;
const DAY = 86_400_000;

export function Time() {
  return (
    <>
      <Row name="Let pass" hint="By the rules, day by day. It stops where a phone wants an answer.">
        {SKIPS.map(([name, days]) => (
          <Button key={name} onClick={() => travel(name, (from) => skip(from, days))}>
            {name}
          </Button>
        ))}
        <Button onClick={() => travel('to the next question', toNext)}>To the next question</Button>
      </Row>
      <Row
        name="Go to"
        hint="The phone on the bench, if it has not been there yet. Otherwise that one is shelved for an ordinary phone of today. Questions on the way get the plainest answer."
      >
        {GOALS.map(([goal, name]) => (
          <Button key={goal} onClick={() => travel(name, (from) => jump(from, goal))}>
            {name}
          </Button>
        ))}
      </Row>
      <GoToDate />
    </>
  );
}

function GoToDate() {
  const { business } = useWorld();
  const now = today(business);
  const [year, setYear] = useState(now.year);
  const [month, setMonth] = useState(now.month);
  const [day, setDay] = useState(now.day);
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const date = Math.min(day, last);
  const target = (Date.UTC(year, month - 1, date) - Date.UTC(business.opened, 0, 1)) / DAY;
  const past = target <= business.day;
  return (
    <Row
      name="Go to a date"
      hint={
        past
          ? 'Time only runs forward. The way back is a copy: one is kept before every jump.'
          : 'News is put away on the way, and questions get the plainest answer.'
      }
    >
      <Stepper label="Day" value={date} min={1} max={last} onChange={setDay} />
      <Stepper
        label="Month"
        value={month}
        min={1}
        max={12}
        format={(m) => monthName(m).slice(0, 3)}
        onChange={setMonth}
      />
      <Stepper
        label="Year"
        value={year}
        min={FIRST_YEAR}
        max={LATEST}
        format={String}
        onChange={setYear}
      />
      <Button
        kind="primary"
        disabled={past}
        onClick={() =>
          travel(`${date} ${monthName(month)} ${year}`, (from) => goToDay(from, target))
        }
      >
        Go
      </Button>
    </Row>
  );
}
