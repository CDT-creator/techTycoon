import { useDeferredValue, useEffect, useRef } from 'react';
import { catalog, pick } from '../../../design/catalog';
import { limits } from '../../../design/engineering';
import type { Hex } from '../../../design/types';
import { factsOf } from '../../design/figures';
import { patch } from '../../design/panel';
import { PlacePicture, PLACES, saidIn } from '../../design/pictures/parts';
import { inline } from '../../design/words';
import { measure } from '../../kit';
import { Dial } from '../Dial';
import { Meter } from '../Meter';
import type { StationProps } from '../station';

const nits = (n: number) => measure(n, 1, 'nits');
/** To steps too small to see, so that dragging does not paint every nit. */
const rounded = (n: number) => Math.round(10 ** (Math.round(Math.log10(n) * 28) / 28));
/** Enough for a room, and what the cost of more light is counted from. */
const INDOORS = 250;

/** How bright it gets, where that is enough, and what it costs. */
export function LightPage({ design, edit, expert }: StationProps) {
  const { display, name, year } = design;
  const panel = pick(catalog.panels, display.panel);
  const { hours, usual, drains, glass } = factsOf(design);
  const dim = factsOf(patch('display', { brightness: INDOORS })(design)).hours;
  const ordinary = `The usual phone of ${year} lasts ${measure(usual.hours, 0.1, 'hours')}.`;
  useSpill(display.brightness, display.wallpaperColour);
  // While the dial moves, the pictures catch up when there is time.
  const { wallpaper, wallpaperColour, brightness } = useDeferredValue(display);
  const screen = { wallpaper, wallpaperColour, glass: glass.id, nits: rounded(brightness), panel };
  return (
    <>
      <ul className="display-places">
        {PLACES.map((place) => (
          <li key={place.id}>
            <PlacePicture place={place} screen={screen} />
            <b>{place.name}</b>
            <small>{saidIn(place, screen)}</small>
          </li>
        ))}
      </ul>
      <Dial
        label="Brightness"
        dial="brightness"
        design={design}
        edit={edit}
        note={`Changed how bright ${name} gets`}
        value={display.brightness}
        {...limits.brightness}
        most={{
          value: panel.maxBrightness,
          why: `The ${inline(panel.name)} stops at ${nits(panel.maxBrightness)}.`,
        }}
        format={nits}
      />
      <p className="display-note">
        Nits count how strongly a screen shines. The usual phone of {year} has{' '}
        {measure(usual.brightness, 10)}.
      </p>
      <Meter
        label="Hours of use"
        value={hours}
        max={Math.max(24, dim)}
        text={`${hours.toFixed(1)} h`}
        note={
          display.brightness > INDOORS && dim - hours >= 0.05
            ? `Kept at ${nits(INDOORS)}, enough for a room, it would last ${(dim - hours).toFixed(1)} hours longer. ${ordinary}`
            : ordinary
        }
      />
      {expert && (
        <Meter
          label="What the screen draws"
          value={drains.screen}
          max={1.4}
          text={measure(drains.screen, 0.01, 'W')}
          note={`The usual screen of ${year} draws ${measure(usual.screenDrain, 0.01, 'W')}. Size, panel, lines, speed and brightness all count.`}
        />
      )}
    </>
  );
}

/** Light from the screen, falling into the dark room around it. It lies under the figures. */
function useSpill(brightness: number, colour: Hex) {
  const spill = useRef<HTMLElement>(null);
  useEffect(() => {
    const light = document.createElement('i');
    light.className = 'display-spill';
    document.querySelector('.lab')?.prepend(light);
    spill.current = light;
    return () => light.remove();
  }, []);
  useEffect(() => {
    const power = Math.min(1, Math.max(0, Math.log10(brightness / 200) / 1.5));
    spill.current!.style.setProperty('--power', `${power}`);
    spill.current!.style.setProperty('--tone', colour);
  }, [brightness, colour]);
}
