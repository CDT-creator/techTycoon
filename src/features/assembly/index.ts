import { Config } from '../../config';
import type { GameState, InventoryItem, ProductionBatch } from '../../state';

/**
 * Look up a part definition by id.  Returns undefined if not found.
 */
function partById(id: string) {
  return Config.parts.find((p) => p.id === id);
}

/**
 * Compute the aggregate quality and total cost of an assembled device based
 * on the provided slots.  If any required slot is missing a part the
 * `missing` flag is returned.  The returned `cost` is the sum of the paid
 * prices on the inventory entries, falling back to the part list price if
 * no paid field exists (for example when auto‑assembling).  Pure function.
 */
export function computeQuality(device: string, slots: Record<string, InventoryItem | undefined>): { q: number; missing: boolean; cost: number } {
  const tmpl = Config.devices.find((d) => d.key === device);
  if (!tmpl) return { q: 0, missing: true, cost: 0 };
  let q = 0;
  let missing = false;
  let cost = 0;
  for (const s of tmpl.slots) {
    const ent = slots[s];
    if (!ent) {
      missing = true;
      continue;
    }
    const p = partById(ent.id);
    const qPart = ent && typeof (ent as any).q === 'number' ? (ent as any).q : p ? p.q : 0;
    q += qPart;
    cost += ent && typeof ent.paid === 'number' ? ent.paid : p ? p.price : 0;
  }
  return { q, missing, cost };
}

/**
 * Create a production batch from the current assembly state.  Removes the
 * used inventory items, deducts their cost from money and enqueues a
 * ProductionBatch.  Returns true on success.  If any required slot is
 * missing this function does nothing and returns false.  Mutative on state.
 */
export function createBatch(
  state: GameState,
  device: string,
  name: string,
  price: number,
  units: number,
  slots: Record<string, InventoryItem | undefined>
): boolean {
  const { q, missing, cost } = computeQuality(device, slots);
  if (missing) return false;
  // Remove parts from inventory
  const usedIds = new Set(Object.values(slots).filter(Boolean).map((it) => (it as InventoryItem).id + ':' + (it as InventoryItem).paid));
  state.inventory = state.inventory.filter((it) => !usedIds.has(it.id + ':' + it.paid));
  // Apply partCost modifier
  let partCostMultiplier = 1;
  for (const e of state.effects) {
    if (e.modifiers?.partCost) partCostMultiplier *= e.modifiers.partCost;
  }
  const actualCost = Math.round(cost * partCostMultiplier);
  // Deduct cost and push production batch
  state.money -= actualCost;
  const pb: ProductionBatch = {
    id: `${Date.now()}`,
    device,
    name,
    quality: q,
    price,
    units,
    unitsDone: 0,
    goodUnits: 0,
  };
  state.inProduction.push(pb);
  state.logEntry(`Started production of ${units} ${device.toUpperCase()} units${name ? ` (${name})` : ''}.`);
  return true;
}