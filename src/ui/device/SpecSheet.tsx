import { type ReactNode, useMemo } from 'react';
import { SectionHeading } from '../kit';
import { Photo } from './Photo';
import type { Phone } from './phones';
import { SizeDrawing } from './SizeDrawing';
import { paletteOf, type SpecGroup, type SpecRow, specSheet, type Units } from './spec';

/** The whole specification, laid out like a maker's own. */
export function SpecSheet({ phone, units }: { phone: Phone; units: Units }) {
  const groups = useMemo(() => specSheet(phone.design, units), [phone.design, units]);
  return (
    <div className="device-sheet">
      {groups
        // The cost has a section of its own with every part in it.
        .filter((group) => group.id !== 'cost')
        .map((group) => (
          <Group key={group.id} group={group} picture={pictureOf(group.id, phone, units)}>
            {group.id === 'materials' ? (
              <Palette phone={phone} />
            ) : (
              group.headline.length > 0 && <Headline group={group} />
            )}
          </Group>
        ))}
    </div>
  );
}

function pictureOf(id: SpecGroup['id'], phone: Phone, units: Units): ReactNode {
  switch (id) {
    case 'screen':
      return <Photo phone={phone} view="screen" width={124} height={232} />;
    case 'body':
      return <SizeDrawing design={phone.design} units={units} />;
    case 'materials':
      return <Photo phone={phone} view="back" width={124} height={232} />;
    case 'camera':
      return <Photo phone={phone} view="camera" width={176} height={176} framed />;
    default:
      return null;
  }
}

interface GroupProps {
  group: SpecGroup;
  picture: ReactNode;
  children: ReactNode;
}

function Group({ group, picture, children }: GroupProps) {
  const rows = group.rows.filter((r) => !r.absent && !r.told);
  const without = group.rows.filter((r) => r.absent && !r.unheard);
  return (
    <section className="device-section">
      <SectionHeading title={group.title} />
      {(picture || children) && (
        <div className="device-lead" data-picture={!!picture || undefined}>
          {picture}
          {children}
        </div>
      )}
      <dl className="device-specs">
        {rows.map((row) => (
          <Row key={row.id} row={row} />
        ))}
        {without.length > 0 && (
          <div data-without>
            <dt>Does without</dt>
            <dd>{without.map((r) => inSentence(r.label)).join(', ')}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}

/** A label in the middle of a sentence: "SIM tray", but "zoom". */
export const inSentence = (label: string) =>
  /^[A-Z]{2}/.test(label) ? label : label[0]!.toLowerCase() + label.slice(1);

/** The figures people ask about first. */
function Headline({ group }: { group: SpecGroup }) {
  return (
    <div className="device-headline">
      {group.headline.map((h) => (
        <p key={h.label}>
          <strong className="figure">{h.value}</strong>
          <span>{h.label}</span>
        </p>
      ))}
    </div>
  );
}

/** Its colours by name, and where each one is. */
function Palette({ phone }: { phone: Phone }) {
  return (
    <ul className="device-palette">
      {paletteOf(phone.design).map((c) => (
        <li key={c.hex}>
          <i style={{ background: c.hex }} aria-hidden />
          <span>
            <strong>{c.name}</strong>
            {c.parts}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Row({ row }: { row: SpecRow }) {
  return (
    <div>
      <dt>{row.label}</dt>
      <dd>
        <Swatches colours={row.colours} />
        {row.value}
      </dd>
    </div>
  );
}

/** Small samples of the colours that the words beside them name. */
export function Swatches({ colours }: { colours?: string[] }) {
  if (!colours) return null;
  return (
    <span className="device-swatches" aria-hidden>
      {colours.map((c, i) => (
        <i key={i} style={{ background: c }} />
      ))}
    </span>
  );
}
