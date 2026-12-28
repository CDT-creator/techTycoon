import { ArrowRight } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { sound } from '../../../audio';
import { FIRST_DAY } from '../../../design/days';
import { FIRST_YEAR } from '../../../design/years';
import { useGame } from '../../../state/store';
import { Button } from '../../kit';
import { useRoom } from '../../lab/Backroom';
import '../../lab/lab.css';
import { objects } from '../../lab/objects';
import { usePhoneModel } from '../../usePhone';
import { blankPhone } from '../blank';
import { Era } from '../start/Era';
import '../start/start.css';
import { standingView } from '../start/view';
import { YearDial } from '../start/YearDial';
import { useAir } from '../useAir';
import { useSettled } from '../useSettled';
import { useTurntable } from '../useTurntable';
import { keptPhones, morningOf, saysOf } from './morning';
import './open.css';

/**
 * The year in which the company opens its doors, on 1 January. A new company is asked right after it
 * was founded, and one from before the game had a calendar the first time it comes home.
 */
export function OpeningDay() {
  const company = useGame((s) => s.company);
  const designs = useGame((s) => s.designs);
  const [year, setYear] = useState(FIRST_YEAR);
  // The dial can run past many years a second. The phone waits for it to slow down.
  const calm = useSettled(year, 130);
  const phone = useMemo(
    () => ({ ...blankPhone(calm, FIRST_DAY), id: 'morning', name: 'Model One' }),
    [calm],
  );
  const marks = useMemo(() => new Set(designs.map((d) => d.year)), [designs]);

  useRoom('start');
  const air = useRef<HTMLDivElement>(null);
  useAir(air);
  const model = usePhoneModel(phone);
  useTurntable(model, standingView(phone));
  return (
    <div className="lab start open-day">
      <header className="start-bar">
        <h1>Opening day</h1>
      </header>
      <Era year={year} day={FIRST_DAY} />
      <div ref={air} className="start-air" />
      <YearDial value={year} marks={marks} onChange={setYear} />
      <section className="lab-side start-side" aria-labelledby="open-day">
        <div className="lab-side-body">
          <h2 id="open-day">When does {company?.name ?? 'the company'} open?</h2>
          <p className="open-says">{keptPhones(designs, year) || saysOf(year)}</p>
          <ul className="open-facts" aria-live="polite">
            {morningOf(year).map(({ picture, value, label }) => (
              <li key={picture}>
                <img src={objects[picture]} alt="" />
                <b className="figure">{value}</b>
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </div>
        <footer className="start-go">
          <Button
            kind="primary"
            size="l"
            wide
            iconEnd={ArrowRight}
            onClick={() => {
              sound('success');
              useGame.getState().openBusiness(year);
            }}
          >
            Open on 1 January {year}
          </Button>
        </footer>
      </section>
    </div>
  );
}
