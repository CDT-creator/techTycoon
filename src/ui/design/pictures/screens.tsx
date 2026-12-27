import { memo } from 'react';
import type { Panel } from '../../../design/catalog/types';
import type { Hex, Wallpaper } from '../../../design/types';
import { paintWallpaper } from '../../../three/phone/screen';
import { area, block, oval, type Pen } from './brushes';
import { Painted } from './painted';

export const WallpaperPicture = memo(function WallpaperPicture({
  wallpaper,
  colour,
  width = 82,
  height = 164,
}: {
  wallpaper: Wallpaper;
  colour: Hex;
  width?: number;
  height?: number;
}) {
  return (
    <Painted
      name={`paper ${wallpaper} ${colour}`}
      width={width}
      height={height}
      paint={(c, w, h) => paintWallpaper(c, w, h, wallpaper, colour)}
    />
  );
});

/** The corner of a panel that bends, peeling away. */
function curl(c: Pen, h: number) {
  const [up, along] = [h * 0.6, h * 0.42];
  area(c, '#c4c7cd', `M0 ${up} ${along} ${h} 0 ${h}Z`);
  const g = c.createLinearGradient(0, h, along * 0.72, up + h * 0.08);
  g.addColorStop(0.42, '#8b8e96');
  g.addColorStop(0.6, '#f4f5f7');
  g.addColorStop(1, '#a4a7ae');
  c.fillStyle = g;
  c.shadowColor = 'rgba(0,0,0,0.6)';
  c.shadowBlur = h * 0.05;
  c.beginPath();
  c.moveTo(0, up);
  c.quadraticCurveTo(along * 0.3, up + h * 0.06, along * 0.74, up + h * 0.09);
  c.quadraticCurveTo(along * 0.72, up + h * 0.26, along, h);
  c.closePath();
  c.fill();
  c.shadowBlur = 0;
}

/** The same dark picture on every panel, with its pixels under a loupe. */
function paintPanel(c: Pen, w: number, h: number, panel: Panel, colour: Hex) {
  const { contrast, kind, maxBrightness } = panel;
  paintWallpaper(c, w, h, 'orbit', colour);
  // Weak panels wash colour out, and light leaks through their black.
  c.globalCompositeOperation = 'saturation';
  c.fillStyle = `rgba(128,128,128,${((1 - panel.colour) * 0.7).toFixed(3)})`;
  c.fillRect(0, 0, w, h);
  const leak = kind === 'lcd' ? Math.round((1 - contrast) * 84) : 0;
  c.globalCompositeOperation = 'screen';
  c.fillStyle = `rgb(${leak},${leak + 2},${Math.round(leak * 1.2)})`;
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'source-over';
  const power = Math.log2(maxBrightness / 250) / 4.6;
  c.fillStyle = `rgba(0,0,0,${(0.5 * Math.max(0, 1 - power * 1.3)).toFixed(3)})`;
  c.fillRect(0, 0, w, h);
  // A bright panel makes the sunlit side of the planet glare.
  const glare = c.createRadialGradient(w * 0.36, h * 0.44, 0, w * 0.36, h * 0.44, h * 0.62);
  glare.addColorStop(0, `rgba(255,244,226,${(0.78 * power).toFixed(2)})`);
  glare.addColorStop(1, 'rgba(255,226,190,0)');
  c.globalCompositeOperation = 'lighter';
  c.fillStyle = glare;
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'source-over';
  if (panel.flexible) curl(c, h);
  const [x, y, r] = [w * 0.72, h * 0.62, h * 0.33];
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = `rgb(${leak * 0.7},${leak * 0.7},${leak * 0.85})`;
  c.fill();
  c.clip();
  const vivid = (hue: [number, number, number]) => {
    const grey = 120;
    return `rgb(${hue.map((v) => Math.round(grey + (v - grey) * (0.35 + panel.colour * 0.65))).join()})`;
  };
  const [red, green, blue] = [vivid([255, 58, 44]), vivid([54, 224, 84]), vivid([52, 98, 255])];
  const step = r * 0.52;
  for (let i = -3; i <= 3; i++)
    for (let j = -3; j <= 3; j++) {
      const [px, py] = [x + i * step, y + j * step];
      if (kind === 'lcd')
        [red, green, blue].forEach((tone, k) =>
          block(
            c,
            tone,
            px + (k - 1.5) * step * 0.32,
            py - step * 0.42,
            step * 0.24,
            step * 0.84,
            step * 0.04,
          ),
        );
      else {
        // Small green dots between larger red and blue ones.
        const tone = (i + j) % 2 ? red : blue;
        const dots = (dx: number, dy: number, size: number) => {
          oval(c, tone, px + dx, py + dy, step * 0.3 * size);
          oval(c, green, px + step / 2 + dx, py + step / 2 + dy, step * 0.2 * size);
        };
        if (panel.id === 'oledTandem') {
          c.globalAlpha = 0.45;
          dots(step * 0.13, step * 0.15, 1);
          c.globalAlpha = 1;
        }
        dots(0, 0, panel.id === 'oledClear' ? 1.24 : 1);
        if (panel.id === 'oledMicroLens')
          for (const [dx, dy] of [
            [0, 0],
            [0.5, 0.5],
          ] as const)
            oval(
              c,
              'rgba(255,255,255,0.75)',
              px + (dx - 0.08) * step,
              py + (dy - 0.09) * step,
              step * 0.075,
            );
      }
    }
  c.restore();
  c.lineWidth = h * 0.022;
  c.strokeStyle = '#ffffff';
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.stroke();
}
export const PanelPicture = memo(function PanelPicture({
  panel,
  colour,
}: {
  panel: Panel;
  colour: Hex;
}) {
  return (
    <Painted
      name={`panel ${panel.id} ${colour}`}
      width={174}
      height={130}
      paint={(c, w, h) => paintPanel(c, w, h, panel, colour)}
    />
  );
});
