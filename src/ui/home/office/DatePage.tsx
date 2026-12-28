import { Newspaper } from 'lucide-react';
import { useMemo } from 'react';
import { dateOn, dateText, shortDate, today, yearToday } from '../../../business';
import { useGame } from '../../../state/store';
import { Button, Dialog } from '../../kit';
import { objects } from '../../lab/objects';
import { dollars } from '../../project/costs';
import { comingUp } from '../garage/coming';
import { go } from '../garage/go';
import { inDays } from '../garage/words';
import './office.css';

/** What is coming: stops of the phone on the bench, weeks of sales that are counted, and bills. */
export function DatePage({ onClose }: { onClose(): void }) {
  const business = useGame((s) => s.business!);
  const designs = useGame((s) => s.designs);
  const list = useMemo(() => comingUp(business, designs), [business, designs]);
  const date = today(business);
  const age = date.year - business.opened;
  return (
    <Dialog open title={`${date.weekday}, ${dateText(date)}`} onClose={onClose}>
      <div className="office-one">
        <header>
          <p className="k-hint">
            {business.day === 0
              ? 'The first day. Everything that is agreed stands here, with its bills.'
              : `Day ${(business.day + 1).toLocaleString('en-GB')} of the company${
                  age ? `, in its ${ordinal(age + 1)} year` : ''
                }. This is what is agreed so far.`}
          </p>
          <Button
            size="s"
            icon={Newspaper}
            onClick={() => {
              onClose();
              go({ name: 'news', year: yearToday(business) });
            }}
          >
            New this year
          </Button>
        </header>
        <ol className="office-coming" aria-label="What is coming">
          {list.map((c) => (
            <li key={c.key}>
              <img src={objects[c.picture]} alt="" />
              <time className="figure">{shortDate(dateOn(business.opened, c.day))}</time>
              <b>{c.what}</b>
              <span dir="auto">{c.about}</span>
              <span className="figure">{c.costs ? dollars(-c.costs) : ''}</span>
              <small>{inDays(c.day - business.day)}</small>
            </li>
          ))}
        </ol>
      </div>
    </Dialog>
  );
}

const ordinal = (n: number) => {
  const last = n % 10;
  const teen = n % 100 > 10 && n % 100 < 14;
  return `${n}${!teen && last === 1 ? 'st' : !teen && last === 2 ? 'nd' : !teen && last === 3 ? 'rd' : 'th'}`;
};
