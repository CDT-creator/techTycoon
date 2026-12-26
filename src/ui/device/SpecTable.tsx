import { Check } from 'lucide-react';
import { type CSSProperties, useMemo, useState } from 'react';
import { Icon, SectionHeading, Toggle } from '../kit';
import type { Phone } from './phones';
import { type CompareCell, type CompareRow, lineUp, specSheet, type Units } from './spec';
import { inSentence, Swatches } from './SpecSheet';

/**
 * The specifications in columns. Names stay in view while it scrolls, and each
 * label sits above its row, so three phones still fit on a narrow screen.
 */
export function SpecTable({ phones, units }: { phones: Phone[]; units: Units }) {
  const [only, setOnly] = useState(false);
  const groups = useMemo(
    () => lineUp(phones.map((p) => specSheet(p.design, units))),
    [phones, units],
  );
  const shown = groups
    .map((g) => ({ ...g, rows: only ? g.rows.filter((r) => !r.same) : g.rows }))
    .filter((g) => g.rows.length > 0);
  return (
    <section className="compare-section">
      <SectionHeading
        title="Specifications"
        hint="A tick marks the better figure, whatever the year."
      />
      <Toggle label="Show only the differences" checked={only} onChange={setOnly} />
      <div
        className="compare-table"
        role="table"
        aria-label="Specifications"
        style={{ '--count': phones.length } as CSSProperties}
      >
        <div className="compare-head" role="rowgroup">
          <div role="row">
            <span role="columnheader">
              <span className="visually-hidden">Specification</span>
            </span>
            {phones.map((p) => (
              <strong key={p.id} role="columnheader">
                {p.name}
              </strong>
            ))}
          </div>
        </div>
        {shown.map((g) => (
          <div key={g.id} role="rowgroup" aria-label={g.title}>
            <div role="row" className="compare-group">
              <strong role="rowheader" aria-colspan={phones.length + 1}>
                {g.title}
              </strong>
            </div>
            {g.rows
              .filter((r) => !r.absent)
              .map((r) => (
                <Row key={r.id} row={r} count={phones.length} />
              ))}
            <Lacking rows={g.rows.filter((r) => r.absent)} count={phones.length} />
          </div>
        ))}
        {!shown.length && <p className="compare-text">They are the same in every way.</p>}
      </div>
    </section>
  );
}

/** What none of the phones has, in one line. */
function Lacking({ rows, count }: { rows: CompareRow[]; count: number }) {
  if (!rows.length) return null;
  return (
    <div role="row" data-same>
      <span role="rowheader">{count === 2 ? 'Neither has' : 'None of them has'}</span>
      <span role="cell" aria-colspan={count}>
        {rows.map((r) => inSentence(r.label)).join(', ')}
      </span>
    </div>
  );
}

function Row({ row, count }: { row: CompareRow; count: number }) {
  return (
    <div role="row" data-same={row.same || undefined}>
      <span role="rowheader">{row.label}</span>
      {row.same ? (
        <Cell cell={row.cells[0]!} span={count} />
      ) : (
        row.cells.map((cell, i) => <Cell key={i} cell={cell} />)
      )}
    </div>
  );
}

function Cell({ cell, span }: { cell: CompareCell; span?: number }) {
  return (
    <span role="cell" aria-colspan={span} data-best={cell.best || undefined}>
      <Swatches colours={cell.colours} />
      {span && <span className="compare-all">{span === 2 ? 'Both: ' : 'All: '}</span>}
      {cell.best ? <Ticked text={cell.value} /> : cell.value}
    </span>
  );
}

/** The tick stays on the same line as the last word. */
function Ticked({ text }: { text: string }) {
  const last = text.lastIndexOf(' ') + 1;
  return (
    <>
      {text.slice(0, last)}
      <span className="compare-ticked">
        {text.slice(last)}
        <Icon of={Check} size={16} />
        <span className="visually-hidden">, better</span>
      </span>
    </>
  );
}
