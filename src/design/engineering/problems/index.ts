import { type Facts, measure } from '../measure';
import type { Problem } from '../types';
import type { Fix } from './change';
import { detailAdvice } from './details';
import { lifeAdvice } from './life';
import { crowdedOut } from './remedies';
import { cameraFits, type Check } from './rules';
import { sightAdvice } from './sight';
import { stops } from './stops';

/** An improvement must not stop anything from fitting. */
function harmless(f: Facts, { apply }: Fix): boolean {
  const after = measure(apply(f.d));
  const missing = (g: Facts, part: keyof Facts['needs']) =>
    Math.max(0, g.needs[part] - g.body.thickness);
  const parts = Object.keys(f.needs) as (keyof Facts['needs'])[];
  if (!parts.every((part) => missing(after, part) <= missing(f, part) + 1e-6)) return false;
  if (after.d.body === f.d.body && after.d.camera === f.d.camera) return true;
  return cameraFits(after) && !crowdedOut(after.d).length;
}

export function problemsOf(f: Facts): Problem[] {
  const found = (list: Check[]) => list.map((check) => check(f)).filter((p) => p !== false);
  const all = found([...lifeAdvice, ...sightAdvice, ...detailAdvice]);
  const warnings = all
    .filter((p) => p.level === 'warn')
    .map(({ fix: remedy, ...p }) => (remedy && harmless(f, remedy) ? { ...p, fix: remedy } : p));
  const tips = all.filter((p) => p.level === 'tip' && (!p.fix || harmless(f, p.fix)));
  return [...found(stops), ...warnings, ...tips];
}
