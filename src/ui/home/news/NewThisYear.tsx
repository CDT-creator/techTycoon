import { ArrowLeft, ArrowRight, Newspaper } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useBack } from '../../../app/back';
import { sound } from '../../../audio';
import { type Arrival, newSoFar, shelvesToday, shortDate } from '../../../business';
import { useGame } from '../../../state/store';
import { Button, Icon, IconButton } from '../../kit';
import { groupKeys } from '../../kit/shared';
import { FirstPage } from './FirstPage';
import { NewsStage } from './NewsStage';
import { PartPicture } from './PartPicture';
import { tryIt } from './tryIt';
import { dateOf } from './when';

/** Everything that has come into the shops this year, the latest first, with the chosen one in the light. */
export function NewThisYear({ year, onAway }: { year: number; onAway(): void }) {
  const business = useGame((s) => s.business!);
  const list = useMemo(() => newSoFar(shelvesToday(business)), [business]);
  const [chosen, setChosen] = useState(list[0]);
  const [reading, setReading] = useState(false);
  const close = () => {
    sound('close');
    setReading(false);
  };
  useBack(reading ? close : null);
  if (reading && chosen)
    return (
      <FirstPage
        arrival={chosen}
        away="Back to the list"
        onAway={close}
        onLab={() => setReading(false)}
      />
    );
  return (
    <>
      <header className="news-bar">
        <IconButton label="Back to the garage" icon={ArrowLeft} word="Garage" onClick={onAway} />
        <h1>New in {year}</h1>
      </header>
      {chosen && <NewsStage arrival={chosen} />}
      <section className="news-side news-list" aria-label="What has arrived" data-clear>
        {list.length ? (
          <Arrivals
            list={list}
            chosen={chosen}
            onChoose={(a) => {
              sound('pick');
              setChosen(a);
            }}
            onRead={() => {
              sound('open');
              setReading(true);
            }}
          />
        ) : (
          <p className="news-none">
            Nothing has arrived since the first of January. The shops are still taking stock.
          </p>
        )}
      </section>
    </>
  );
}

interface ArrivalsProps {
  list: Arrival[];
  chosen: Arrival | undefined;
  onChoose(arrival: Arrival): void;
  onRead(): void;
}

function Arrivals({ list, chosen, onChoose, onRead }: ArrivalsProps) {
  const row = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={row}
      role="radiogroup"
      aria-label="Arrivals, the latest first"
      onKeyDown={(e) => groupKeys(e)}
    >
      {list.map((a, i) => {
        const on = a === chosen;
        const day = dayText(a);
        return (
          <article key={a.key} data-on={on || undefined}>
            {day !== (list[i - 1] && dayText(list[i - 1]!)) && <h2 className="figure">{day}</h2>}
            <button
              type="button"
              role="radio"
              data-item
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              onClick={() => onChoose(a)}
            >
              <PartPicture arrival={a} />
              <b>{a.name}</b>
              <span>{a.label}</span>
              {a.headline && <Icon of={Newspaper} size={17} />}
              {!!a.price && <em className="figure">${a.price.toFixed(2)}</em>}
            </button>
            {on && (
              <div className="news-more">
                <p>{a.blurb}</p>
                {a.headline && (
                  <Button size="s" icon={Newspaper} onClick={onRead}>
                    In the paper
                  </Button>
                )}
                {a.place && (
                  <Button size="s" iconEnd={ArrowRight} onClick={() => tryIt(a)}>
                    Try it in the lab
                  </Button>
                )}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}

/** "26 March". */
const dayText = (arrival: Arrival) => shortDate(dateOf(arrival));
