import { CanvasTexture, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import type { PhoneDesign } from '../../design/types';
import { type Atlas, type Batch, dice, FACE, fit, type Ink, skin, TILES, topOf } from './board';
import type { Plan } from './inside';

/** The battery: its label, its cells, and how it grows while its dial is being dragged. */

type Battery = Plan['battery'];
const paperOf = ({ removable }: Battery) => (removable ? '#e7e4dc' : '#1b1c1f');
const inkOf = ({ removable }: Battery) => (removable ? '#1c1d20' : '#d9dbdd');
/** Baseline and height of the charge on the label, for a battery 60 mm wide. */
const NUMBER = { y: 19, high: 7.4 };
/** Clear space at the left of the label, for the same battery. */
const MARGIN = 4;

/** How far a battery stands above the deck. */
const FOOT = 0.2;

/** What one of the cells holds, as printed on it. */
const chargeOf = ({ inside }: PhoneDesign, cells: number) =>
  `${Math.round(inside.battery / cells)
    .toLocaleString('en-GB')
    .replace(',', ' ')} mAh`;

export function paintBattery(a: Atlas, { design, battery }: Plan) {
  const { w, h } = battery.cells[0]!;
  const patch = fit(TILES.battery, w, h);
  const pair = battery.cells.length > 1;
  const mAh = design.inside.battery / battery.cells.length;
  const volts = design.year < 2013 ? 3.7 : design.year < 2020 ? 3.85 : 3.89;
  const paper = battery.removable;
  const ground: Ink = { colour: paperOf(battery), rough: paper ? 0.6 : 0.46 };
  const bold: Ink = { colour: inkOf(battery), rough: 0.6 };
  const soft: Ink = { colour: paper ? '#55565a' : '#85888d', rough: 0.6 };
  const size = w / 60;
  const left = 4 * size;
  a.on(patch, patch.w / w, 0, 0, () => {
    a.fill(ground);
    if (paper) a.box(0, 0, w, 9 * size, { colour: design.frame.colour, rough: 0.5 });
    a.frame(1.6, 1.6, w - 3.2, h - 3.2, 0.18, soft, 1.4);
    const words = (t: string, y: number, high: number, ink = soft, weight = 500) =>
      a.text(t, left, y * size, high * size, ink, { weight, max: w - left * 2 });
    const kind = pair
      ? 'One of two cells'
      : design.year < 2010
        ? 'Li-ion battery'
        : 'Rechargeable Li-ion polymer battery';
    words(kind, 6.6, 2.3, paper ? { ...bold, colour: '#ffffff' } : bold, 600);
    words(chargeOf(design, battery.cells.length), NUMBER.y, NUMBER.high, bold, 700);
    words(
      `${volts} V   ${((mAh * volts) / 1000).toFixed(1)} Wh   charge ${(volts + 0.55).toFixed(2)} V`,
      24.4,
      2.2,
    );
    if (h > 36 * size) {
      words('Do not open, bend, crush or heat.', 30, 1.75);
      words('Take old batteries to a recycling point.', 32.8, 1.75);
    }
    if (h > 50 * size) batteryMarks(a, left, h - 12 * size, size, w, bold, soft);
  });
}

/** Printed symbols, a square code and a serial number along the foot of the label. */
function batteryMarks(a: Atlas, x: number, y: number, s: number, w: number, bold: Ink, soft: Ink) {
  a.ink(bold, (c) => {
    c.lineWidth = 0.42 * s;
    c.strokeRect(x + 1.2 * s, y + 2 * s, 4 * s, 5 * s);
    c.strokeRect(x + 0.6 * s, y + 1 * s, 5.2 * s, 0.5 * s);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + 6.4 * s, y + 8 * s);
    c.moveTo(x + 6.4 * s, y);
    c.lineTo(x, y + 8 * s);
    c.stroke();
    c.beginPath();
    c.arc(x + 13 * s, y + 4.2 * s, 3.4 * s, 0, Math.PI * 2);
    c.stroke();
    c.fillRect(x + 11 * s, y + 3.95 * s, 4 * s, 0.6 * s);
    c.fillRect(x + 12.7 * s, y + 2.3 * s, 0.6 * s, 4 * s);
  });
  const roll = dice(12);
  const cell = 0.62 * s;
  const left = w - x - cell * 12;
  for (let i = 0; i < 144; i++) {
    const [cx, cy] = [i % 12, Math.floor(i / 12)];
    if (cx === 0 || cy === 11 || roll() > 0.52)
      a.box(left + cx * cell, y + cy * cell, cell, cell, bold);
  }
  a.text('BT-4471 0914', x + 19 * s, y + 7.4 * s, 1.7 * s, soft);
}

