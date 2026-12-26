import { Config } from '../config';
import type { GameState, Batch, ProductionBatch, Candidate, Employee } from '../state';
import { clamp } from '../core/util';
import { officeMaxEmployees } from '../config/offices';

/**
 * Compute the demand multiplier for a given device.  Effects can modify
 * global demand as well as phone or tablet specific demand.  Multipliers
 * stack multiplicatively.  A value greater than one indicates increased
 * demand; less than one indicates decreased demand.  Pure function.
 */
export function demandMultiplier(state: GameState, device: string): number {
  let d = 1;
  for (const e of state.effects) {
    if (e.modifiers?.demand) d *= e.modifiers.demand;
    if (device === 'phone' && e.modifiers?.phoneDemand) d *= e.modifiers.phoneDemand;
    if (device === 'tablet' && e.modifiers?.tabletDemand) d *= e.modifiers.tabletDemand;
    if (device === 'laptop' && e.modifiers?.laptopDemand) d *= e.modifiers.laptopDemand;
    if (device === 'watch' && e.modifiers?.watchDemand) d *= e.modifiers.watchDemand;
  }
  return d;
}

/**
 * Calculate the ideal price band (min, mid, max) for a batch of a given
 * quality.  The mid point is roughly quality×priceQualityMultiplier but
 * never below 20.  Effects can shift the sweet spot via the `sweet`
 * modifier.  Values are rounded to the nearest integer.  Pure function.
 */
export function sweetSpot(quality: number, state: GameState): { min: number; mid: number; max: number } {
  let mid = Math.round(Math.max(20, quality * Config.priceQualityMultiplier));
  for (const e of state.effects) {
    if (e.modifiers?.sweet) mid = Math.round(mid * e.modifiers.sweet);
  }
  return { min: Math.round(mid * 0.9), mid, max: Math.round(mid * 1.1) };
}

/**
 * Compute the sales velocity (units per day) for a batch.  Velocity is
 * influenced by price relative to the sweet spot, quality and demand.
 * Competitor market share applies downward pressure.  Returns at least 1.
 * Pure function.
 */
export function dailyVelocity(batch: Batch, state: GameState): number {
  const band = sweetSpot(batch.quality, state);
  // price penalty: 0.2..1 range depending on distance from mid
  const pPenalty = Math.max(0.2, 1 - Math.abs(batch.price - band.mid) / (band.mid * 0.6));
  let base = 10 + batch.quality * 1.2;
  const d = demandMultiplier(state, batch.device);
  for (const e of state.effects) {
    if (e.modifiers?.velocity) base *= e.modifiers.velocity;
  }
  // competitor pressure: reduce base by their total share
  const pressure = state.competitors.reduce((a, c) => a + c.share, 0);
  base *= 1 - pressure * 0.12;
  const vel = Math.max(1, Math.round(base * pPenalty * d));
  return vel;
}

/**
 * Execute one day of sales.  Iterates through all on‑sale batches,
 * determining how many units are sold based on velocity.  Updates
 * money, unitsRemaining and cleans up finished batches.  Generates a
 * review when a batch sells out.  Returns a summary of revenue and
 * units sold.  Mutative operation on state.
 */
export function sellDay(state: GameState): { revenue: number; units: number; finished: number } {
  let revenue = 0;
  let units = 0;
  // passive reputation from effects
  for (const e of state.effects) {
    if (e.modifiers?.repPerDay) state.rep += e.modifiers.repPerDay;
  }
  for (const b of state.batches) {
    if (b.unitsRemaining <= 0) continue;
    const vel = dailyVelocity(b, state);
    const sold = Math.max(0, Math.min(vel, b.unitsRemaining));
    b.unitsRemaining -= sold;
    const rev = sold * b.price;
    revenue += rev;
    units += sold;
    state.money += rev;
  }
  // finished batches generate reviews and are removed
  const finishedBatches = state.batches.filter((b) => b.unitsRemaining <= 0);
  for (const b of finishedBatches) {
    const band = sweetSpot(b.quality, state);
    let stars = 3;
    const ratio = b.price / band.mid;
    if (ratio < 0.9) stars += 1;
    else if (ratio > 1.1) stars -= 1;
    stars = clamp(stars, 1, 5);
    const msg =
      stars >= 4
        ? 'Crowd‑pleaser pricing.'
        : stars <= 2
        ? 'Too expensive for what it offers.'
        : 'Respectable value overall.';
    state.addReview(stars, `${b.name ? b.name + ' (' + b.device.toUpperCase() + ')' : b.device.toUpperCase()} batch sold out. ${msg}`);
  }
  state.batches = state.batches.filter((b) => b.unitsRemaining > 0);
  return { revenue, units, finished: finishedBatches.length };
}

/**
 * Compute per day production for each batch in the production queue.  The
 * number of units produced depends on the average speed and failure
 * rates of currently working employees (including the player).  When a
 * batch finishes production it is moved to the on‑sale list.
 */
