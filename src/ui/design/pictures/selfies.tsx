import { memo } from 'react';
import type { Selfie } from '../../../design/catalog/types';
import { area, block, oval, type Pen, stroke } from './brushes';
import { paintHarbour } from './harbour';
import { blank, Painted } from './painted';
import { detailOf, develop } from './photographs';

interface Friend {
  skin: string;
  shade: string;
  hair: string;
  top: string;
  long: boolean;
}
const FRIENDS: Friend[] = [
  { skin: '#e2a37e', shade: '#c98562', hair: '#4a2c22', top: '#c23f2c', long: true },
  { skin: '#8d5a3c', shade: '#74452b', hair: '#1f1a1c', top: '#f2c14e', long: false },
  { skin: '#f0c3a2', shade: '#d9a37f', hair: '#c4702f', top: '#2f7f8c', long: false },
];

/** Someone at arm's length, with the harbour behind. 20 units is the height of a head. */
function paintFriend(c: Pen, { skin, shade, hair, top, long }: Friend) {
  if (long) block(c, hair, -13.5, -10, 27, 36, 11);
  block(c, top, -25, 26, 50, 50, 14);
  area(c, 'rgba(255,255,255,0.14)', 'M-25 40 -14 27 -6 28 -18 76 -25 76');
  block(c, shade, -5, 14, 10, 15, 4);
  area(c, skin, 'M-5 24 5 24 0 31');
  oval(c, skin, -11.6, 3, 2.2, 3);
  oval(c, skin, 11.6, 3, 2.2, 3);
  oval(c, skin, 0, 2, 11.6, 14.4);
  c.save();
  c.beginPath();
  c.ellipse(0, 2, 11.6, 14.4, 0, 0, Math.PI * 2);
  c.clip();
  area(c, shade, 'M6 -14 14 -14 14 20 2 20 8 8');
  c.restore();
  // Hair, brows, eyes, nose and a grin
  c.fillStyle = hair;
  c.beginPath();
  c.moveTo(-12.6, 1);
  c.bezierCurveTo(-15, -20, 15, -22, 12.8, 1);
  c.bezierCurveTo(11, -6, 8, -8, 3, -8.6);
  c.bezierCurveTo(-3, -7.6, -10, -8, -12.6, 1);
  c.fill();
  stroke(c, 'rgba(255,255,255,0.18)', 0.8, -7, -13, -1, -15, 5, -14);
  for (const s of [-1, 1]) {
    stroke(c, hair, 1, s * 7, -3.2, s * 4.6, -4, s * 2.8, -3.4);
    oval(c, '#ffffff', s * 4.8, 0.6, 2.1, 1.5);
    oval(c, '#33241f', s * 4.6, 0.6, 1.2);
    oval(c, '#ffffff', s * 4.6 - 0.4, 0.1, 0.36);
    oval(c, 'rgba(214,80,60,0.22)', s * 6.6, 5.2, 2.6, 1.7);
  }
  stroke(c, shade, 0.8, 0.4, 1.6, 1.5, 5, -0.3, 5.4);
  c.fillStyle = '#7c2a24';
  c.beginPath();
  c.moveTo(-4.8, 8.2);
  c.quadraticCurveTo(0, 14.6, 4.8, 8.2);
  c.fill();
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.moveTo(-4.3, 8.4);
  c.quadraticCurveTo(0, 11, 4.3, 8.4);
  c.fill();
}

/** Front cameras that fit a whole group in. */
const WIDE_SELFIES = ['selfie5', 'selfie18'];

type FrontCamera = Pick<Selfie, 'id' | 'quality' | 'megapixels'>;

/** You at arm's length, and your friends too if they fit in. */
export function paintSelfie(c: Pen, w: number, h: number, camera: FrontCamera) {
  const { id, quality, megapixels } = camera;
  const across = (detailOf(quality, megapixels) * w) / 350;
  const small = blank(across, (across * h) / w);
  const group = WIDE_SELFIES.includes(id);
  small.translate(small.canvas.width / 2, small.canvas.height / 2);
  small.scale(small.canvas.width / 100, small.canvas.width / 100);
  small.save();
  small.translate(6, -8);
  paintHarbour(small, (colour) => colour, true);
  small.restore();
  const spots: [number, number, number, number][] = group
    ? [
        [-27, 12, 0.72, 1],
        [27, 9, 0.74, 2],
        [0, 6, 0.86, 0],
      ]
    : [[0, 2, 1.12, 0]];
  for (const [x, y, size, who] of spots) {
    small.save();
    small.translate(x, y);
    small.scale(size, size);
    paintFriend(small, FRIENDS[who]!);
    small.restore();
  }
  small.setTransform(1, 0, 0, 1, 0, 0);
  develop(small, quality, false, false);
  c.imageSmoothingQuality = 'high';
  c.drawImage(small.canvas, 0, 0, w, h);
}

/** You, as the front camera sees you. */
export const SelfiePicture = memo(function SelfiePicture({ camera }: { camera: FrontCamera }) {
  if (!camera.quality)
    return (
      <svg viewBox="-50 -37.5 100 75" className="parts-line">
        <path
          d="M-25 50C-25 30-18 24-6 22V16C-16 10-14-14 0-14S16 10 6 16V22C18 24 25 30 25 50"
          strokeDasharray="3 3.4"
        />
      </svg>
    );
  return (
    <Painted
      name={`selfie ${camera.id}`}
      width={104}
      height={78}
      paint={(c, w, h) => paintSelfie(c, w, h, camera)}
    />
  );
});
