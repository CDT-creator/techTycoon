/** Width of the picture of the garage for each unit of its height. */
const SHAPE = 1920 / 890;
/** How app.css slides it when the screen has another shape. */
const SLIDE = 0.3;

/**
 * Where things are in the picture, as shares of its width and height. They follow
 * from the set in scripts/rooms/rooms.py: move something there and it moves here.
 */
const picture = {
  /** Under the lamp in the middle of the bench, where a phone puts its foot. */
  foot: { x: 0.47, y: 0.594 },
  /** The upper edge of the lower shelf, and of the one over it. */
  shelf: 0.3014,
  above: 0.119,
  /** The stretch of shelf that neither the lamp nor the phone hides. */
  free: { from: 0.555, to: 0.79 },
};

interface Size {
  width: number;
  height: number;
}
export interface Places {
  foot: { x: number; y: number };
  /** Where the other phones stand, and how tall a phone fits under the next shelf. */
  shelf: { left: number; width: number; y: number; room: number };
}

/** The same places in pixels. The picture always covers the screen, so some of it may be cut off. */
export function placesIn({ width, height }: Size): Places {
  const wide = Math.max(width, height * SHAPE);
  const tall = wide / SHAPE;
  const x = (share: number) => (width - wide) * SLIDE + share * wide;
  const y = (share: number) => (height - tall) / 2 + share * tall;
  // On an upright tablet the shelf would be out of sight, so everything moves in.
  const left = Math.min(x(picture.free.from), width * 0.62);
  return {
    foot: { x: Math.min(x(picture.foot.x), width * 0.48), y: y(picture.foot.y) },
    shelf: {
      left,
      width: Math.min(x(picture.free.to), width - 8) - left,
      y: y(picture.shelf),
      room: (picture.shelf - picture.above) * tall,
    },
  };
}
