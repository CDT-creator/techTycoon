import { type ReactNode, useLayoutEffect, useMemo, useRef } from 'react';
import type { Day } from '../../../design/days';
import type { Company, PhoneDesign } from '../../../design/types';
import { factsOf, figuresOf } from '../../design/figures';
import { measure, money, SectionHeading } from '../../kit';
import { OptionCard } from '../../kit/OptionCard';
import { centreIn, groupKeys, reveal, useEdges } from '../../kit/shared';
import { Photo } from '../Photo';
import { agedIn, shotOf, type Start, startIn, starts } from './choice';
import { News } from './News';

const pictureOf = (design: PhoneDesign, company: Company | null) => (
  <Photo {...shotOf(design, company)} />
);

interface FreshProps {
  /** The year once the dial has slowed down, because every picture takes a moment. */
  year: number;
  /** Today, where it is the year the company lives in. */
  day?: Day;
  klass: Start;
  company: Company | null;
  onPick(klass: Start): void;
}

/** A sound, ordinary phone of the year in one of three classes, or next to nothing, and what was new. */
export function Fresh({ year, day, klass, company, onPick }: FreshProps) {
  const phone = startIn({ year, day }, klass);
  const { battery } = figuresOf(phone);
  const { screen } = factsOf(phone);
  return (
    <>
      <div
        className="start-classes"
        role="radiogroup"
        aria-label="What it is built from"
        onKeyDown={groupKeys}
      >
        {starts.map(({ id, name }) => {
          const design = startIn({ year, day }, id);
          return (
            <OptionCard
              key={id}
              id={id}
              name={name}
              figure={money(Math.round(figuresOf(design).cost.total)).replace('.00', '')}
              picture={pictureOf(design, company)}
              fill
              variant="compact"
              selected={id === klass}
              tabIndex={id === klass ? 0 : -1}
              onPick={() => onPick(id)}
            />
          );
        })}
      </div>
      <div className="start-says">
        <p>{starts.find((s) => s.id === klass)!.text}</p>
        <p className="figure">
          {[
            `${screen.diagonal.toFixed(1)}-inch screen`,
            measure(phone.inside.battery, 1, 'mAh'),
            `${measure(battery.hours, 0.1, 'hours')} of use`,
          ].join(', ')}
        </p>
      </div>
      <News year={year} day={day} />
    </>
  );
}

interface YoursProps {
  designs: PhoneDesign[];
  chosen: PhoneDesign;
  year: number;
  company: Company | null;
  onPick(design: PhoneDesign): void;
}

/** A phone of your own, copied whole, and what has aged about it since. */
export function Yours({ designs, chosen, year, company, onPick }: YoursProps) {
  const aged = useMemo(() => agedIn(chosen, year), [chosen, year]);
  return (
    <>
      <Row label="Your phones" chosen={chosen.id}>
        {designs.map((d) => (
          <OptionCard
            key={d.id}
            id={d.id}
            name={d.name}
            figure={String(d.year)}
            picture={pictureOf(d, company)}
            fill
            variant="compact"
            selected={d.id === chosen.id}
            tabIndex={d.id === chosen.id ? 0 : -1}
            onPick={() => onPick(d)}
          />
        ))}
      </Row>
      <div className="start-says">
        <p>{carriedOver(chosen, year)}</p>
      </div>
      {aged.length > 0 && year >= chosen.year && (
        <section className="start-aged">
          <SectionHeading small title={`Getting old by ${year}`} />
          <ul>
            {aged.map((a) => (
              <li key={a.part}>
                <span>
                  {a.part}: {a.name}
                </span>
                <b className="figure">{a.years} years old</b>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function carriedOver({ name, year: made }: PhoneDesign, year: number): string {
  if (year < made)
    return `${name} as it could have been made in ${year}. Whatever had not been invented is swapped for what was in use.`;
  if (year === made) return `${name} again, part for part, for you to change.`;
  return `Everything about ${name}, taken to ${year}. Turning the dial brings no new parts by itself.`;
}

interface ReadyProps {
  phones: PhoneDesign[];
  chosen: PhoneDesign;
  company: Company | null;
  onPick(design: PhoneDesign): void;
}

/** Finished phones, each on its own colour. */
export function Ready({ phones, chosen, company, onPick }: ReadyProps) {
  const grid = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const on = grid.current!.querySelector<HTMLElement>('[aria-checked=true]');
    if (on) reveal(on);
  }, [chosen]);
  return (
    <>
      <div className="start-says">
        <b>{chosen.name}</b>
        <p>{chosen.tagline}</p>
      </div>
      <div
        ref={grid}
        className="start-ready"
        role="radiogroup"
        aria-label="Finished designs"
        onKeyDown={groupKeys}
      >
        {phones.map((d) => (
          <OptionCard
            key={d.id}
            id={d.id}
            name={d.name}
            figure={String(d.year)}
            blurb={d.tagline}
            picture={pictureOf(d, company)}
            fill
            variant="compact"
            selected={d.id === chosen.id}
            tabIndex={d.id === chosen.id ? 0 : -1}
            onPick={() => onPick(d)}
          />
        ))}
      </div>
    </>
  );
}

/** Cards in one line that scrolls sideways, opened at the one in use. */
function Row({ label, chosen, children }: { label: string; chosen: string; children: ReactNode }) {
  const row = useRef<HTMLDivElement>(null);
  useEdges(row);
  useLayoutEffect(() => {
    const on = row.current!.querySelector<HTMLElement>('[aria-checked=true]');
    if (on) centreIn(row.current!, on, false);
  }, [chosen]);
  return (
    <div
      ref={row}
      className="start-row k-scroller"
      role="radiogroup"
      aria-label={label}
      onKeyDown={groupKeys}
    >
      {children}
    </div>
  );
}
