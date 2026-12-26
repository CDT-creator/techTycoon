import {
  BoxGeometry,
  CylinderGeometry,
  LatheGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import type { Company, Hex, PhoneDesign } from '../../../design/types';
import { slab, solid } from '../../solid';
import { mix, readable } from '../colour';
import { itemSize } from '../layout';
import { strip } from '../ribbon';
import { coil, Parts, wire } from './parts';
import { PRINTS } from './prints';

/** Colours shared by the accessories, so they look like one family. */
export interface Family {
  plastic: Hex;
  trim: Hex;
  accent: Hex;
  dark: Hex;
}
interface Order {
  d: PhoneDesign;
  company: Company;
  c: Family;
}
/** Lying face up on z = 0, centred, with its top towards +Y. */
type Make = (p: Parts, o: Order) => unknown;

const STEEL = '#c9cacd';
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const peg = (r: number, long: number, sides = 20) => new CylinderGeometry(r, r, long, sides);

/** The plug on the end of a charging cable, pointing down (-Y). */
function plug(p: Parts, c: Family, x: number, y: number, z: number, turn = 0) {
  const place = (off: number) => ({
    x: x + Math.sin(turn) * off,
    y: y - Math.cos(turn) * off,
    z,
    rz: turn,
  });
  p.add('plastic', slab(0.95, 1.5, 0.52, 0.2, 0.14), c.plastic, place(0));
  p.add('metal', slab(0.78, 0.62, 0.26, 0.05, 0.1), STEEL, place(1.02));
}

function cable(p: Parts, c: Family, braided: boolean) {
  const r = braided ? 0.17 : 0.14;
  const path = coil(3, 2.05, 2.75, r, [
    [v(-1.05, -1.35, 0.32), v(-1.05, -1.9, 0.32), v(-0.7, -2.35, 0.3)],
    [v(0.75, -2.5, 0.5), v(1.15, -1.9, 0.4), v(1.1, -1.35, 0.34)],
  ]);
  p.add(braided ? 'cloth' : 'plastic', wire(path, r, 190), braided ? c.accent : c.plastic);
  plug(p, c, -1.05, -0.62, 0.3, Math.PI);
  plug(p, c, 1.1, -0.62, 0.3, Math.PI);
  const tie = strip(
    [
      [-0.5, 0],
      [-0.44, 0.62],
      [0, 0.86],
      [0.44, 0.62],
      [0.5, 0],
    ],
    0.55,
    0,
    false,
  );
  p.add(braided ? 'leather' : 'cloth', tie, braided ? '#8a5a3a' : c.dark, {
    y: 2.4,
    rz: Math.PI / 2,
  });
}

/** A charger lying on its side, pins towards the top. */
function charger(p: Parts, c: Family, w: number, h: number, t: number, ports: number) {
  p.add('plastic', slab(w, h - 1, t, 0.5, 0.42), c.plastic, { y: -0.5, z: t / 2 });
  for (const x of [-0.75, 0.75])
    p.add('metal', peg(0.2, 1.2, 16), STEEL, { x, y: h / 2 - 0.5, z: t / 2 });
  // Seen on top, so the maker's mark and the ports are both in view.
  p.print(1.3, 1.3, 0.012, PRINTS.badge, { y: -0.35, z: t }, 0.64);
  for (let i = 0; i < ports; i++) {
    const x = (i - (ports - 1) / 2) * 1.35;
    p.add('plastic', slab(0.92, 0.36, 0.08, 0.17, 0.02), c.dark, {
      x,
      y: 0.5 - h / 2,
      z: t / 2,
      rx: Math.PI / 2,
    });
  }
}

const makers: Record<string, Make> = {
  cable: (p, { c }) => cable(p, c, false),
  cableBraided: (p, { c }) => cable(p, c, true),
  charger: (p, { c }) => charger(p, c, 3.6, 4.6, 2.3, 1),
  chargerFast: (p, { c }) => charger(p, c, 4.6, 5.6, 2.6, 2),

  chargerDesk: (p, { c }) => {
    const curve = [
      [0, 0.76],
      [2.7, 0.76],
      [3.1, 0.72],
      [3.3, 0.55],
      [3.32, 0.3],
      [3.2, 0.06],
      [3, 0],
      [0, 0],
    ];
    p.add(
      'cloth',
      new LatheGeometry(curve.map(([x, y]) => new Vector2(x, y)).reverse(), 56),
      c.trim,
      { rx: Math.PI / 2 },
    );
    p.add('metal', new TorusGeometry(3.3, 0.06, 8, 64), STEEL, { z: 0.34 });
    p.add('plastic', new TorusGeometry(1.9, 0.035, 6, 48), c.accent, { z: 0.78 });
    p.add(
      'plastic',
      wire([v(0, 3.2, 0.35), v(0.1, 3.5, 0.2), v(0.8, 3.45, 0.14), v(1.6, 3.05, 0.14)], 0.13),
      c.plastic,
    );
  },

  guide: (p) => {
    p.print(6, 10.5, 0.05, { ...PRINTS.letter, w: 0.3, h: 0.3 }, { x: 0.05, y: -0.05 });
    p.print(6, 10.5, 0.07, PRINTS.guide, { z: 0.06 });
  },
  letter: (p) => p.print(6.2, 9.4, 0.03, PRINTS.letter),
  stickers: (p) => p.print(6.2, 9.4, 0.03, PRINTS.stickers),
  postcards: (p) => {
    p.print(6.4, 9.6, 0.04, PRINTS.postcard2, { x: 0.5, y: 0.1, rz: -0.09 });
    p.print(6.4, 9.6, 0.04, PRINTS.postcard, { x: -0.2, y: 0, z: 0.05, rz: 0.03 });
  },
  poster: (p) => p.print(6.4, 9, 0.14, PRINTS.poster),

  simPin: (p) => {
    p.add('metal', new TorusGeometry(0.42, 0.075, 8, 32), STEEL, { y: 0.6, z: 0.08 });
    p.add('metal', new CylinderGeometry(0.03, 0.07, 1.5, 10), STEEL, {
      y: -0.5,
      z: 0.08,
      rz: Math.PI,
    });
  },

  earphones: (p, { c }) => {
    const r = 0.085;
    p.add(
      'plastic',
      wire(
        coil(4, 1.9, 2.5, r, [
          [v(-0.5, 0.5, 0.4), v(-1, -0.6, 0.2), v(-0.9, -1.6, 0.2)],
          [v(0.6, -2.2, 0.3), v(0.9, -1.3, 0.2), v(0.8, 0.4, 0.4)],
        ]),
        r,
        200,
        6,
      ),
      c.plastic,
    );
    for (const side of [-1, 1]) {
      const at = { x: side * 0.72, y: 0.95, z: 0.42 };
      p.add('plastic', new SphereGeometry(0.52, 20, 14).scale(1, 1, 0.75), c.plastic, at);
      p.add(
        'metal',
        new SphereGeometry(0.3, 16, 8, 0, Math.PI * 2, 0, 1.2).scale(1, 0.4, 1),
        STEEL,
        { ...at, z: 0.74, rx: Math.PI / 2 },
      );
      p.add('plastic', peg(0.13, 1), c.plastic, { x: side * 0.68, y: 0.35, z: 0.4 });
    }
    p.add('metal', peg(0.11, 0.9), STEEL, { x: 2.05, y: -2.35, z: 0.2, rz: 0.9 });
    p.add('plastic', peg(0.17, 0.9), c.plastic, { x: 1.35, y: -1.8, z: 0.2, rz: 0.9 });
  },

  earbuds: (p, { c }) => {
    p.add('plastic', slab(5.6, 4.6, 2.3, 1.9, 0.95, 2.3), c.plastic, { z: 1.15 });
    p.add('plastic', slab(5.62, 4.62, 0.05, 1.9, 0.01, 2.3), c.trim, { z: 1.15 });
    // The seam of the lid, and a light that shows the charge.
    p.add('plastic', slab(4.9, 0.05, 0.03, 0.02, 0.01), c.trim, { y: 0.75, z: 2.29 });
    p.add('plastic', peg(0.09, 0.03, 14), '#4fc07a', { y: 0.25, z: 2.3, rx: Math.PI / 2 });
    p.print(1.2, 1.2, 0.012, PRINTS.badge, { y: -0.8, z: 2.29 }, 0.59);
  },

  adapter: (p, { c }) => {
    p.add(
      'plastic',
      wire([v(-0.2, -1.6, 0.3), v(-0.35, -0.6, 0.2), v(0.25, 0.5, 0.2), v(0, 1.5, 0.3)], 0.13),
      c.plastic,
    );
    p.add('plastic', peg(0.33, 1.4), c.plastic, { x: -0.18, y: -2.3, z: 0.35 });
    p.add('plastic', peg(0.18, 0.05), c.dark, { x: -0.18, y: -3.01, z: 0.35 });
    plug(p, c, 0, 2.1, 0.32, Math.PI);
  },

  cloth: (p, { c }) => {
    p.add('cloth', slab(7, 7, 0.06, 0.12, 0.02), mix(c.accent, '#ffffff', 0.25), { z: 0.03 });
    p.add('cloth', slab(6.7, 3.4, 0.06, 0.12, 0.02), mix(c.accent, '#ffffff', 0.4), {
      y: -1.6,
      z: 0.09,
      rz: 0.02,
    });
  },

  caseClear: (p, { d }) => {
    const s = itemSize('caseClear', d);
    const t = s.t;
    const r = d.body.radius / 10 + 0.15;
    const hollow = solid({
      width: s.w,
      height: s.h,
      radius: r,
      profile: [
        { inset: 0.12, z: 0 },
        { inset: 0, z: 0.12 },
        { inset: 0, z: t - 0.05 },
        { inset: 0.05, z: t },
        { inset: 0.12, z: t, sharp: true },
        { inset: 0.14, z: 0.1, sharp: true },
      ],
      capBack: true,
      capFront: true,
    });
    p.add('clear', hollow, '#ffffff');
    // The way the light gathers in the rim is what makes clear plastic visible.
    p.add(
      'clear',
      solid({
        width: s.w,
        height: s.h,
        radius: r,
        profile: [
          { inset: 0, z: t - 0.03, sharp: true },
          { inset: 0.12, z: t + 0.01, sharp: true },
        ],
      }),
      '#ffffff',
    );
  },

  caseLeather: (p, { d, c }) => {
    const { w, h } = itemSize('caseLeather', d);
    const hide = mix(c.accent, '#5a3a26', 0.55);
    p.add('leather', slab(w, h, 0.4, 0.7, 0.16), hide, { z: 0.2 });
    p.add('leather', slab(w - 0.05, 1.1, 0.03, 0.3, 0.01), mix(hide, '#000000', 0.35), {
      y: h / 2 - 0.62,
      z: 0.4,
    });
    const stitch = (x: number, y: number, up: boolean) =>
      p.add(
        'leather',
        new BoxGeometry(up ? 0.05 : 0.22, up ? 0.22 : 0.05, 0.03),
        mix(hide, '#ffffff', 0.55),
        { x, y, z: 0.405 },
      );
    for (let y = -h / 2 + 0.9; y < h / 2 - 1.3; y += 0.62)
      for (const x of [-1, 1]) stitch(x * (w / 2 - 0.26), y, true);
    for (let x = -w / 2 + 0.9; x < w / 2 - 0.6; x += 0.62) stitch(x, -h / 2 + 0.26, false);
  },

  screenFilm: (p, { d }) => {
    const { w, h } = itemSize('screenFilm', d);
    p.add('clear', slab(w, h, 0.04, d.body.radius / 10, 0.01), '#ffffff', { z: 0.02 });
    p.print(2.4, 0.8, 0.02, PRINTS.tab, { y: -h / 2 + 0.9, z: 0.05 }, 0.2);
  },

  pin: (p) => {
    p.add('metal', new CylinderGeometry(1.05, 1.05, 0.2, 48), '#d9b36a', {
      z: 0.14,
      rx: Math.PI / 2,
    });
    p.print(1.86, 1.86, 0.05, PRINTS.badge, { z: 0.22 }, 0.92);
  },

  strap: (p, { c }) => {
    const loop = [
      [0, -2.9],
      [0.9, -2.2],
      [1.15, -0.4],
      [0.7, 1.3],
      [0, 2],
      [-0.7, 1.3],
      [-1.15, -0.4],
      [-0.9, -2.2],
      [-0.05, -2.9],
    ];
    p.add(
      'cloth',
      wire(
        loop.map(([x, y]) => v(x!, y!, 0.18)),
        0.17,
        70,
      ),
      c.accent,
    );
    p.add('metal', slab(0.7, 0.9, 0.42, 0.12, 0.1), STEEL, { y: 2.15, z: 0.22 });
    p.add(
      'cloth',
      wire(
        [v(-0.1, 2.5, 0.2), v(-0.35, 3, 0.2), v(0, 3.4, 0.2), v(0.35, 3, 0.2), v(0.1, 2.5, 0.2)],
        0.06,
        30,
        6,
      ),
      c.dark,
    );
  },

  stand: (p, { c }) => {
    p.add('metal', slab(5.4, 6.4, 0.34, 0.6, 0.12), mix(c.accent, STEEL, 0.6), { z: 0.17 });
    p.add('metal', slab(3.6, 4.3, 0.3, 0.45, 0.1), STEEL, { y: 0.55, z: 0.5 });
    p.add('plastic', slab(2.4, 0.34, 0.12, 0.16, 0.05), c.dark, { y: -2.5, z: 0.36 });
    p.add('metal', peg(0.22, 3), STEEL, { y: 2.85, z: 0.44, rz: Math.PI / 2 });
  },

  toteBag: (p) => {
    const canvas = '#efe6d2';
    p.add('cloth', slab(8, 8.6, 0.4, 0.2, 0.18), canvas, { y: -0.5, z: 0.2 });
    p.print(4.4, 4.4, 0.012, PRINTS.tote, { y: -0.7, z: 0.4 });
    for (const [x, z] of [
      [-0.3, 0.14],
      [0.25, 0.36],
    ] as const) {
      const path = [
        [-1.9, 0],
        [-1.8, 0.9],
        [-1.2, 1.5],
        [0, 1.75],
        [1.2, 1.5],
        [1.8, 0.9],
        [1.9, 0],
      ];
      p.add(
        'cloth',
        wire(
          path.map(([a, b]) => v(a! + x, 3.2 + b!, z)),
          0.15,
          60,
        ),
        mix(canvas, '#000000', 0.14),
      );
    }
  },

  memoryCard: (p, { c }) => {
    p.add('plastic', slab(2.6, 3.2, 0.12, 0.2, 0.04), c.trim, { z: 0.06 });
    p.print(1.7, 2.3, 0.08, PRINTS.card, { z: 0.13 }, 0.12);
  },
};

/** Anything without its own model is a plain card, so nothing chosen goes missing. */
const plainCard: Make = (p) => p.add('paper', new BoxGeometry(6, 9, 0.1), '#ffffff', { z: 0.05 });

export function makeItem(
  id: string,
  d: PhoneDesign,
  company: Company,
  c: Family,
  parts = new Parts(),
): Parts {
  (makers[id] ?? plainCard)(parts, { d, company, c });
  return parts;
}

export function familyOf(d: PhoneDesign, pale: boolean): Family {
  return pale
    ? { plastic: '#f3f2ee', trim: '#c9c8c4', accent: d.frame.colour, dark: '#2a2a2d' }
    : {
        plastic: '#29292d',
        trim: '#4a4a50',
        accent: readable(d.frame.colour, '#29292d', 1.4),
        dark: '#0f0f11',
      };
}
