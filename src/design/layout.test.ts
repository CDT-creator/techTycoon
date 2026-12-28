import { describe, expect, it } from 'vitest';
import { bodyShape } from '../three/phone/shape';
import { choices } from './catalog';
import { newPhone } from './defaults';
import {
  bodyBox,
  bodyPath,
  cameraLayout,
  type Circle,
  cutoutPath,
  distanceTo,
  edgeLayout,
  frameLip,
  frontLayout,
  platePath,
  type Side,
  straightRun,
} from './layout';
import type {
  CameraArrangement,
  CameraHousing,
  CameraPlace,
  Cutout,
  FrontButton,
  Grille,
  PhoneDesign,
  Port,
  SideKey,
} from './types';

type Parts = {
  [K in 'body' | 'camera' | 'display' | 'details' | 'inside' | 'front']?: Partial<PhoneDesign[K]>;
};
const base = newPhone();
function phone(over: Parts = {}): PhoneDesign {
  const d = structuredClone(base);
  for (const [key, value] of Object.entries(over)) Object.assign(d[key as keyof Parts], value);
  return d;
}
const ids = <T extends string>(group: keyof typeof choices) => choices[group].map((c) => c.id as T);

const BODIES: Partial<PhoneDesign['body']>[] = [
  { width: 72, height: 150, radius: 12, thickness: 7.9 },
  { width: 44, height: 88, radius: 4, thickness: 14 },
  { width: 44, height: 90, radius: 22, thickness: 18, backCurve: 1 },
  { width: 92, height: 185, radius: 24, thickness: 5 },
  { width: 60, height: 100, radius: 1, thickness: 11, backCurve: 0.5 },
];
const LENSES = ['wide200large', 'ultra50large', 'peri200', 'tele50close', 'macro2'];

const apart = (a: Circle, b: Circle) => Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r;

function checkCamera(d: PhoneDesign, label: string) {
  const { lenses, flash, ringLight, plates, reader, window } = cameraLayout(d);
  const body = bodyBox(d);
  expect(lenses.length, label).toBe(d.camera.lenses.length);
  const circles: Circle[] = [...lenses, ...(flash ? [flash] : []), ...(reader ? [reader] : [])];
  if (ringLight) circles[0] = { ...lenses[0]!, r: ringLight.outer };
  circles.forEach((a, i) => {
    expect(a.r, `${label}: size`).toBeGreaterThan(0.4);
    expect(distanceTo(body, a.x, a.y) + a.r, `${label}: inside the body`).toBeLessThanOrEqual(-1);
    circles
      .slice(i + 1)
      .forEach((b) => expect(apart(a, b), `${label}: overlap`).toBeGreaterThan(0.2));
  });
  for (const p of plates) {
    expect(p.width, `${label}: housing width`).toBeLessThanOrEqual(body.width + 1e-6);
    expect(p.y + p.height / 2, `${label}: housing top`).toBeLessThanOrEqual(body.height / 2 + 1e-6);
    expect(p.y - p.height / 2, `${label}: housing foot`).toBeGreaterThan(-body.height / 2);
  }
  if (window) {
    expect(window.height, `${label}: window on the bar`).toBeLessThan(plates[0]!.height);
    for (const c of [...lenses, ...(flash ? [flash] : [])])
      expect(distanceTo(window, c.x, c.y) + c.r, `${label}: behind the window`).toBeLessThan(0);
  }
  if (plates.length === 1 && d.camera.housing !== 'islands')
    for (const c of [...lenses, ...(flash ? [flash] : [])]) {
      const p = plates[0]!;
      const radius = d.camera.housing === 'step' || d.camera.housing === 'bar' ? 0 : p.radius;
      expect(distanceTo({ ...p, radius }, c.x, c.y) + c.r, `${label}: on the housing`).toBeLessThan(
        -0.5,
      );
    }
  if (d.camera.housing === 'islands')
    plates.forEach((a, i) =>
      plates
        .slice(i + 1)
        .forEach((b) =>
          expect(Math.hypot(a.x - b.x, a.y - b.y), `${label}: islands touch`).toBeGreaterThan(
            (a.width + b.width) / 2,
          ),
        ),
    );
}

