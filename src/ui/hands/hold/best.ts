/** The best results of the little games. A frame may refuse storage, and then they last as long as the page. */
const KEY = 'tech-tycoon-best/';
const known = new Map<string, number>();

export function best(game: string): number {
  if (!known.has(game)) {
    let saved = 0;
    try {
      saved = Number(localStorage.getItem(KEY + game)) || 0;
    } catch {
      // Nothing was kept, so everything is a record.
    }
    known.set(game, saved);
  }
  return known.get(game)!;
}
/** Keeps a result. True when it is better than any before it. */
export function keepBest(game: string, result: number): boolean {
  if (result <= best(game)) return false;
  known.set(game, result);
  try {
    localStorage.setItem(KEY + game, String(result));
  } catch {
    // It is still the best of this visit.
  }
  return true;
}
