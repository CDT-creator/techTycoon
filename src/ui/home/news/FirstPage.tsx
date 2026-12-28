import { ArrowRight, House } from 'lucide-react';
import { useMemo } from 'react';
import { type Arrival, headlineOf } from '../../../business';
import { useGame } from '../../../state/store';
import { Button } from '../../kit';
import { type Meaning, meaningOf } from './meaning';
import { NewsStage } from './NewsStage';
import { Paper } from './Paper';
import { tryIt } from './tryIt';
import { dateOf } from './when';

interface FirstPageProps {
  arrival: Arrival;
  /** Where the quiet button leads: "Back to the garage". */
  away: string;
  onAway(): void;
  onLab(): void;
}

/** A real first: what came, in the light, one dry sentence, and what it would do to a phone of yours. */
export function FirstPage({ arrival, away, onAway, onLab }: FirstPageProps) {
  const business = useGame((s) => s.business!);
  const designs = useGame((s) => s.designs);
  const { key, name, price } = arrival;
  const headline = headlineOf(key);
  const meaning = useMemo(
    () => meaningOf(arrival, designs, business),
    [arrival, designs, business],
  );
  return (
    <>
      <NewsStage arrival={arrival} />
      <div className="news-side">
        <Paper date={dateOf(arrival)} headline={headline?.title ?? name}>
          <p className="news-dek">{headline?.text ?? arrival.blurb}</p>
          <section className="news-means">
            <h2>
              <span>
                {name}
                {meaning && `, ${meaning.where}`}
              </span>
              {!!price && <span className="figure">${price.toFixed(2)}</span>}
            </h2>
            {meaning && <Means {...meaning} />}
          </section>
        </Paper>
        <div className="news-keys" data-clear>
          <Button icon={House} onClick={onAway}>
            {away}
          </Button>
          <Button
            kind="primary"
            iconEnd={ArrowRight}
            onClick={() => {
              onLab();
              tryIt(arrival);
            }}
          >
            Try it in the lab
          </Button>
        </div>
      </div>
    </>
  );
}

const Means = ({ lines, says }: Meaning) => (
  <>
    <dl>
      {lines.map(({ label, was, now }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd className="figure">
            {was && (
              <>
                {was} <i>{'\u2192'}</i>{' '}
              </>
            )}
            <b>{now}</b>
          </dd>
        </div>
      ))}
    </dl>
    <p>{says}</p>
  </>
);