describe('camera layout', () => {
  for (const housing of ids<CameraHousing>('housing'))
    it(`fits every arrangement in housing "${housing}"`, () => {
      for (const arrangement of ids<CameraArrangement>('arrangement'))
        for (const place of ids<CameraPlace>('cameraPlace'))
          for (const [i, body] of BODIES.entries())
            for (let count = 1; count <= 5; count++)
              for (const [scale, flash] of [
                [0.7, 'none'],
                [1, 'dual'],
                [1.4, 'ring'],
              ] as const) {
                const lenses = LENSES.slice(0, count);
                const camera = { housing, arrangement, place, lenses, scale, flash };
                const d = phone({ body, camera, inside: { unlock: 'rear' } });
                checkCamera(d, `${arrangement} ${place} body ${i} x${count} scale ${scale}`);
              }
    });

  it('keeps a normal camera at full size', () => {
    const [main] = cameraLayout(phone()).lenses;
    expect(main!.r).toBeCloseTo(6.7);
  });

  it('opens a damaged design', () => {
    for (const lenses of [[], ['gone'], Array(9).fill('wide50')])
      expect(cameraLayout(phone({ camera: { lenses } })).lenses.length).toBeGreaterThan(0);
  });

  it('mirrors left and right', () => {
    const at = (place: CameraPlace) => cameraLayout(phone({ camera: { place } })).lenses[0]!.x;
    expect(at('left')).toBeLessThan(-10);
    expect(at('right')).toBeGreaterThan(10);
    expect(at('centre')).toBeCloseTo(0);
  });
});

describe('front layout', () => {
  const borders = [
    { bezelTop: 1, bezelBottom: 1.2, bezelSide: 1 },
    { bezelTop: 3, bezelBottom: 5, bezelSide: 2 },
    { bezelTop: 16, bezelBottom: 20, bezelSide: 4 },
    { bezelTop: 14, bezelBottom: 32, bezelSide: 5 },
  ];
  it('keeps cameras, sensors and keys apart and on the glass', () => {
    for (const body of BODIES)
      for (const cutout of ids<Cutout>('cutout'))
        for (const button of ids<FrontButton>('frontButton'))
          for (const border of borders)
            for (const unlock of ['face', 'pin'] as const) {
              const d = phone({
                body,
                display: { cutout, ...border },
                front: { button },
                inside: { unlock },
              });
              const f = frontLayout(d);
              const label = `${cutout} ${button} ${border.bezelTop} ${body.width}`;
              const outline = bodyBox(d);
              const eyes = [...(f.selfie ? [f.selfie] : []), ...f.sensors];
              eyes.forEach((a, i) => {
                expect(distanceTo(outline, a.x, a.y) + a.r, label).toBeLessThan(0);
                eyes.slice(i + 1).forEach((b) => expect(apart(a, b), label).toBeGreaterThan(0));
              });
              if (f.cutout)
                expect(Math.abs(f.cutout.x) + f.cutout.width / 2).toBeLessThan(f.screen.width / 2);
              f.keys.forEach((k, i) => {
                expect(k.width, label).toBeGreaterThan(0.5);
                expect(k.y + k.height / 2, label).toBeLessThanOrEqual(
                  f.screen.y - f.screen.height / 2,
                );
                for (const [x, y] of [
                  [-1, -1],
                  [1, -1],
                  [1, 1],
                  [-1, 1],
                ] as const) {
                  const reach = k.width / 2 - k.radius * 0.3;
                  expect(
                    distanceTo(outline, k.x + x * reach, k.y + y * (k.height / 2 - k.radius * 0.3)),
                    label,
                  ).toBeLessThan(0);
                }
                // Beside each other or, on a keyboard, above.
                f.keys
                  .slice(i + 1)
                  .forEach((o) =>
                    expect(
                      Math.max(
                        Math.abs(o.x - k.x) - (o.width + k.width) / 2,
                        Math.abs(o.y - k.y) - (o.height + k.height) / 2,
                      ),
                      label,
                    ).toBeGreaterThan(0),
                  );
              });
            }
  });

  it('lays out a whole alphabet, and says which key is which', () => {
    const { keys } = frontLayout(
      phone({
        body: { width: 57, height: 110, radius: 10 },
        display: { bezelSide: 6, bezelTop: 18, bezelBottom: 31 },
        front: { button: 'letters' },
      }),
    );
    const caps = keys.map((k) => k.cap ?? '').join('');
    for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') expect(caps).toContain(letter);
    expect(keys.filter((k) => k.kind === 'call' || k.kind === 'end')).toHaveLength(2);
    // A thumb needs four millimetres.
    for (const k of keys.filter((o) => o.kind === 'letter')) expect(k.width).toBeGreaterThan(4);
  });

  it('knows where the glass starts on every frame', () => {
    for (const { id } of choices.profile)
      for (const curve of [0, 0.7])
        for (const thickness of [5, 8, 14]) {
          const d = phone({
            body: { profile: id as PhoneDesign['body']['profile'], thickness },
            display: { curve },
          });
          const outer = Math.min(...bodyShape(d).glass.map((p) => p.inset));
          expect(Math.abs(frameLip(d) - outer), `${id} ${curve} ${thickness}`).toBeLessThan(0.15);
        }
  });

  it('finds the front camera a place in the border of older phones', () => {
    const old = phone({ display: { cutout: 'none', bezelTop: 14, bezelBottom: 18 } });
    expect(frontLayout(old).selfie!.y).toBeGreaterThan(60);
    expect(cutoutPath(old)).toBe('');
  });

  it('draws a path for each cutout', () => {
    for (const cutout of ids<Cutout>('cutout')) {
      const path = cutoutPath(phone({ display: { cutout } }));
      if (cutout === 'none' || cutout === 'under') expect(path).toBe('');
      else expect(path).toMatch(/^M[-\d.]+ .*Z$/);
      expect(path).not.toContain('NaN');
    }
  });
});

