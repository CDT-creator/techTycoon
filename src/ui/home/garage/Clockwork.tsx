import { useMemo, useState } from 'react';
import { DAY } from '../../../app/clock';
import { sound } from '../../../audio';
import { monthName, type Speed, today, waitingFor } from '../../../business';
import { useGame } from '../../../state/store';
import { cx, toast } from '../../kit';
import { groupKeys } from '../../kit/shared';
import { DatePage } from '../office/DatePage';

const SPEEDS: Speed[] = [1, 2, 4];

/** The date, which opens the calendar, and the keys that let days pass. */
export function Clockwork({ going }: { going: boolean }) {
  const day = useGame((s) => s.business!.day);
  const opened = useGame((s) => s.business!.opened);
  const speed = useGame((s) => s.business!.speed);
  const wanted = useGame((s) => s.running);
  const [reading, setReading] = useState(false);
  const date = useMemo(() => today({ opened, day }), [opened, day]);

  const run = (to: Speed) => {
    const { business, setSpeed, setRunning } = useGame.getState();
    sound('pick');
    setSpeed(to);
    setRunning(true);
    if (waitingFor(business!))
      toast({ text: 'Something waits for you first. Then the days go on.' });
  };
  const pause = () => {
    sound('tap');
    useGame.getState().setRunning(false);
  };
  return (
    <div className="garage-clock" data-going={going || undefined}>
      <button
        type="button"
        className="garage-date"
        aria-haspopup="dialog"
        onClick={() => {
          sound('open');
          setReading(true);
        }}
      >
        <span>{date.weekday.slice(0, 3)}</span>
        <b className="figure">
          {date.day} {monthName(date.month).slice(0, 3)} {date.year}
        </b>
        {/* It begins anew with every day, and the browser moves it without asking the game. */}
        {going && <i key={day} style={{ animationDuration: `${DAY / speed}ms` }} />}
      </button>
      <div
        className="garage-speeds"
        role="radiogroup"
        aria-label="How fast the days pass"
        onKeyDown={(e) => groupKeys(e)}
      >
        <Key name="Pause" on={!wanted} onPick={pause} />
        {SPEEDS.map((s) => (
          <Key key={s} name={`${s}x`} on={wanted && s === speed} onPick={() => run(s)} />
        ))}
      </div>
      {reading && <DatePage onClose={() => setReading(false)} />}
    </div>
  );
}

function Key({ name, on, onPick }: { name: string; on: boolean; onPick(): void }) {
  return (
    <button
      type="button"
      role="radio"
      data-item
      aria-checked={on}
      tabIndex={on ? 0 : -1}
      className={cx(name !== 'Pause' && 'figure')}
      onClick={onPick}
    >
      {name}
    </button>
  );
}