export function produceDay(state: GameState): void {
  if (!Array.isArray(state.inProduction)) state.inProduction = [];
  for (const p of state.inProduction) {
    if (p.unitsDone >= p.units) continue;
    const workers = currentWorkers(state);
    const avgSpeed = workers.reduce((a, w) => a + (w?.speed ?? 0), 0) / workers.length;
    const avgFailure = workers.reduce((a, w) => a + (w?.failure ?? 0), 0) / workers.length;
    const basePerDay = 10;
    const made = Math.max(1, Math.round(basePerDay * (avgSpeed / 100)));
    const toMake = Math.min(made, p.units - p.unitsDone);
    const good = Math.max(0, Math.round(toMake * (1 - avgFailure / 100)));
    p.unitsDone += toMake;
    p.goodUnits += good;
  }
  // move finished to on sale
  const finished = state.inProduction.filter((p) => p.unitsDone >= p.units);
  for (const p of finished) {
    const units = Math.max(0, p.goodUnits);
    state.batches.push({
      id: p.id,
      device: p.device,
      name: p.name,
      quality: p.quality,
      price: p.price,
      units,
      unitsRemaining: units,
    });
    state.logEntry(`Finished production of ${units} ${p.device.toUpperCase()} units${p.name ? ` (${p.name})` : ''}.`);
  }
  state.inProduction = state.inProduction.filter((p) => p.unitsDone < p.units);
}

/**
 * Advance the week for the player and competitors.  Moves tokens on
 * the board and applies the effect of the tile landed on.  Competitor
 * shares fluctuate slightly.  Also decays active effects.  Mutative. */
export function weekAdvance(state: GameState): void {
  const len = Config.boardTiles.length;
  state.boardPos.player = (state.boardPos.player + 1) % len;
  state.boardPos['a1'] = (state.boardPos['a1'] + 1 + Math.floor(Math.random() * 2)) % len;
  state.boardPos['a2'] = (state.boardPos['a2'] + 1 + Math.floor(Math.random() * 2)) % len;
  const tile = Config.boardTiles[state.boardPos.player];
  if (tile && tile.modifiers) {
    state.effects.push({ key: tile.key, label: tile.label, modifiers: tile.modifiers, daysLeft: tile.days });
    state.logEntry(`Market event: ${tile.label}`);
  }
  // decay effects
  for (const e of state.effects) {
    e.daysLeft--;
  }
  state.effects = state.effects.filter((e) => e.daysLeft > 0);
  // adjust competitor shares lightly
  for (const c of state.competitors) {
    c.share = clamp(c.share + (Math.random() - 0.5) * 0.02, 0.2, 0.5);
  }
}

/**
 * Advance the game by a single day.  Produces goods, sells goods and
 * handles weekly events when a new week begins.  Returns a summary of
 * whether a weekly tick occurred and sales statistics.
 */
export function nextDay(state: GameState): { weekly: boolean; sales: { revenue: number; units: number; finished: number } } {
  state.day += 1;
  state.week = 1 + Math.floor((state.day - 1) / Config.weekLength);
  produceDay(state);
  const sales = sellDay(state);
  let weekly = false;
  if ((state.day - 1) % Config.weekLength === 0) {
    weekly = true;
    weekAdvance(state);
  }
  return { weekly, sales };
}

/**
 * Determine the currently working employees including the player.  The
 * maximum number of workers is limited by the office level.  Returned
 * array always contains at least the playerStats.  Pure function.
 */
export function currentWorkers(state: GameState): Array<{ speed: number; failure: number }> {
  const max = officeMaxEmployees(state.officeLevel);
  const hired = (state.employees || []).slice(0, max);
  return [state.playerStats, ...hired];
}

/**
 * Spend money to search for potential employees.  Higher budgets improve
 * candidate quality.  Generates a fixed number of candidates with
 * semi‑random stats.  Mutative on state.
 */
export function searchEmployees(state: GameState, budget: number): void {
  if (budget <= 0) return;
  if (state.money < budget) return;
  state.money -= budget;
  const n = 3;
  state.employeeCandidates = [];
  for (let i = 0; i < n; i++) {
    const boost = Math.min(70, Math.floor(budget / 4000));
    const speed = Math.max(25, Math.min(100, 30 + Math.floor(Math.random() * 40) + boost));
    const failure = Math.max(0, 12 - Math.floor(budget / 20000) - Math.floor(Math.random() * 8));
    const cost = 8000 + speed * 400 + (12 - failure) * 600;
    const names = ['Mark', 'Ada', 'Sam', 'Ira', 'Noah', 'Maya', 'Liam', 'Jo', 'Kim', 'Alex'];
    const name = `${names[Math.floor(Math.random() * names.length)]} #${Math.floor(Math.random() * 90 + 10)}`;
    state.employeeCandidates.push({ id: String(Date.now() + i), name, speed, failure, cost });
  }
}

/**
 * Hire a candidate into the employee roster.  Does nothing if the
 * candidate cannot be found or the player lacks funds.  Mutative on state.
 */
export function hireEmployee(state: GameState, id: string): void {
  const candidate = state.employeeCandidates.find((c) => c.id === id);
  if (!candidate) return;
  if (state.money < candidate.cost) return;
  const max = officeMaxEmployees(state.officeLevel);
  if ((state.employees || []).length >= max) return;
  state.money -= candidate.cost;
  state.employees.push({ ...candidate });
  state.employeeCandidates = state.employeeCandidates.filter((c) => c.id !== id);
}