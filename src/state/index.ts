import { Config } from '../config';
import { clamp } from '../core/util';

/**
 * Types describing the shape of the game state.  These mirror the
 * structure used in the original monolithic implementation but are more
 * explicit, making it easy to see what data is stored where.  The state
 * should be treated as immutable outside of reducers; direct mutations are
 * discouraged outside simulation functions.
 */

export interface InventoryItem {
  id: string;
  paid: number;
}

export interface AssemblyState {
  device: string;
  slots: Record<string, InventoryItem | undefined>;
}

export interface Batch {
  id: string;
  device: string;
  name: string;
  quality: number;
  price: number;
  units: number;
  unitsRemaining: number;
  persona?: string;
}

export interface ProductionBatch {
  id: string;
  device: string;
  name: string;
  quality: number;
  price: number;
  units: number;
  unitsDone: number;
  goodUnits: number;
}

export interface Employee {
  id: string;
  name: string;
  speed: number;
  failure: number;
  cost: number;
}

export interface Candidate extends Employee {}

export interface Effect {
  key: string;
  label: string;
  modifiers: Record<string, number | undefined>;
  daysLeft: number;
}

export interface Review {
  day: number;
  stars: number;
  message: string;
}

export interface Competitor {
  key: string;
  name: string;
  share: number;
}

export interface GameState {
  money: number;
  rep: number;
  research: number;
  day: number;
  week: number;
  marketsUnlocked: Record<string, boolean>;
  inventory: InventoryItem[];
  assembly: AssemblyState;
  partUpgrades: Record<string, Record<string, number>>;
  batches: Batch[];
  inProduction: ProductionBatch[];
  employees: Employee[];
  employeeCandidates: Candidate[];
  officeLevel: number;
  playerStats: {
    speed: number;
    failure: number;
    speedLvl: number;
    failureLvl: number;
  };
  reviews: Review[];
  log: string[];
  effects: Effect[];
  boardPos: Record<string, number>;
  competitors: Competitor[];
  dayLengthMs: number;
  backgroundKey: string;
  tutorialDone: boolean;
  pauseInMenus: boolean;
  logEntry(msg: string): void;
  addReview(stars: number, message: string): void;
}

const SAVE_KEY = 'pctycoon_modular';

/**
 * Return a fresh default state.  Initial values mirror those from the
 * original game: \$10,000 starting cash, day 1, week 1 and PC market
 * unlocked by default.  Use this function rather than directly
 * constructing the object to ensure all fields are populated consistently.
 * Holds data only: the `State` constructor copies these fields onto the
 * instance, so a method here would hide the real one on the class.
 */
export function defaultState(): Omit<GameState, 'logEntry' | 'addReview'> {
  return {
    money: 10000,
    rep: 0,
    research: 0,
    day: 1,
    week: 1,
    marketsUnlocked: { pc: true, phone: false, tablet: false, laptop: false, watch: false },
    inventory: [],
    assembly: { device: 'pc', slots: {} },
    partUpgrades: {
      pc: { cpu: 0, gpu: 0, ram: 0, case: 0, psu: 0 },
      phone: { soc: 0, ram: 0, screen: 0, battery: 0, case: 0 },
      tablet: { soc: 0, ram: 0, screen: 0, battery: 0, case: 0 },
      laptop: { cpu: 0, gpu: 0, ram: 0, screen: 0, battery: 0, case: 0 },
      watch: { soc: 0, screen: 0, battery: 0, case: 0 },
    },
    batches: [],
    inProduction: [],
    employees: [],
    employeeCandidates: [],
    officeLevel: 1,
    playerStats: { speed: 50, failure: 2, speedLvl: 0, failureLvl: 0 },
    reviews: [],
    log: [],
    effects: [],
    boardPos: { player: 0, a1: 0, a2: 0 },
    competitors: [
      { key: 'a1', name: 'NovaTek', share: 0.33 },
      { key: 'a2', name: 'ByteForge', share: 0.33 },
    ],
    dayLengthMs: Config.dayLengthMs,
    backgroundKey: 'warm',
    tutorialDone: false,
    pauseInMenus: true,
  };
}

