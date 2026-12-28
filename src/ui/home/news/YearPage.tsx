import { House } from 'lucide-react';
import { useMemo } from 'react';
import { dateOn, newsOf, type YearNews } from '../../../business';
import { buyerBy } from '../../../design/buyers';
import { called, capital } from '../../lab/sheet/people';
import { Button } from '../../kit';
import { blankPhone } from '../blank';
import { NewsPhone } from './NewsStage';
import { Paper } from './Paper';

/** Lines there is room for in each column. */
const MOST = 4;
const cost = (n: number) => `$${n.toFixed(2)}`;
/** "1,150", where "1,250 mAh" follows. */
export function bare(was: string, now: string): string {
  const [before, after] = [was, now].map((text) => text.split(/\s/));
  return before!.at(-1) === after!.at(-1) ? before![0]! : was;
}

/** 1 January: what buyers now expect, and what the same phone now costs to make. */
export function YearPage({ year, onAway }: { year: number; onAway(): void }) {
  const news = useMemo(() => newsOf(year), [year]);
  const phone = useMemo(() => ({ ...blankPhone(year, '01-01'), id: `year ${year}` }), [year]);
  const { shifts, bill } = news;
  const dearer = !!bill && bill.now > bill.was;
  return (
    <>
      <NewsPhone design={phone} />
      <p className="news-year figure" aria-hidden>
        {year}
      </p>
      <div className="news-side">
        <Paper
          date={dateOn(year, 0)}
          headline={dearer ? 'More, and for more money' : 'More for less, as every year'}
        >
          <div className="news-columns">
            <Column
              title="People now expect"
              lines={shifts.map((s) => [s.name, bare(s.was, s.now), s.now])}
            />
            {bill && (
              <Column
                title="The same phone costs"
                lines={[
                  ['All of it', cost(bill.was), cost(bill.now)],
                  ...bill.lines.map(({ label, was, now }): Line => [label, cost(was), cost(now)]),
                ]}
              />
            )}
          </div>
          <p>{bill?.notes[0] ?? growing(news)}</p>
        </Paper>
        <div className="news-keys" data-clear>
          <Button kind="primary" icon={House} onClick={onAway}>
            Back to the garage
          </Button>
        </div>
      </div>
    </>
  );
}

type Line = [label: string, was: string, now: string];
const Column = ({ title, lines }: { title: string; lines: Line[] }) => (
  <section>
    <h2>{title}</h2>
    <dl>
      {lines.slice(0, MOST).map(([label, was, now]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd className="figure">
            {was} <i>{'\u2192'}</i> <b>{now}</b>
          </dd>
        </div>
      ))}
    </dl>
  </section>
);

/** Which group there are most new people in, and what they want. */
function growing({ moods }: YearNews): string {
  const { id, growth } = moods.toSorted((a, b) => b.growth - a.growth)[0]!;
  const more = Math.round(growth * 100);
  const who = capital(called(id));
  return `${more > 0 ? `${who} are the fastest growing group, with ${more}% more than last year` : `Most of all there are ${called(id)}`}. They want: “${buyerBy(id).wish}”`;
}
