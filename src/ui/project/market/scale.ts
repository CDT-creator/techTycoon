import type { PriceAnswer } from '../../../business';
import type { Scale } from './Result';

/** One scale for everything that may be tried, so that a change is seen as a change. */
export const scaleOf = (answers: readonly PriceAnswer[]): Scale => ({
  most: Math.max(...answers.map(({ phones }) => phones.high)) * 1.04,
  top: Math.max(...answers.map(({ phones, received }) => phones.high * received)) * 1.04,
});
