import { memo } from 'react';
import type { Pen } from './brushes';
import { blank, Painted } from './painted';
import { detailOf, paintPhotograph, type Seen } from './photographs';

/** How much closer the loupe looks. */
const CLOSER = 4.5;

/**
 * The lighthouse once more, under a loupe in the corner of the photograph. On a small tile
 * every lens takes a fine picture by day; what sets them apart is what is left up close.
 */
function underLoupe(c: Pen, h: number, lens: Seen, night: boolean) {
  const r = h * 0.33;
  const [x, y] = [r + h * 0.05, h - r - h * 0.05];
  // Fewer dots than the lens really leaves, so that the difference shows at the size of a thumb.
  const dots = Math.max(9, r * 2 * (detailOf(lens.quality, lens.megapixels) / 350) ** 1.6);
  const near = blank(dots, dots);
  const { width, height } = near.canvas;
  paintPhotograph(near, width, height, { ...lens, zoom: lens.zoom * CLOSER }, night);
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.clip();
  c.imageSmoothingEnabled = false;
  c.drawImage(near.canvas, x - r, y - r, r * 2, r * 2);
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,0.92)';
  c.lineWidth = h * 0.028;
  c.stroke();
}

interface SampleProps {
  lens: Seen;
  night?: boolean;
  width?: number;
  loupe?: boolean;
}

/** The picture this lens would take from the same spot. */
export const SamplePicture = memo(function SamplePicture({
  lens,
  night = false,
  width = 104,
  loupe = false,
}: SampleProps) {
  // A close-up is a loupe already, and a depth map has nothing to look closer at.
  const near = loupe && lens.type !== 'macro' && lens.type !== 'depth';
  return (
    <Painted
      name={`sample ${lens.id} ${lens.zoom} ${lens.crop} ${night} ${near}`}
      width={width}
      height={Math.round(width * 0.75)}
      paint={(c, w, h) => {
        paintPhotograph(c, w, h, lens, night);
        if (near) underLoupe(c, h, lens, night);
      }}
    />
  );
});
