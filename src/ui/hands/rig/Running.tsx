import { useLayoutEffect, useRef } from 'react';
import type { RigSetting } from '../../../business';
import { degreesNow } from './climate';
import { minutesAt } from './water';
import { degreesText, stay } from './words';
import { thousandsAt } from './wear';

/** The instrument that runs while something is happening to the phone. */
function reading(setting: RigSetting, t: number): string {
  switch (setting.test) {
    case 'drop':
      return `${setting.metres.toFixed(1)}\u00a0m`;
    case 'water':
      return stay(minutesAt(t, setting.minutes));
    case 'bend':
      return `${Math.round(setting.kilograms * Math.min(1, Math.max(0, (t - 0.25) / 1.25)))}\u00a0kg`;
    case 'climate':
      return degreesText(degreesNow(t, setting.degrees));
    case 'wear':
      return Math.round(thousandsAt(t, setting.thousands) * 1000).toLocaleString('en-GB');
  }
}
const SAYS: Record<RigSetting['test'], string> = {
  drop: 'and the stone does not move',
  water: 'a minute goes by quickly here',
  bend: 'on its middle',
  climate: 'and somebody has shut the door',
  wear: 'times in and out',
};

export function Running({ setting }: { setting: RigSetting }) {
  const figure = useRef<HTMLElement>(null);
  // Laid out at once, so that no frame is left to write on a figure that has gone.
  useLayoutEffect(() => {
    const began = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      // Written by hand: thirty letters a second are no reason to draw the page anew.
      figure.current!.textContent = reading(setting, (now - began) / 1000);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [setting]);
  return (
    <div className="rig-running" role="status">
      <b ref={figure} className="figure">
        {reading(setting, 0)}
      </b>
      <span>{SAYS[setting.test]}</span>
    </div>
  );
}
