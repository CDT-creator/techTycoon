import { useSyncExternalStore } from 'react';
import { buzz, canBuzz, setBuzzing } from '../../../app/buzz';
import { music, sound } from '../../../audio';
import { type Settings, useGame } from '../../../state/store';
import { SectionHeading, Slider, Toggle } from '../../kit';
import { groupKeys } from '../../kit/shared';

const AUTO = {
  id: 'auto',
  name: 'Take turns',
  blurb: 'All of them, one after another. A different one opens each visit.',
};
const OPTIONS = [AUTO, ...music.tracks];
const now = () => music.now();
const percent = (v: number) => `${Math.round(v * 100)}%`;
const set = (s: Partial<Settings>) => useGame.getState().setSettings(s);

export function MusicSettings() {
  const { music: on, musicVolume, track, sounds, buzzes } = useGame((s) => s.settings);
  return (
    <section>
      <SectionHeading title="Sound" />
      <Toggle
        label="Music"
        hint="Seven tunes, played live by the game."
        checked={on}
        onChange={(checked) => set({ music: checked })}
      />
      {on && (
        <>
          <Slider
            label="Volume"
            value={musicVolume}
            min={0}
            max={1}
            step={0.05}
            standard={0.6}
            format={percent}
            onChange={(v) => set({ musicVolume: v })}
          />
          <Tracks value={track} />
        </>
      )}
      <Toggle
        label="Interface sounds"
        hint="Small clicks and chimes, in tune with the music."
        checked={sounds}
        onChange={(checked) => {
          set({ sounds: checked });
          if (checked) setTimeout(() => sound('pick'));
        }}
      />
      {canBuzz() && (
        <Toggle
          label="Buzzing"
          hint="Your own phone feels what yours in the game goes through."
          checked={buzzes}
          onChange={(checked) => {
            set({ buzzes: checked });
            setBuzzing(checked);
            buzz('ring');
          }}
        />
      )}
    </section>
  );
}

function Tracks({ value }: { value: string }) {
  const playing = useSyncExternalStore(music.subscribe, now);
  return (
    <div className="home-tracks" role="radiogroup" aria-label="Track" onKeyDown={groupKeys}>
      {OPTIONS.map((t) => (
        <button
          key={t.id}
          type="button"
          data-item
          role="radio"
          aria-checked={t.id === value}
          tabIndex={t.id === value ? 0 : -1}
          onClick={() => set({ track: t.id })}
        >
          <i className="home-radio" />
          <span>
            <b>{t.name}</b>
            {t.blurb}
          </span>
          {t.id === playing?.id && (
            <span className="home-bars" role="img" aria-label="Playing now">
              <i />
              <i />
              <i />
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
