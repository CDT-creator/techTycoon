import { type Facts, limits } from '../../design/engineering';
import { inline } from './words';

/** What stops a phone from being thinner, as a sentence or two. */
export function whyThickness({ needs, space, lenses, cooling, body }: Facts): string {
  const [limit] = Object.entries(needs).reduce((a, b) => (b[1] > a[1] ? b : a));
  const biggest = space.lines.reduce((a, b) => (b.volume > a.volume ? b : a));
  const deepest = lenses.reduce((a, b) => (b.depth > a.depth ? b : a));
  switch (limit as keyof Facts['needs']) {
    case 'layers':
      return cooling.thickness > 0.25
        ? `The screen, the ${inline(cooling.name)}, the board and the back sit on top of each other.`
        : 'The screen, the board and the back sit on top of each other.';
    case 'space':
      return `Most of the room goes to the ${biggest.label.toLowerCase()}. ${
        biggest.id === 'battery' ? 'A smaller one, or a wider phone,' : 'A wider or taller phone'
      } would help.`;
    case 'camera':
      return `The ${deepest.name} camera needs the depth. ${
        body.bump < limits.bump.max ? 'A taller camera bump' : 'A flatter lens'
      } would help.`;
    case 'port':
      return 'The charging port is that tall.';
    case 'socket':
      return 'The headphone socket is that tall.';
    case 'stylus':
      return 'The stylus has to slide in.';
  }
}
