import { beforeEach, expect, it, vi } from 'vitest';
import { opened, waitingFor } from '../business';
import { blankPhone } from '../ui/home/blank';
import { useGame } from '../state/store';
import { DAY, openClock, passDay, stopWhenLeaving } from './clock';

beforeEach(() => {
  vi.useFakeTimers();
  useGame.setState({
    company: { founder: 'Ada', name: 'Kite', logo: 'orbit', colour: '#f2663c' },
    business: opened(2007, 1),
    designs: [],
    running: false,
    stack: [{ name: 'home' }],
  });
});
const hands = {
  set: (run: () => void, after: number) => setTimeout(run, after) as unknown as number,
  clear: (id: number) => clearTimeout(id),
};

it('lets one day pass in two seconds, and four in the same time at the highest speed', () => {
  const pass = vi.fn();
  const clock = openClock(pass, hands);
  clock.run(1);
  vi.advanceTimersByTime(DAY - 1);
  expect(pass).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1 + DAY * 2);
  expect(pass).toHaveBeenCalledTimes(3);
  clock.run(4);
  vi.advanceTimersByTime(DAY);
  expect(pass).toHaveBeenCalledTimes(7);
  clock.stop();
  vi.advanceTimersByTime(DAY * 50);
  expect(pass).toHaveBeenCalledTimes(7);
});

it('can be stopped by what a day brings', () => {
  const clock = openClock(() => clock.stop(), hands);
  clock.run(2);
  vi.advanceTimersByTime(DAY * 5);
  expect(vi.getTimerCount()).toBe(0);
});

it('never makes up for time that was lost', () => {
  const pass = vi.fn();
  const clock = openClock(pass, hands);
  clock.run(1);
  vi.advanceTimersByTime(DAY * 0.9);
  clock.stop();
  vi.advanceTimersByTime(DAY * 100);
  clock.run(1);
  vi.advanceTimersByTime(DAY * 0.9);
  expect(pass).not.toHaveBeenCalled();
});

it('stops of its own accord where nothing else would hold it', () => {
  const poor = opened(2007, 1);
  // The money runs out with the pay of January.
  useGame.setState({
    business: { ...poor, day: 29, money: { ...poor.money, cash: 100_00 } },
    running: true,
  });
  expect(passDay().map((h) => h.kind)).toEqual(expect.arrayContaining(['month', 'bank']));
  expect(waitingFor(useGame.getState().business!)).toBeNull();
  expect(useGame.getState().running).toBe(false);
});

it('stands still after the player went elsewhere, and goes on after a question', () => {
  const unwatch = stopWhenLeaving();
  const { go, back, setRunning } = useGame.getState();
  setRunning(true);
  go({ name: 'settings' });
  expect(useGame.getState().running).toBe(false);
  back();
  setRunning(true);
  const { business } = useGame.getState();
  useGame.setState({ business: { ...business!, showing: [{ kind: 'year', year: 2008 }] } });
  go({ name: 'news', year: 2008 });
  expect(useGame.getState().running).toBe(true);
  unwatch();
});

it('knows no phone that is not there', () => {
  useGame.setState({ designs: [blankPhone(2007)], running: true });
  expect(passDay()).toEqual([]);
  expect(useGame.getState().business!.day).toBe(1);
});
