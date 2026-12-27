import { Pause, Play, SkipForward } from 'lucide-react';
import { IconButton } from '../kit';
import { useNowPlaying } from './useNowPlaying';

/** A pause button, a way to skip the track, and what is playing. */
export function NowPlaying() {
  const { on, track, toggle, next } = useNowPlaying();
  return (
    <div className="home-playing" role="group" aria-label="Music">
      <IconButton
        label={on ? 'Pause the music' : 'Play the music'}
        icon={on ? Pause : Play}
        word={on ? 'Pause' : 'Play'}
        onClick={toggle}
      />
      <IconButton
        label="Next track"
        icon={SkipForward}
        word="Next"
        disabled={!on || !track}
        onClick={next}
      />
      <p aria-live="polite">
        <b>{on ? (track?.name ?? 'Music') : 'Music is off'}</b>
        <span>{on ? (track?.blurb ?? 'Starts with a tap.') : 'Nice and quiet.'}</span>
      </p>
    </div>
  );
}
