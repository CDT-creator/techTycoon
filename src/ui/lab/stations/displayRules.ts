import { catalog, pick, priceIn } from '../../../design/catalog';
import type { Panel } from '../../../design/catalog/types';
import { isOut, type Shelves } from '../../../design/days';
import { limits } from '../../../design/engineering';
import { borders } from '../../../design/engineering/problems/rules';
import { frameLip } from '../../../design/layout';
import type { PhoneDesign } from '../../../design/types';
import { factsOf, figuresOf } from '../../design/figures';
import { patch } from '../../design/panel';

type Display = PhoneDesign['display'];

/** The fastest step a panel can run at by now. */
export const fastest = (panel: Panel, shelves: Shelves) =>
  Math.max(
    ...catalog.refresh
      .filter((r) => r.value <= panel.maxRefresh && isOut(r, shelves))
      .map((r) => r.value),
    60,
  );

/** Fits another panel. Speed and brightness stay as they were, or at the limit if they were there. */
export function withPanel(display: Display, panel: Panel, shelves: Shelves): Display {
  const old = pick(catalog.panels, display.panel);
  const [was, most] = [fastest(old, shelves), fastest(panel, shelves)];
  return {
    ...display,
    panel: panel.id,
    refresh: display.refresh >= was ? most : Math.min(display.refresh, most),
    brightness:
      display.brightness >= old.maxBrightness
        ? panel.maxBrightness
        : Math.min(display.brightness, panel.maxBrightness),
  };
}

/** What the panel makes up of the cost. A larger screen takes more of it, as in design/engineering/cost.ts. */
export function panelShare(design: PhoneDesign): number {
  const { panel, screen, usual, year } = factsOf(design);
  return priceIn(panel, year) * (0.55 + 0.45 * Math.min(2, screen.diagonal / usual.diagonal));
}

/** How far a rigid screen may be curved: engineering is asked, step by step. */
export function mostCurve(design: PhoneDesign): number {
  const { max, step } = limits.curve;
  const flat = patch('body', { profile: 'flat' })(design);
  const fails = (curve: number) =>
    figuresOf(patch('display', { curve })(flat)).problems.some(
      (p) => p.title === 'This screen cannot bend',
    );
  let curve = 0;
  while (curve < max && !fails(curve + step)) curve = Math.round((curve + step) * 100) / 100;
  return curve;
}

/** Black the picture needs between the frame and its first pixel, as in design/layout.ts. */
const SEAL = 0.4;

/** What stands in the way of thinner borders, in mm. */
export function borderLimits(design: PhoneDesign) {
  return {
    /** The least that can be made this year. */
    factory: borders(factsOf(design)),
    /** The frame covers this much of each side, whatever is asked for. */
    frame: Math.ceil((frameLip(design) + SEAL) * 10 - 1e-6) / 10,
  };
}
