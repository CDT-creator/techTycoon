import type { Business, Product } from '../../business';
import type { PhoneDesign } from '../../design/types';

/** The pages of a phone that is on sale or was. `end` is there once its sale is over. */
export type PageId = 'end' | 'sales' | 'money' | 'reviews' | 'phone';
/** What can still be decided while it sells. Each takes the place of the page until it is done. */
export type StepId = 'reorder' | 'clear';

/** What every page is given. */
export interface PageProps {
  product: Product;
  design: PhoneDesign;
  business: Business;
}

/** The page each phone was left at, for coming back to it. */
export const leftAt = new Map<string, PageId>();

/**
 * Milliseconds a button has to be held for an order that takes much of the cash, and for giving away what the
 * weeks to come would still have brought. As long as on the launch plan.
 */
export const HOLD = 1100;
