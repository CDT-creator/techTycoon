/** Ends and steps for every slider. Fixes never go outside them. */
export const limits = {
  width: { min: 46, max: 90, step: 0.5 },
  height: { min: 90, max: 185, step: 0.5 },
  thickness: { min: 4.5, max: 20, step: 0.1 },
  radius: { min: 1, max: 24, step: 0.5 },
  backCurve: { min: 0, max: 1, step: 0.05 },
  patternStrength: { min: 0, max: 1, step: 0.05 },
  brightness: { min: 150, max: 6000, step: 10 },
  bezelSide: { min: 0.8, max: 12, step: 0.1 },
  bezelTop: { min: 0.8, max: 30, step: 0.1 },
  bezelBottom: { min: 0.8, max: 50, step: 0.1 },
  curve: { min: 0, max: 1, step: 0.05 },
  bump: { min: 0, max: 6, step: 0.1 },
  scale: { min: 0.7, max: 1.4, step: 0.05 },
  battery: { min: 500, max: 10000, step: 50 },
  logoSize: { min: 0.5, max: 2, step: 0.05 },
  room: { min: 0, max: 1, step: 0.05 },
} satisfies Record<string, { min: number; max: number; step: number }>;
