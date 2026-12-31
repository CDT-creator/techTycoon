import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { Button } from '../ui/kit';
import { listenForEchoes } from './echo';
import { switchOffBehind } from './overlay';
import {
  isUpright,
  roomIn,
  setRoom,
  type Size,
  transformOf,
  useAppRoom,
  useMayStand,
} from './turn';
import { keyboardUp, readWindow, showField, writing } from './window';
import './app.css';

const KEY = 'tech-tycoon/turned';
const kept = () => {
  try {
    return localStorage.getItem(KEY) === 'yes';
  } catch {
    return false;
  }
};

/**
 * The game is played sideways. On a phone held upright this asks for a turn, and
 * for phones that keep their picture upright it can draw everything turned. A screen
 * that is made for an upright phone gets it as it is.
 */
export function Frame({ children }: { children: ReactNode }) {
  const [round, setRound] = useState(kept);
  // The first drawing already has the right room. Nobody is watching it yet.
  const [upright, setUpright] = useState(() => {
    const size = readWindow();
    setRoom(roomIn(size, isUpright(size) && round));
    return isUpright(size);
  });
  const last = useRef<Size>(readWindow());
  const stands = useMayStand();

  useLayoutEffect(() => {
    const measure = () => {
      const now = readWindow();
      // A keyboard only covers part of the game. The game keeps its shape and slides up instead.
      if (keyboardUp(now, last.current, writing())) return showField();
      last.current = now;
      setRoom(roomIn(now, isUpright(now) && round && !stands));
      return setUpright(isUpright(now));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(document.documentElement);
    addEventListener('resize', measure);
    return () => {
      watch.disconnect();
      removeEventListener('resize', measure);
    };
  }, [round, stands]);
  useEffect(() => listenForEchoes(window), []);

  const turn = () => {
    setRound(true);
    try {
      localStorage.setItem(KEY, 'yes');
    } catch {
      // It asks again next time.
    }
  };
  const room = useAppRoom();
  const style = {
    width: room.width,
    height: room.height,
    '--vw': `${room.width / 100}px`,
    '--vh': `${room.height / 100}px`,
    transform: transformOf(room),
  } as CSSProperties;
  return (
    <div className="app" style={style} data-turned={room.turned || undefined}>
      {children}
      {upright && !round && !stands && <TurnMe onTurn={turn} />}
    </div>
  );
}

function TurnMe({ onTurn }: { onTurn(): void }) {
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const switchOn = switchOffBehind(card.current!);
    card.current!.focus();
    return switchOn;
  }, []);
  return (
    <div ref={card} className="turn-me" role="dialog" aria-labelledby="turn-me" tabIndex={-1}>
      <svg viewBox="0 0 120 120" aria-hidden>
        <g>
          <rect x="36" y="14" width="48" height="92" rx="9" />
          <path d="M54 22h12" />
        </g>
        <path d="M96 70a38 38 0 0 1-26 32m0 0 3-10m-3 10 10 3" />
      </svg>
      <h1 id="turn-me">Turn your phone sideways</h1>
      <p>The lab needs the width.</p>
      <Button onClick={onTurn}>My screen stays upright</Button>
    </div>
  );
}