/**
 * GameState wrapper that encapsulates persistence to localStorage and
 * convenience helpers.  Consumers should treat the internal fields as
 * read‑only and rely on simulation or reducer functions to modify
 * state.  This wrapper is intentionally thin to keep state logic
 * separate from side effects.
 */
export class State implements GameState {
  money!: number;
  rep!: number;
  research!: number;
  day!: number;
  week!: number;
  marketsUnlocked!: Record<string, boolean>;
  inventory!: InventoryItem[];
  assembly!: AssemblyState;
  partUpgrades!: Record<string, Record<string, number>>;
  batches!: Batch[];
  inProduction!: ProductionBatch[];
  employees!: Employee[];
  employeeCandidates!: Candidate[];
  officeLevel!: number;
  playerStats!: { speed: number; failure: number; speedLvl: number; failureLvl: number };
  reviews!: Review[];
  log!: string[];
  effects!: Effect[];
  boardPos!: Record<string, number>;
  competitors!: Competitor[];
  dayLengthMs!: number;
  backgroundKey!: string;
  tutorialDone!: boolean;
  pauseInMenus!: boolean;

  constructor(obj?: Partial<GameState>) {
    Object.assign(this, defaultState(), obj || {});
  }

  /** Load the state from localStorage, if available.  Performs a light
   * migration to ensure arrays exist.  If running in a non‑browser
   * environment (such as Node), returns a new default state.  */
  static load(): State {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return new State();
      }
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return new State();
      const obj = JSON.parse(raw);
      // migration: ensure arrays and fields exist
      if (!Array.isArray(obj.batches)) obj.batches = [];
      if (!Array.isArray(obj.inProduction)) obj.inProduction = [];
      if (!Array.isArray(obj.inventory)) obj.inventory = [];
      if (!Array.isArray(obj.employees)) obj.employees = [];
      if (!Array.isArray(obj.employeeCandidates)) obj.employeeCandidates = [];
      if (!Array.isArray(obj.effects)) obj.effects = [];
      if (!Array.isArray(obj.reviews)) obj.reviews = [];
      if (!Array.isArray(obj.log)) obj.log = [];
      if (!obj.partUpgrades) {
        obj.partUpgrades = defaultState().partUpgrades;
      } else {
        if (!obj.partUpgrades.laptop) obj.partUpgrades.laptop = { cpu: 0, gpu: 0, ram: 0, screen: 0, battery: 0, case: 0 };
        if (!obj.partUpgrades.watch) obj.partUpgrades.watch = { soc: 0, screen: 0, battery: 0, case: 0 };
      }
      if (!obj.marketsUnlocked) {
        obj.marketsUnlocked = { pc: true, phone: false, tablet: false, laptop: false, watch: false };
      } else {
        if (obj.marketsUnlocked.laptop === undefined) obj.marketsUnlocked.laptop = false;
        if (obj.marketsUnlocked.watch === undefined) obj.marketsUnlocked.watch = false;
      }
      if (obj.tutorialDone === undefined) obj.tutorialDone = false;
      if (obj.pauseInMenus === undefined) obj.pauseInMenus = true;
      if (!obj.playerStats) obj.playerStats = defaultState().playerStats;
      if (!obj.assembly) obj.assembly = { device: 'pc', slots: {} };
      if (!obj.dayLengthMs) obj.dayLengthMs = Config.dayLengthMs;
      if (!obj.backgroundKey) obj.backgroundKey = 'warm';
      return new State(obj);
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error('Error loading save:', e);
      return new State();
    }
  }

  /** Persist the current state to localStorage.  No‑op on the server. */
  save(): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(this));
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error('Error saving state:', e);
    }
  }

  /** Append a message to the log with the current day prefix.  Maintains
   * a maximum of 160 entries to avoid unbounded growth. */
  logEntry(msg: string): void {
    this.log.unshift(`[Day ${this.day}] ${msg}`);
    if (this.log.length > 160) this.log.pop();
  }

  /** Add a review entry. */
  addReview(stars: number, message: string): void {
    this.reviews.unshift({ day: this.day, stars, message });
  }
}