export function buildBattery(out: Batch, p: Plan) {
  const { battery, deck } = p;
  const z0 = deck + FOOT;
  const z1 = z0 + battery.thick;
  const { all, removable } = battery;
  const patch = fit(TILES.battery, battery.cells[0]!.w, all.h);
  const side = skin('satin', removable ? '#2b2c30' : '#222327');
  const tab = removable ? 0 : 3.4;
  for (const c of battery.cells) {
    const cell = { ...c, y: c.y - tab / 2, h: c.h - tab };
    out.block(
      cell,
      z0,
      z1,
      { patch },
      {
        side,
        floor: side,
        bounds: c,
        radius: removable ? 1.4 : 2.4,
        bevel: removable ? 0.25 : 0.7,
        steps: 4,
        foot: 0.6,
      },
    );
    if (removable) {
      for (let i = 0; i < 4; i++)
        out.block(
          { x: c.x - 9 + i * 3, y: topOf(c) - 0.1, w: 1.8, h: 0.5 },
          z0 + 1,
          z1 - 0.9,
          skin('shiny', '#e2b45c'),
        );
      continue;
    }
    // The sealed edge of the pouch, with its protection circuit under tape.
    const strip = { x: c.x, y: topOf(c) - 1.8, w: c.w - 3, h: 3 };
    out.block(strip, z0 + 0.2, z0 + (z1 - z0) * 0.62, skin('satin', '#d3a03a'), {
      bevel: 0.2,
      floor: side,
    });
  }
  const plug = p.main.given[0];
  if (plug && !removable) {
    const z = p.board.z + 0.75 * p.board.tall;
    const tape = z0 + (z1 - z0) * 0.62 + 0.05;
    out.ribbon(
      skin('flex', '#3a3b40'),
      5,
      [plug.x, topOf(all) - 2.6, tape],
      [plug.x, topOf(all) - 0.2, tape],
      [plug.x, (topOf(all) + plug.y) / 2, z + 0.1],
      [plug.x, plug.y, z + 0.05],
    );
    out.block(plug, z, z + 0.35, skin('satin', '#2b2c30'), { radius: 0.3, bevel: 0.08 });
  }
}

/** What decides the size of a battery, and how deep it stands. */
type Bed = Pick<Plan, 'battery' | 'deck'>;

/**
 * Shows a battery of another size by stretching the one that is there and writing the new
 * charge over the old one. Quick enough for every step of a dial; the next build draws it
 * properly. Returns how far along Z it has to move so that it still stands on its bed.
 */
export function swell(layer: Mesh, design: PhoneDesign, was: Bed, now: Bed): number {
  const [a, b] = [was.battery, now.battery];
  const [across, up, out] = [b.all.w / a.all.w, b.all.h / a.all.h, b.thick / a.thick];
  layer.scale.set(across, up, out);
  // The finished layers are half a turn round from the plan, so X runs the other way.
  layer.position.set(a.all.x * across - b.all.x, b.all.y - a.all.y * up, 0);
  const sticker = stickerOn(layer) ?? newSticker(layer, a, was.deck);
  write(sticker, chargeOf(design, a.cells.length), a);
  return (was.deck + FOOT) * (out - 1);
}

/** Pixels, for a strip of the label that is 13 times as wide as it is high at most. */
const STRIP = { w: 512, h: 96 };

function newSticker(layer: Mesh, battery: Battery, deck: number): Mesh {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [STRIP.w, STRIP.h];
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  const material = new MeshStandardMaterial({ map, roughness: 0.6 });
  const top = -(deck + FOOT + battery.thick + 0.12);
  for (const cell of battery.cells) {
    const size = cell.w / 60;
    const [w, h] = [(60 - MARGIN * 2) * size, ((60 - MARGIN * 2) * size * STRIP.h) / STRIP.w];
    const sticker = new Mesh(new PlaneGeometry(w, h), material);
    // Behind the letters it covers, a little above their baseline.
    sticker.position.set(-cell.x, topOf(cell) - (NUMBER.y - NUMBER.high * 0.35) * size, top);
    sticker.rotation.y = Math.PI;
    layer.add(sticker);
  }
  return stickerOn(layer)!;
}

/** The new charge that lies over the old one. A mark on the battery is a group, and no sticker. */
const stickerOn = (layer: Mesh) => layer.children.find((c) => c instanceof Mesh);

function write(sticker: Mesh, words: string, battery: Battery) {
  const { map } = sticker.material as MeshStandardMaterial;
  const c = (map!.image as HTMLCanvasElement).getContext('2d')!;
  c.fillStyle = paperOf(battery);
  c.fillRect(0, 0, STRIP.w, STRIP.h);
  c.fillStyle = inkOf(battery);
  const pixels = STRIP.w / (60 - MARGIN * 2);
  // As large as `Atlas.text` writes it.
  c.font = `700 ${NUMBER.high * 1.4 * pixels}px ${FACE}`;
  c.textBaseline = 'alphabetic';
  c.fillText(words, 0, STRIP.h / 2 + NUMBER.high * 0.35 * pixels, STRIP.w);
  map!.needsUpdate = true;
}
