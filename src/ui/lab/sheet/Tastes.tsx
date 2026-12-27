import type { Taste } from '../../../design/engineering';
import { measure, signed } from '../../kit';
import './tastes.css';

/** Points of Fit, as fine as the rules count them. */
export const inHundredths = (n: number) => measure(n, 0.01);
export const points = (n: number) => signed(n, inHundredths);

/** What a group of buyers likes or minds about a phone, in its own words, strongest first. */
export const Tastes = ({ tastes }: { tastes: Taste[] }) => (
  <ul className="tastes">
    {tastes.map((t) => (
      <Said key={t.text} taste={t} as="li" />
    ))}
  </ul>
);

/** One of them: "−1.20 It has to sell for $966, and they stop at $310." */
export const Said = ({ taste, as: Tag = 'span' }: { taste: Taste; as?: 'li' | 'span' }) => (
  <Tag className="taste" data-tone={taste.effect > 0 ? 'good' : 'bad'}>
    <b className="figure">{points(taste.effect)}</b> <span>{taste.text}</span>
  </Tag>
);
