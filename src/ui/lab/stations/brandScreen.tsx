import { useDeferredValue, useMemo } from 'react';
import { sound } from '../../../audio';
import { choices } from '../../../design/catalog';
import { shades } from '../../../design/catalog/colours';
import type { Wallpaper } from '../../../design/types';
import { patch } from '../../design/panel';
import { WallpaperPicture } from '../../design/pictures/screens';
import { inline, paintNote } from '../../design/words';
import { Family } from '../Family';
import type { StationProps } from '../station';
import { Paints } from './brandPaints';

/** Colours that light a screen well. */
// prettier-ignore
const LIVELY = shades(
  'Tangerine', 'Poppy', 'Bubblegum', 'Raspberry', 'Wisteria', 'Iris', 'Cobalt', 'Azure', 'Lagoon',
  'Emerald', 'Lime', 'Sunflower', 'Sand', 'Storm',
);

/** What the screen shows in the shop window. Free, and the first thing anybody sees. */
export function ScreenPage({ design, edit, look }: StationProps) {
  const { name, display, back, year } = design;
  // The pictures follow a moment behind, so that a finger on the chart stays quick.
  const colour = useDeferredValue(display.wallpaperColour);
  const suits = useMemo(() => [back.colour, back.colour2, ...LIVELY], [back.colour, back.colour2]);
  return (
    <>
      <Paints
        rolled
        label="Wallpaper colour"
        suits={suits}
        value={display.wallpaperColour}
        onChange={(hex) => {
          edit(
            patch('display', { wallpaperColour: hex }),
            'display.paperColour',
            paintNote('wallpaper', name, hex),
          );
          look('front');
        }}
      />
      <div className="brand-papers">
        <Family
          label="Wallpaper"
          options={choices.wallpaper}
          value={display.wallpaper}
          year={year}
          fill
          onPick={(o) => {
            sound('pick');
            edit(
              patch('display', { wallpaper: o.id as Wallpaper }),
              'display.wallpaper',
              `Gave ${name} the ${inline(o.name)} wallpaper`,
            );
            look('front');
          }}
          picture={(o) => <WallpaperPicture wallpaper={o.id as Wallpaper} colour={colour} />}
        />
      </div>
    </>
  );
}
