/**
 * Game configuration definitions.  This module centralises all tunable
 * parameters, device definitions and parts.  By keeping the configuration
 * here, it becomes obvious where to add new devices, parts or events.  A
 * newcomer should be able to scan this file to understand the available
 * building blocks.  Where the original monolithic HTML hard‑coded these
 * values inline, we expose them through well‑typed exports.
 */

export interface Device {
  /** Unique key used internally and in saves. */
  key: string;
  /** Human friendly name for the UI. */
  label: string;
  /** Ordered list of slots required to assemble this device. */
  slots: string[];
}

export interface Part {
  /** Unique identifier for the part. */
  id: string;
  /** Display name. */
  name: string;
  /** Device type this part is compatible with. */
  device: Device['key'];
  /** Which slot this part occupies. */
  slot: string;
  /** Purchase cost. */
  price: number;
  /** Quality rating (1–10). */
  q: number;
  /** Tier / tech level for future upgrades. */
  tier: number;
}

/**
 * Modifiers applied by board tiles and temporary effects.  Each property is
 * optional; undefined entries imply no change.  Multipliers are applied
 * multiplicatively.
 */
export interface Modifiers {
  [key: string]: number | undefined;
  demand?: number;
  partCost?: number;
  repPerDay?: number;
  sweet?: number;
  phoneDemand?: number;
  tabletDemand?: number;
  laptopDemand?: number;
  watchDemand?: number;
  velocity?: number;
}

export interface BoardTile {
  /** Unique key. */
  key: string;
  /** User facing description. */
  label: string;
  /** Set of multipliers applied when landing on this tile. */
  modifiers: Modifiers;
  /** How many days the effect lasts. */
  days: number;
}

export interface ConfigType {
  dayLengthMs: number;
  batchMin: number;
  weekLength: number;
  priceQualityMultiplier: number;
  priceSlope: number;
  baseSaleChance: number;
  minSellP: number;
  maxSellP: number;
  devices: Device[];
  parts: Part[];
  boardTiles: BoardTile[];
}

/**
 * The central configuration object.  These defaults mirror the values from
 * the original single file game.  Background images have been replaced by
 * simple CSS gradients defined in `theme.css` to avoid embedding large
 * base64 strings.  To add a new device or part, append an entry to the
 * appropriate array.
 */
