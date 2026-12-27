import { rivalsNow } from './ready/rivalsNow';
import { rivalsThen } from './ready/rivalsThen';

export type { Rival } from './ready/makers';
export { starters } from './ready/starters';

/**
 * Phones from other companies, to measure yours against, oldest first. Each company keeps to
 * its own style, and at least two phones are on sale in every year.
 */
export const rivals = [...rivalsThen, ...rivalsNow];
