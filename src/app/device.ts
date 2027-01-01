/**
 * The player's own phone, as far as only the Android app gets hold of it. The game is one and the same everywhere.
 * On a page in a browser `device()` is null, and nothing of the app is packed: Vite writes `IN_APP` as `false` there.
 *
 * - `app` is the build for the shops, `app-test` the one for the maker, with dev mode in it.
 */
export const IN_APP = import.meta.env.MODE === 'app' || import.meta.env.MODE === 'app-test';

type Native = typeof import('./native');
let native: Native | null = null;
export const device = () => native;

/** Before anything is drawn. */
export async function meetDevice() {
  if (IN_APP) native = await import('./native');
}
