import type { Measured } from '../../../business';

/** The test lab, one page after another. */
export type LabPage = 'sheet' | 'bugs' | 'try' | 'ready';
export const PAGES: LabPage[] = ['sheet', 'bugs', 'try', 'ready'];

/** On the button to the next page. */
export const ONWARD: Record<Exclude<LabPage, 'ready'>, string> = {
  sheet: 'And what is wrong with it?',
  bugs: 'Is that all?',
  try: 'When is it ready?',
};

/** Milliseconds for each line of the sheet. */
export const TAKES: Record<Measured['id'], number> = {
  hours: 2100,
  warm: 1700,
  held: 1700,
  weight: 1500,
  drop: 1900,
};
/** A moment to arrive, and the time between one bug and the next. */
export const ARRIVE = 700;
export const TAG = 420;
