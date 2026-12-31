import type { BuyerId, PhoneDesign } from '../design/types';
import type { Product } from './types';

/**
 * Nobody queues for the phone they have seen already. What a buyer notices from across the shop is compared with
 * the phones of the same maker for the same people in the last two years.
 */
const LOOKS_BACK = 730;
/** Share of the people who walk past, by how many things are new. From six on nobody minds. */
const PASS_BY = [0.6, 0.52, 0.42, 0.3, 0.18, 0.07];

/** Something a buyer notices, and how to tell whether it is new. */
const NOTICED: { name: string; of(d: PhoneDesign): string | number }[] = [
  { name: 'the chip', of: (d) => d.inside.chip },
  { name: 'the screen', of: (d) => d.display.panel },
  {
    name: 'its size',
    of: (d) => `${Math.round(d.body.width / 3)} ${Math.round(d.body.thickness)}`,
  },
  { name: 'the main camera', of: (d) => d.camera.lenses[0] ?? '' },
  { name: 'the other cameras', of: (d) => d.camera.lenses.slice(1).join(' ') },
  { name: 'the front', of: (d) => `${d.front.button} ${d.display.cutout}` },
  { name: 'the back', of: (d) => d.back.material },
  { name: 'the frame', of: (d) => d.frame.material },
  { name: 'the colour', of: (d) => `${d.back.colour} ${d.back.pattern}` },
  { name: 'the radio', of: (d) => d.inside.modem },
  { name: 'the lock', of: (d) => d.inside.unlock },
  { name: 'the battery', of: (d) => Math.round(Math.log(d.inside.battery) / 0.14) },
];

export interface SeenBefore {
  /** Share of the people who walk past, 0 for a phone that is new to them. */
  share: number;
  /** The phone it is so like, and how many things are new since. Null where there was none. */
  like: Product | null;
  news: string[];
}
export function seenBefore(
  design: PhoneDesign,
  group: BuyerId,
  products: readonly Product[],
  designs: readonly PhoneDesign[],
  day: number,
): SeenBefore {
  const all = products
    .filter((p) => p.group === group && day - p.launched < LOOKS_BACK)
    .flatMap((like) => {
      const old = designs.find((d) => d.id === like.design);
      if (!old) return [];
      return [
        { like, news: NOTICED.filter(({ of }) => of(design) !== of(old)).map((n) => n.name) },
      ];
    });
  const [first] = all.toSorted((a, b) => a.news.length - b.news.length);
  if (!first) return { share: 0, like: null, news: [] };
  return { ...first, share: PASS_BY[first.news.length] ?? 0 };
}
