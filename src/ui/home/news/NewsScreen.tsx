import { useState } from 'react';
import { useBack } from '../../../app/back';
import { sound } from '../../../audio';
import { arrivalOf, type Showing, yearToday } from '../../../business';
import { useGame } from '../../../state/store';
import { useRoom } from '../../lab/Backroom';
import { FirstPage } from './FirstPage';
import './news.css';
import { NewThisYear } from './NewThisYear';
import { YearPage } from './YearPage';

type News = Extract<Showing, { kind: 'first' | 'year' }>;
/** What the clock stands still for, if it is something in the paper. */
function inThePaper(): News | null {
  const showing = useGame.getState().business?.showing[0];
  return showing?.kind === 'first' || showing?.kind === 'year' ? showing : null;
}

/**
 * The newsroom. It opens at what the clock has stopped for: a real first, or what a new year brings. Whoever
 * comes by on their own finds everything that has arrived this year.
 */
export function NewsScreen({ year }: { year: number }) {
  useRoom('newsroom');
  // The page stays while the player leaves, though the company has put it away by then.
  const [news, setNews] = useState(inThePaper);
  const seen = () => {
    if (news) useGame.getState().seen(news);
  };
  const leave = () => {
    sound('close');
    seen();
    const next = news && inThePaper();
    if (next) setNews(next);
    else useGame.getState().back();
  };
  // The phone's own Back button has seen it as well.
  useBack(news ? leave : null);
  const arrival =
    news?.kind === 'first' && arrivalOf(news.part, yearToday(useGame.getState().business!));
  return (
    <div className="news" key={arrival ? arrival.key : news?.kind}>
      {arrival ? (
        <FirstPage arrival={arrival} away="Back to the garage" onAway={leave} onLab={seen} />
      ) : news?.kind === 'year' ? (
        <YearPage year={news.year} onAway={leave} />
      ) : (
        <NewThisYear year={year} onAway={leave} />
      )}
    </div>
  );
}
