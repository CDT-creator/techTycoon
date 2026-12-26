import { catalog, pick } from '../../design/catalog';
import type { PhoneDesign } from '../../design/types';
import type { Focus } from '../../three/phone/model';
import { colourName, factsOf, figuresOf } from './phones';
import { grams, mm, type Units } from './spec';

/** The ways the product page looks at a phone. */
export const views = [
  { id: 'whole', label: 'Front' },
  { id: 'back', label: 'Back' },
  { id: 'profile', label: 'Edge' },
  { id: 'camera', label: 'Camera' },
  { id: 'inside', label: 'Apart' },
] as const satisfies { id: Focus; label: string }[];
export type ProductView = (typeof views)[number]['id'];

/** The line under the picture: what there is to see from here. */
export function captionFor(view: ProductView, d: PhoneDesign, units: Units): string {
  const facts = factsOf(d);
  const { weight, space } = figuresOf(d);
  switch (view) {
    case 'whole':
      return `${facts.screen.diagonal.toFixed(1)} inch ${inline(facts.panel.name)}, ${d.display.refresh}\u00a0Hz`;
    case 'back':
      return `${facts.back.name} in ${colourName(d.back.colour)
        .toLowerCase()
        .replace(/^close to /, 'a kind of ')}`;
    case 'profile':
      return `${mm(d.body.thickness, units)} thick, ${grams(weight, units)}`;
    case 'camera': {
      const [main, ...others] = d.camera.lenses.map((id) => pick(catalog.lenses, id).name);
      if (!main) return 'One simple lens';
      const rest = others.length > 1 ? `${others.length} more lenses` : others[0];
      return rest ? `${main}, with ${/^\d+ more/.test(rest) ? rest : `a ${rest}`}` : main;
    }
    case 'inside': {
      const battery = space.lines.find((l) => l.id === 'battery')?.volume ?? 0;
      return space.used > space.total
        ? 'The insides need more room than there is'
        : `The battery takes ${Math.round((battery / space.total) * 100)}% of the room inside`;
    }
  }
}
const inline = (name: string) =>
  /^[A-Z][A-Z0-9]/.test(name) ? name : name[0]!.toLowerCase() + name.slice(1);
