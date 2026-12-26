import { Pause, Play, SkipForward } from 'lucide-react';
import { IconButton } from '../kit';
import { useNowPlaying } from './useNowPlaying';

/** The track, a pause button and a way to skip it. */
export function NowPlaying() {
  const { on, track, toggle, next } = useNowPlaying();
  return (
    <div className="home-playing" role="group" aria-label="Music">
      <IconButton
        label={on ? 'Pause the music' : 'Play the music'}
        icon={on ? Pause : Play}
        onClick={toggle}
      />
      <p aria-live="polite">
        <b>{on ? (track?.name ?? 'Music') : 'Music is off'}</b>
        <span>{on ? (track?.blurb ?? 'Starts with your next tap.') : 'Nice and quiet.'}</span>
      </p>
      <IconButton label="Next track" icon={SkipForward} disabled={!on || !track} onClick={next} />
    </div>
  );
}
