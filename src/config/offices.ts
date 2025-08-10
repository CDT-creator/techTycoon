/**
 * Office upgrades define the maximum number of employees a player can hire
 * at each level.  Additional levels can be appended here to introduce
 * larger teams or new mechanics.  The unlockWeek field allows gating
 * upgrades based on game progression.
 */

export interface OfficeUpgrade {
  level: number;
  maxEmployees: number;
  unlockWeek: number;
  money: number;
  rp: number;
}

export const OfficeUpgrades: OfficeUpgrade[] = [
  { level: 1, maxEmployees: 1, unlockWeek: 1, money: 0, rp: 0 },
  { level: 2, maxEmployees: 3, unlockWeek: 52, money: 100000, rp: 50 },
  { level: 3, maxEmployees: 5, unlockWeek: 104, money: 250000, rp: 120 },
  { level: 4, maxEmployees: 8, unlockWeek: 156, money: 600000, rp: 240 },
];

/** Return the upgrade information for the current office level. */
export function officeInfo(level: number): OfficeUpgrade {
  const idx = Math.max(0, Math.min(OfficeUpgrades.length - 1, level - 1));
  return OfficeUpgrades[idx];
}

/** Return the next office upgrade info or null if at max level. */
export function nextOfficeInfo(level: number): OfficeUpgrade | null {
  const idx = Math.max(0, Math.min(OfficeUpgrades.length - 1, level));
  return OfficeUpgrades[idx] ?? null;
}

/** Maximum number of employees for a given office level. */
export function officeMaxEmployees(level: number): number {
  return officeInfo(level).maxEmployees;
}