export const Config: ConfigType = {
  dayLengthMs: 3000,
  batchMin: 10,
  weekLength: 7,
  priceQualityMultiplier: 50,
  priceSlope: 1 / 2000,
  baseSaleChance: 0.85,
  minSellP: 0.02,
  maxSellP: 0.98,
  devices: [
    { key: 'pc', label: 'PC', slots: ['cpu', 'gpu', 'ram', 'case', 'psu'] },
    { key: 'phone', label: 'Phone', slots: ['soc', 'ram', 'screen', 'battery', 'case'] },
    { key: 'tablet', label: 'Tablet', slots: ['soc', 'ram', 'screen', 'battery', 'case'] },
    { key: 'laptop', label: 'Laptop', slots: ['cpu', 'gpu', 'ram', 'screen', 'battery', 'case'] },
    { key: 'watch', label: 'Smartwatch', slots: ['soc', 'screen', 'battery', 'case'] },
  ],
  // A small sample of available parts.  Future tiers or variations can be
  // appended here.  Each part belongs to a specific device and slot.
  parts: [
    // PC parts
    { id: 'pc_case_mini', name: 'PC Case Mini', device: 'pc', slot: 'case', price: 15, q: 3, tier: 1 },
    { id: 'pc_psu_300', name: 'PSU 300W', device: 'pc', slot: 'psu', price: 20, q: 4, tier: 1 },
    { id: 'pc_ram_8', name: 'RAM 8GB', device: 'pc', slot: 'ram', price: 25, q: 5, tier: 1 },
    { id: 'pc_gpu_g1', name: 'GPU G1', device: 'pc', slot: 'gpu', price: 70, q: 6, tier: 1 },
    { id: 'pc_cpu_a1', name: 'CPU A1', device: 'pc', slot: 'cpu', price: 80, q: 8, tier: 1 },
    // Phone parts
    { id: 'ph_soc_a', name: 'SoC A', device: 'phone', slot: 'soc', price: 60, q: 7, tier: 1 },
    { id: 'ph_ram_6', name: 'RAM 6GB', device: 'phone', slot: 'ram', price: 22, q: 5, tier: 1 },
    { id: 'ph_screen_6', name: 'Screen 6"', device: 'phone', slot: 'screen', price: 30, q: 5, tier: 1 },
    { id: 'ph_batt_4k', name: 'Battery 4000mAh', device: 'phone', slot: 'battery', price: 18, q: 4, tier: 1 },
    { id: 'ph_case_slim', name: 'Slim Case', device: 'phone', slot: 'case', price: 12, q: 3, tier: 1 },
    // Tablet parts
    { id: 'tb_soc_a', name: 'Tab SoC A', device: 'tablet', slot: 'soc', price: 70, q: 7, tier: 1 },
    { id: 'tb_ram_8', name: 'RAM 8GB', device: 'tablet', slot: 'ram', price: 28, q: 5, tier: 1 },
    { id: 'tb_screen_10', name: 'Screen 10"', device: 'tablet', slot: 'screen', price: 50, q: 5, tier: 1 },
    { id: 'tb_batt_7k', name: 'Battery 7000mAh', device: 'tablet', slot: 'battery', price: 25, q: 4, tier: 1 },
    { id: 'tb_case_slim', name: 'Slim Case', device: 'tablet', slot: 'case', price: 16, q: 3, tier: 1 },
    // Laptop parts
    { id: 'lp_cpu_m1', name: 'Mobile CPU M1', device: 'laptop', slot: 'cpu', price: 90, q: 8, tier: 1 },
    { id: 'lp_gpu_m1', name: 'Mobile GPU M1', device: 'laptop', slot: 'gpu', price: 80, q: 7, tier: 1 },
    { id: 'lp_ram_16', name: 'RAM 16GB', device: 'laptop', slot: 'ram', price: 40, q: 6, tier: 1 },
    { id: 'lp_screen_15', name: 'Screen 15"', device: 'laptop', slot: 'screen', price: 60, q: 6, tier: 1 },
    { id: 'lp_batt_50w', name: 'Battery 50Wh', device: 'laptop', slot: 'battery', price: 35, q: 5, tier: 1 },
    { id: 'lp_case_alu', name: 'Aluminum Shell', device: 'laptop', slot: 'case', price: 45, q: 8, tier: 1 },
    // Watch parts
    { id: 'wt_soc_w1', name: 'Wearable SoC', device: 'watch', slot: 'soc', price: 25, q: 5, tier: 1 },
    { id: 'wt_screen_1', name: 'OLED 1.2"', device: 'watch', slot: 'screen', price: 15, q: 6, tier: 1 },
    { id: 'wt_batt_300', name: 'Battery 300mAh', device: 'watch', slot: 'battery', price: 8, q: 4, tier: 1 },
    { id: 'wt_case_sport', name: 'Sport Band', device: 'watch', slot: 'case', price: 10, q: 4, tier: 1 },
  ],
  // A massively expanded board with many dynamic events for a chaotic market.
  boardTiles: [
    { key: 'expo', label: 'Tech Expo (Demand +20%)', modifiers: { demand: 1.2 }, days: 5 },
    { key: 'short', label: 'Global Chip Shortage', modifiers: { partCost: 1.3, velocity: 0.8 }, days: 10 },
    { key: 'surge', label: 'Marketing Surge (Rep ++)', modifiers: { repPerDay: 0.5 }, days: 7 },
    { key: 'press', label: 'Influencer Endorsement', modifiers: { demand: 1.15, sweet: 1.05 }, days: 5 },
    { key: 'patent', label: 'Patent Troll Lawsuit', modifiers: { demand: 0.85 }, days: 7 },
    { key: 'pricewar', label: 'Competitor Price War', modifiers: { sweet: 0.85, velocity: 1.2 }, days: 7 },
    { key: 'trend_ph', label: 'Mobile Gaming Trend', modifiers: { phoneDemand: 1.3 }, days: 7 },
    { key: 'trend_tb', label: 'E-Learning Boom', modifiers: { tabletDemand: 1.3 }, days: 7 },
    { key: 'trend_lp', label: 'Remote Work Shift', modifiers: { laptopDemand: 1.4 }, days: 10 },
    { key: 'trend_wt', label: 'Fitness Craze', modifiers: { watchDemand: 1.5 }, days: 7 },
    { key: 'none1', label: 'Calm Week', modifiers: {}, days: 7 },
    { key: 'eff', label: 'Logistics Breakthrough', modifiers: { velocity: 1.15, partCost: 0.9 }, days: 7 },
    { key: 'recession', label: 'Economic Downturn', modifiers: { demand: 0.75, sweet: 0.9 }, days: 14 },
    { key: 'boom', label: 'Economic Boom', modifiers: { demand: 1.3, sweet: 1.1 }, days: 10 },
    { key: 'none2', label: 'Stable Week', modifiers: {}, days: 7 },
    { key: 'scandal', label: 'Competitor Scandal', modifiers: { demand: 1.2 }, days: 7 },
  ],
};