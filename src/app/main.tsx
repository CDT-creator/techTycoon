import '@fontsource-variable/instrument-sans/standard.css';
import '../ui/tokens.css';
import './app.css';
import { createRoot } from 'react-dom/client';
import { type Screen, useGame } from '../state/store';
import { App } from './App';
import { device, meetDevice } from './device';

/** The preview page can reload us when it is updated; this keeps the player's place. */
interface Hot {
  snapshot(read: () => unknown): void;
  ready?(start: (data: unknown) => void): void;
  data?: unknown;
}
const hot = (window as { claude?: { hot?: Hot } }).claude?.hot;

function start(data: unknown) {
  const stack = (data as { stack?: Screen[] } | undefined)?.stack;
  const { company, designs } = useGame.getState();
  const known = (s: Screen) => !('id' in s) || designs.some((d) => d.id === s.id);
  if (company && Array.isArray(stack) && stack.length && stack.every(known))
    useGame.setState({ stack });
  createRoot(document.getElementById('root')!).render(<App />);
  // Two pictures later the first one is there to be seen.
  requestAnimationFrame(() => requestAnimationFrame(() => device()?.ready()));
}

await meetDevice();

hot?.snapshot(() => ({ stack: useGame.getState().stack }));
if (hot?.ready) hot.ready(start);
else start(hot?.data);