describe('edge layout', () => {
  const across = (d: PhoneDesign) => {
    const { parts } = edgeLayout(d);
    for (const side of ['left', 'right', 'top', 'bottom'] as Side[]) {
      const here = parts.filter((p) => p.side === side);
      const run = straightRun(d, side);
      here.forEach((a, i) => {
        expect(Math.abs(a.at) + a.length / 2).toBeLessThanOrEqual(run + 1e-6);
        expect(a.width).toBeLessThan(d.body.thickness);
        here
          .slice(i + 1)
          .forEach((b) =>
            expect(Math.abs(a.at - b.at)).toBeGreaterThan((a.length + b.length) / 2 + 0.7),
          );
      });
    }
  };
  it('never overlaps, whatever is fitted', () => {
    for (const body of BODIES)
      for (const port of ids<Port>('port'))
        for (const grille of ids<Grille>('grille'))
          for (const sideKey of ids<SideKey>('sideKey'))
            for (const headphone of [true, false])
              for (const speakers of ['mono', 'quad'] as const)
                across(
                  phone({
                    body,
                    details: {
                      port,
                      grille,
                      sideKey,
                      headphone,
                      stylus: headphone,
                      simTray: true,
                      antennaLines: true,
                    },
                    inside: { speakers, infrared: true },
                  }),
                );
  });

  it('gives up the grille before the port', () => {
    const { parts } = edgeLayout(phone({ body: BODIES[2] }));
    expect(parts.some((p) => p.kind === 'port')).toBe(true);
  });

  it('has room for everything on an ordinary phone', () => {
    const everything = phone({
      details: { headphone: true, stylus: true, sideKey: 'both' },
      inside: { infrared: true },
    });
    expect(edgeLayout(everything).missing).toEqual([]);
  });
});

describe('diagram paths', () => {
  it('are finite', () => {
    const d = phone({ camera: { housing: 'step' } });
    const path = bodyPath(d) + cameraLayout(d).plates.map(platePath).join('');
    expect(path).not.toMatch(/NaN|undefined/);
  });
});
