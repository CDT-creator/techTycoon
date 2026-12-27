import type { Hex } from '../../design/types';
import { isDull, onColour } from './colour';

/** Puts the company colour on the root element. tokens.css makes everything else out of it. */
export function wearAccent(colour: Hex) {
  const { style, dataset } = document.documentElement;
  style.setProperty('--accent', colour);
  style.setProperty('--on-accent', onColour(colour));
  dataset.accent = isDull(colour) ? 'dull' : 'clear';
}
