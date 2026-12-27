import { ArrowLeftRight, Plus, X } from 'lucide-react';
import type { CSSProperties } from 'react';
import { Icon } from '../kit';
import { CompanyMark } from './CompanyMark';
import { ScalePhoto, type Side } from './Photo';
import { factsOf, figuresOf, MOST, type Phone } from './phones';
import { grams, mm, type Units } from './spec';
import { Tool } from './Tool';

interface LineupProps {
  phones: Phone[];
  side: Side;
  units: Units;
  /** Pixels in each picture from top to bottom. */
  pixels: number;
  onSwap(index: number): void;
  onRemove(index: number): void;
}

/** The phones standing next to each other, all to one scale. */
export function Lineup({ phones, side, units, pixels, onSwap, onRemove }: LineupProps) {
  const bodies = phones.map((p) => p.design.body);
  const style = {
    '--count': phones.length,
    // Millimetres that have to fit in each place: the largest phone and some air.
    '--tall': Math.max(...bodies.map((b) => b.height)) + 6,
    '--broad': Math.max(...bodies.map((b) => b.width)) + 9,
  } as CSSProperties;
  return (
    <ul className="compare-lineup" data-room={phones.length < MOST || undefined} style={style}>
      {phones.map((phone, i) => (
        <li key={phone.id}>
          <div className="compare-stand" style={footOf(phone, side)}>
            <ScalePhoto phone={phone} side={side} pixels={pixels} />
          </div>
          <div className="compare-label">
            <h2 dir="auto">{phone.name}</h2>
            {phone.company && (
              <p>
                <CompanyMark company={phone.company} size={14} />
                <span>{phone.company.name}</span>
              </p>
            )}
            <p className="figure">{detail(phone, side, units)}</p>
          </div>
          <div className="compare-tools">
            <Tool icon={ArrowLeftRight} label="Swap" what={phone.name} onClick={() => onSwap(i)} />
            <Tool icon={X} label="Remove" what={phone.name} onClick={() => onRemove(i)} />
          </div>
        </li>
      ))}
      {phones.length < MOST && (
        <li className="compare-add">
          <div className="compare-stand">
            <button type="button" onClick={() => onSwap(phones.length)}>
              <Icon of={Plus} size={24} />
              <span>Add a phone</span>
            </button>
          </div>
        </li>
      )}
    </ul>
  );
}

/** Millimetres of floor that the phone covers from here. */
const footOf = ({ design: { body } }: Phone, side: Side) =>
  ({ '--foot': side === 'edge' ? body.thickness * 2 : body.width }) as CSSProperties;

/** The year, and the figure that this side of the phone shows best. */
function detail({ design }: Phone, side: Side, units: Units): string {
  const figure = {
    front: () => `${factsOf(design).screen.diagonal.toFixed(1)} inch`,
    back: () => grams(figuresOf(design).weight, units),
    edge: () => `${mm(design.body.thickness, units)} thick`,
  }[side]();
  return `${design.year}, ${figure}`;
}
