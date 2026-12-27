import { type CSSProperties, useMemo, useState } from 'react';
import { sound } from '../../audio';
import { SectionHeading, SegmentedControl } from '../kit';
import { differences, rawRounds, type Round, scoreRounds, tally } from './compare';
import type { Phone } from './phones';
import type { Units } from './spec';
import { fairness } from './verdict';

const MODES = [
  { id: 'scores', label: 'For their year' },
  { id: 'raw', label: 'Raw figures' },
] as const;

/** Every score side by side, who wins it, and what lies behind the largest gaps. */
export function Rounds({ phones, units }: { phones: Phone[]; units: Units }) {
  const [mode, setMode] = useState<(typeof MODES)[number]['id']>('scores');
  const scores = useMemo(() => scoreRounds(phones), [phones]);
  const raw = useMemo(() => rawRounds(phones, units), [phones, units]);
  const rounds = mode === 'scores' ? scores : raw;
  return (
    <section className="compare-section">
      <SectionHeading
        title={mode === 'scores' ? 'Score by score' : 'Figure by figure'}
        hint={tally(phones, rounds)}
      />
      <SegmentedControl
        label="How to compare"
        options={[...MODES]}
        value={mode}
        onChange={(id) => {
          sound('tap');
          setMode(id);
        }}
      />
      <Note phones={phones} raw={mode === 'raw'} />
      <div className="compare-rounds">
        {rounds.map((r) => (
          <RoundRow key={r.id} round={r} phones={phones} />
        ))}
      </div>
    </section>
  );
}

function Note({ phones, raw }: { phones: Phone[]; raw: boolean }) {
  const fair = fairness(phones);
  if (raw)
    return (
      <p className="compare-note">
        Nothing here is adjusted for age. Points are on one scale, on which the best of 2026 is
        about 100.
      </p>
    );
  return fair && <p className="compare-note">{fair}</p>;
}

function RoundRow({ round, phones }: { round: Round; phones: Phone[] }) {
  return (
    <div className="compare-round" data-round={round.id}>
      <h3>
        <span>{round.label}</span>
        <span>{round.result}</span>
      </h3>
      <dl>
        {round.entries.map((e, i) => (
          <div key={phones[i]!.id} data-wins={e.wins || undefined}>
            <dt>{phones[i]!.name}</dt>
            <dd className="figure">{e.shown}</dd>
            <i style={{ '--at': e.share } as CSSProperties} />
          </div>
        ))}
      </dl>
    </div>
  );
}

/** The largest gaps, explained with the reasons behind the scores. */
export function Differences({ phones }: { phones: Phone[] }) {
  const found = useMemo(() => differences(phones), [phones]);
  if (!found.length) return null;
  return (
    <section className="compare-section">
      <SectionHeading title="Where they differ most" />
      {found.map((d) => (
        <div key={d.id} className="compare-why">
          <h3>{d.title}</h3>
          {d.reasons.map((r) => (
            <p key={r.name}>
              <strong>{r.name}</strong> {r.text}
            </p>
          ))}
        </div>
      ))}
    </section>
  );
}
