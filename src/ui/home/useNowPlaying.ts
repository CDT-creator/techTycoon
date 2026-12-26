import { useState, useSyncExternalStore } from 'react';
import { music, type TrackInfo } from '../../audio';
import { useGame } from '../../state/store';

const now = () => music.now();

/** What is playing, with controls that are remembered in the settings. */
export function useNowPlaying() {
  const playing = useSyncExternalStore(music.subscribe, now);
  const on = useGame((s) => s.settings.music);
  const choice = useGame((s) => s.settings.track);
  /** Asked for, but still being made ready. */
  const [coming, setComing] = useState<TrackInfo | null>(null);
  const waiting = coming && coming !== playing ? coming : null;

  return {
    on,
    /** Null until the first tap, because browsers keep pages silent until then. */
    track: waiting ?? playing,
    toggle: () => useGame.getState().setSettings({ music: !on }),
    next() {
      const at = music.tracks.indexOf(waiting ?? playing ?? music.tracks[0]!);
      const track = music.tracks[(at + 1) % music.tracks.length]!;
      setComing(track);
      if (choice !== 'auto') {
        useGame.getState().setSettings({ track: track.id });
        return;
      }
      // Play this one now, and go on taking turns after it.
      music.play(track.id);
      music.play('auto');
    },
  };
}
