import { useEffect } from 'react';
import { useStable } from '../ui/kit/shared';
import { IN_APP } from './device';

/** The part of the browser's history that is needed here, so it can be tested. */
export interface Steps {
  /** Puts a step on top, for Back to take away. False where that is not allowed. */
  add(): boolean;
  /** Takes it away again. The browser reports that as going back as well. */
  take(): void;
}

/**
 * The Back button of a phone closes what is open, then goes back one screen, and
 * leaves the game only when nothing is left. Browsers call it going back in the
 * history, so there is one spare step on top for as long as Back has something to do.
 * The app hears of the button itself, and needs no steps.
 */
export function openBack(steps: Steps) {
  const open: (() => void)[] = [];
  /** The way out of the present screen, if it has one. */
  let leave: (() => void) | null = null;
  let spare = false;
  let barred = false;
  /** Steps taken away here, and not by the player. */
  let own = 0;
  return {
    /** Look again whether Back has something to do. */
    settle() {
      const busy = open.length > 0 || !!leave;
      if (barred || busy === spare) return;
      spare = busy;
      if (!busy) {
        own += 1;
        steps.take();
      } else if (!steps.add()) barred = true;
    },
    screen(way: (() => void) | null) {
      leave = way;
    },
    /** Say how to close what has just opened. Returns what to call when it has closed. */
    opened(close: () => void) {
      open.push(close);
      return () => void open.splice(open.lastIndexOf(close), 1);
    },
    /** The button itself was pressed. False when there was nothing for it to do. */
    press(): boolean {
      const way = open.at(-1) ?? leave;
      way?.();
      return !!way;
    },
    /** The history went back a step. */
    went() {
      if (own) own -= 1;
      else {
        spare = false;
        (open.at(-1) ?? leave)?.();
      }
    },
  };
}

const back = openBack({
  add() {
    if (IN_APP) return false;
    try {
      history.pushState(history.state, '');
      return true;
    } catch {
      // Some pages show the game in a frame that may not touch the history.
      return false;
    }
  },
  take: () => history.back(),
});

export const pressBack = () => back.press();

let waiting = 0;
/** One thing often closes as another opens, so look once both are done. */
const settleSoon = () => {
  clearTimeout(waiting);
  waiting = window.setTimeout(back.settle, 0);
};

/** Put this once at the top of the app, with the way out of the present screen. */
export function useBackButton(leave: (() => void) | null) {
  useEffect(() => {
    back.screen(leave);
    settleSoon();
  }, [leave]);
  useEffect(() => {
    const went = () => {
      back.went();
      settleSoon();
    };
    addEventListener('popstate', went);
    return () => removeEventListener('popstate', went);
  }, []);
}

/**
 * For anything that lies on top of a screen, and for a second step within one: Back
 * closes it first. Give null where there is nothing to go back from.
 */
export function useBack(close: (() => void) | null) {
  const latest = useStable(() => close?.());
  const some = close !== null;
  useEffect(() => {
    if (!some) return undefined;
    const closed = back.opened(latest);
    settleSoon();
    return () => {
      closed();
      settleSoon();
    };
  }, [latest, some]);
}
