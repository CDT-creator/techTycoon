import { Gauge } from 'lucide-react';
import { type Settings, useGame } from '../../../state/store';
import { Button, SectionHeading, type Segment, SegmentedControl } from '../../kit';
import { speedLine, type SpeedResult, verdict } from '../speed';
import { Copyable } from './Copyable';
import { version } from './version';

const set = (s: Partial<Settings>) => useGame.getState().setSettings(s);
const THEMES: Segment<Settings['theme']>[] = [
  { id: 'auto', label: 'Automatic' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
];
const UNITS: Segment<Settings['units']>[] = [
  { id: 'metric', label: 'Grams and mm' },
  { id: 'imperial', label: 'Ounces and inches' },
];
const QUALITIES: Segment<Settings['quality']>[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Medium' },
  { id: 'high', label: 'High' },
];
const ABOUT_QUALITY: Record<Settings['quality'], string> = {
  auto: 'As sharp as this phone can keep up with.',
  low: 'Softer edges, cooler phone, longer battery.',
  medium: 'A little softer than your screen can show.',
  high: 'Every pixel your screen has. Works the phone hard.',
};

export function LookSettings() {
  const { theme, units } = useGame((s) => s.settings);
  return (
    <section>
      <SectionHeading title="Look" />
      <div className="home-choice">
        <span className="k-label">Theme</span>
        <SegmentedControl
          label="Theme"
          options={THEMES}
          value={theme}
          onChange={(id) => set({ theme: id })}
        />
      </div>
      <div className="home-choice">
        <span className="k-label">Units</span>
        <SegmentedControl
          label="Units"
          options={UNITS}
          value={units}
          onChange={(id) => set({ units: id })}
        />
      </div>
    </section>
  );
}

interface PictureProps {
  result: SpeedResult | null;
  onCheck(): void;
}

export function PictureSettings({ result, onCheck }: PictureProps) {
  const quality = useGame((s) => s.settings.quality);
  return (
    <section>
      <SectionHeading title="3D picture" hint={ABOUT_QUALITY[quality]} />
      <SegmentedControl
        label="3D quality"
        options={QUALITIES}
        value={quality}
        onChange={(id) => set({ quality: id })}
      />
      <div className="home-speed" role="status">
        {result ? (
          <>
            <p className="home-speed-now">
              <b className="figure">{result.fps}</b>
              <span>frames a second. {verdict(result.fps)}</span>
            </p>
            <Copyable
              label="Send us this line"
              text={speedLine(result, version)}
              rows={4}
              action="Copy the line"
            />
          </>
        ) : (
          <p className="k-hint">
            The speed check spins your phone for six seconds and counts the frames. We cannot try
            every phone, so the result helps us a lot.
          </p>
        )}
      </div>
      <Button icon={Gauge} wide onClick={onCheck}>
        {result ? 'Check again' : 'Check the speed'}
      </Button>
    </section>
  );
}
