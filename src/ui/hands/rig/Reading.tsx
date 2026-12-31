import { useLayoutEffect, useRef } from 'react';
import type { RigSetting } from '../../../business';
import type { Rig } from './play';
import { nowText } from './words';

/** The instrument while something is being done to the phone: how much it is, and what that is like. */
export function Reading({ rig, first }: { rig: Rig; first: RigSetting }) {
  const figure = useRef<HTMLElement>(null);
  const like = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    // Written by hand: thirty figures a second are no reason to draw the page anew.
    const write = (setting: RigSetting) => {
      const now = nowText(setting);
      figure.current!.textContent = now.figure;
      like.current!.textContent = now.like;
    };
    write(first);
    rig.onAmount = write;
    return () => {
      rig.onAmount = null;
    };
  }, [rig, first]);
  return (
    <div className="rig-running" role="status">
      <b ref={figure} className="figure" />
      <span ref={like} />
    </div>
  );
}
