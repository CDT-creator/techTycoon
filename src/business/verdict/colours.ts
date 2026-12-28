import { catalog } from '../../design/catalog';
import type { Hex } from '../../design/types';

/** How a colour strikes somebody who is not a painter. */
export type Mood = 'bright' | 'pale' | 'dark' | 'grey' | 'muted';

export function moodOf(hex: Hex): Mood {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [
    number,
    number,
    number,
  ];
  const [high, low] = [Math.max(r, g, b), Math.min(r, g, b)];
  const light = (high + low) / 2;
  const strength = high - low;
  if (light < 0.27) return 'dark';
  if (light > 0.76) return 'pale';
  if (strength < 0.12) return 'grey';
  return strength > 0.45 ? 'bright' : 'muted';
}

/** "Linen", or a plain word for a colour that was mixed by hand. */
export function colourName(hex: Hex): string {
  const named = catalog.colours.find((c) => c.hex.toLowerCase() === hex.toLowerCase());
  const plain: Record<Mood, string> = {
    bright: 'A bright colour',
    pale: 'A pale colour',
    dark: 'A dark colour',
    grey: 'Grey',
    muted: 'A soft colour',
  };
  return named?.name ?? plain[moodOf(hex)];
}

/** Whether frame and back are meant as two colours. */
export function twoTone(a: Hex, b: Hex): boolean {
  const parts = [1, 3, 5].map((i) => [a, b].map((hex) => parseInt(hex.slice(i, i + 2), 16)));
  return parts.reduce((sum, [x, y]) => sum + Math.abs(x! - y!), 0) > 150;
}
