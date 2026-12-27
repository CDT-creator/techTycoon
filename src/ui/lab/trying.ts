import { create } from 'zustand';
import { setSounds } from '../../audio';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';

/**
 * The phone as it would be, for as long as a finger rests on a choice. Null when
 * nothing is being tried. Anything in the lab may read it.
 */
export const useTrying = create<{ phone: PhoneDesign | null }>()(() => ({ phone: null }));

export const tryOn = (phone: PhoneDesign | null) => {
  if (useTrying.getState().phone !== phone) useTrying.setState({ phone });
};

/**
 * A choice is run without being made: `shown` while a finger rests on it, with the
 * phone and the camera following, or `counted`, only to work out what it would do.
 */
type Trial = 'shown' | 'counted';
let trial: Trial | null = null;
let counted: PhoneDesign | null = null;
export const trialNow = () => trial;

function run(as: Trial, action: () => void) {
  trial = as;
  // Nothing may sound as if it had been chosen.
  setSounds(false);
  try {
    action();
  } finally {
    trial = null;
    setSounds(useGame.getState().settings.sounds);
  }
}

export const showOutcome = (action: () => void) => run('shown', action);

/** The phone a choice would lead to, from the choice's own action. Null when it changes nothing. */
export function outcomeOf(action: () => void): PhoneDesign | null {
  counted = null;
  run('counted', action);
  return counted;
}

/** What a change comes to while it is only a trial. Called by the lab in place of the change. */
export function takeOutcome(phone: PhoneDesign) {
  if (trial === 'counted') counted = phone;
  else tryOn(phone);
}
