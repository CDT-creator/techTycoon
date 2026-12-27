import { type CSSProperties, type ReactNode, useLayoutEffect, useState } from 'react';
import { Button } from '../ui/kit';
import { setRoom } from './turn';
import './app.css';

/** Upright and narrower than this, it is a phone that has not been turned. */
const PHONE = 600;
const KEY = 'tech-tycoon/turned';

const read = () => ({ width: innerWidth, height: innerHeight });
const kept = () => {
  try {
    return localStorage.getItem(KEY) === 'yes';
  } catch {
    return false;
  }
};

/**
 * The game is played sideways. On a phone held upright this asks for a turn, and
 * for phones that keep their picture upright it can draw everything turned.
 */
export function Frame({ children }: { children: ReactNode }) {
  const [room, setSize] = useState(read);
  const [round, setRound] = useState(kept);
  const upright = room.width < room.height && room.width < PHONE;
  const turned = upright && round;
  useLayoutEffect(() => {
    const measure = () => setSize(read());
    const watch = new ResizeObserver(measure);
    watch.observe(document.documentElement);
    addEventListener('resize', measure);
    return () => {
      watch.disconnect();
      removeEventListener('resize', measure);
    };
  }, []);
  const [width, height] = turned ? [room.height, room.width] : [room.width, room.height];
  // Before anything inside measures itself.
  setRoom({ width, height }, turned);

  const turn = () => {
    setRound(true);
    try {
      localStorage.setItem(KEY, 'yes');
    } catch {
      // It asks again next time.
    }
  };
  const style = {
    width,
    height,
    '--vw': `${width / 100}px`,
    '--vh': `${height / 100}px`,
    transform: turned ? `translateX(${height}px) rotate(90deg)` : undefined,
  } as CSSProperties;
  return (
    <div className="app" style={style} data-turned={turned || undefined}>
      {children}
      {upright && !turned && <TurnMe onTurn={turn} />}
    </div>
  );
}

function TurnMe({ onTurn }: { onTurn(): void }) {
  return (
    <div className="turn-me">
      <svg viewBox="0 0 120 120" aria-hidden>
        <g>
          <rect x="36" y="14" width="48" height="92" rx="9" />
          <path d="M54 22h12" />
        </g>
        <path d="M96 70a38 38 0 0 1-26 32m0 0 3-10m-3 10 10 3" />
      </svg>
      <h1>Turn your phone sideways</h1>
      <p>The lab needs the width.</p>
      <Button onClick={onTurn}>My screen stays upright</Button>
    </div>
  );
}
