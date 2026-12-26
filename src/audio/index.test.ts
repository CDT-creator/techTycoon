import { expect, it, vi } from 'vitest';
import { music, setSounds, sound } from './index';

it('stays silent and calm where there is no audio', () => {
  music.setVolume(2);
  music.play('no such track');
  music.mood('reveal');
  music.start();
  sound('tap');
  setSounds(false);
  sound('reveal');
  music.stop();
  expect(music.now()).toBeNull();
});

it('lists its tracks for the settings screen', () => {
  expect(music.tracks.length).toBeGreaterThanOrEqual(5);
  for (const t of music.tracks) {
    expect(t.name).toMatch(/^[A-Z][\w ]+$/);
    expect(t.blurb).toMatch(/\.$/);
  }
  const stop = music.subscribe(vi.fn());
  expect(stop()).toBe(true);
});
