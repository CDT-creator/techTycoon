import type { CSSProperties } from 'react';
import type { Material } from '../../../design/catalog/types';
import type { PhoneDesign } from '../../../design/types';
import { figuresOf } from '../../design/figures';
import { type Part, remake } from '../../design/paint';
import { useUnits } from '../../design/units';
import { measure, signed } from '../../kit';
import { touchOf } from './materialsKinds';
import { mayGoWithoutCable } from './offers';

interface Fact {
  label: string;
  text: string;
  /** Said after it, smaller. */
  unit?: string;
  /** Share of a thin bar, for the ones that can be compared by eye. */
  at?: number;
  bad?: boolean;
}

interface MaterialFactsProps {
  material: Material;
  part: Part;
  design: PhoneDesign;
  /** Spoken of because a finger rests on it, not because it is in use. */
  resting: boolean;
  expert: boolean;
  /** Trouble it would bring to this phone. */
  worry?: string;
}

/** The label on the drawer: what a material is like, and what it would do to this phone. */
export function MaterialFacts(p: MaterialFactsProps) {
  const { material: m, part, design, expert } = p;
  const { weight } = useUnits();
  const [was, now] = [figuresOf(design), figuresOf(remake(part, m.id)(design))];
  const by = now.weight - was.weight;
  const touch = touchOf(m);
  const passes = m.radio >= 0.5;
  const facts: Fact[] = [
    {
      label: 'Weight',
      text: Math.abs(by) < 0.5 ? weight(now.weight) : signed(by, weight),
    },
    { label: 'Toughness', text: `${Math.round(m.toughness * 100)}`, at: m.toughness },
    { label: 'Touch', text: touch.word, at: touch.warmth },
    part === 'back'
      ? mayGoWithoutCable(design)
        ? { label: 'Pad charging', text: passes ? 'Works' : 'Blocked', bad: !passes }
        : { label: 'Signal', text: passes ? 'Clear' : 'Weaker', bad: !passes }
      : {
          label: 'Signal',
          text: passes ? 'Clear' : design.details.antennaLines ? 'Has lines' : 'Needs lines',
          bad: !passes && !design.details.antennaLines,
        },
  ];
  const fine: Fact[] = [
    { label: 'Density', text: measure(m.density, 0.01), unit: 'g/cm³' },
    { label: 'Feel', text: `${Math.round(m.feel * 100)}`, at: m.feel },
    { label: 'Sheds heat', text: `${Math.round(m.heat * 100)}`, at: m.heat },
    { label: 'Lets radio in', text: `${Math.round(m.radio * 100)}%`, at: m.radio },
  ];
  return (
    <div
      className="lab-family-says material-says"
      data-resting={p.resting || undefined}
      aria-live="polite"
    >
      <b>{m.name}</b>
      {!p.resting && <small>In use</small>}
      <p>{m.blurb}</p>
      {/* The label already says when it blocks the pad. */}
      {p.worry && (passes || part === 'frame') && <p data-worry>{p.worry}</p>}
      <dl>
        {[...facts, ...(expert ? fine : [])].map((f) => (
          <div key={f.label} data-bad={f.bad || undefined}>
            <dt>{f.label}</dt>
            <dd className="figure">
              {f.text}
              {f.unit && <small> {f.unit}</small>}
            </dd>
            {f.at !== undefined && <i style={{ '--at': f.at } as CSSProperties} />}
          </div>
        ))}
      </dl>
    </div>
  );
}
