import type { ReactNode } from 'react';
import { dateText, type GameDate } from '../../../business';

interface PaperProps {
  date: GameDate;
  headline: string;
  children: ReactNode;
}

/** The front page of the evening paper, on the desk of whoever has to fill it. */
export function Paper({ date, headline, children }: PaperProps) {
  return (
    <article className="news-paper">
      <header>
        <b>The Evening Solder</b>
        <span>
          <i>{date.weekday}, </i>
          {dateText(date)}
        </span>
      </header>
      <h1>{headline}</h1>
      {children}
    </article>
  );
}
