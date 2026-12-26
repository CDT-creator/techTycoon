import { CatmullRomCurve3, CylinderGeometry, TubeGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { type Builder, groupOf, mesh } from '../carton';
import { heavy, lerp, settle, span } from '../motion';
import { flap as makeFlap, sleeve as tube } from '../shell';
import { Shadow } from '../gloom';
import { makeTray } from '../tray';

const TURNS = 2;

/**
 * A slim envelope of raw board, tied shut with string. It stays standing: the
 * flap folds up and the phone is drawn out on a card, like a letter.
 */
export const slim: Builder = (size, box, paper) => {
  const { w, h, d, board } = size;
  const { face, side, back, plain, edge, inner, note, ribbon } = paper;
  const ground = -h / 2;
  const pocket = mesh(
    tube({ w, h, d, board, mouth: 1, closed: true }),
    face,
    side,
    inner,
    back,
    edge,
  );

  // The flap crosses the open end, then folds down the front.
  const tall = h * 0.2;
  const over = groupOf(mesh(makeFlap(w - 0.06, tall, board, 1.5), note, edge, plain));
  over.position.y = d + board;
  const bridge = groupOf(
    mesh(makeFlap(w - 0.06, d + board, board, 0.01), inner, edge, plain),
    over,
  );
  bridge.position.set(0, h / 2, -d / 2);

  const buttons = { flap: h / 2 - tall + 0.95, pocket: h / 2 - tall - 0.95 };
  const button = (y: number, z: number) => {
    const parts = [
      new CylinderGeometry(0.46, 0.46, 0.05, 28).translate(0, 0, 0),
      new CylinderGeometry(0.16, 0.16, 0.16, 14).translate(0, 0.02, 0),
    ];
    const g = mergeGeometries(parts);
    parts.forEach((p) => p.dispose());
    return mesh(g.rotateX(Math.PI / 2).translate(0, y, z), ribbon);
  };
  // Measured on the flap itself, which is upside down while shut.
  over.add(button(tall - 0.95, -board - 0.05));
  const string = mesh(tie(buttons.flap, buttons.pocket), ribbon);
  string.position.z = d / 2 + board + 0.09;
  // A soft line under the flap, or its edge is lost on pale board.
  const cast = new Shadow();
  cast.lay(over, w - 0.3, tall, 0.38, 0.35);
  cast.mesh.position.set(0, tall / 2 + 0.12, 0.012);
  const threads = string.geometry.getIndex()!.count;

  const envelope = groupOf(pocket, bridge, button(buttons.pocket, d / 2 + 0.05), string);
  const tray = makeTray(size, box, paper, w - board * 2 - 0.12, h - board - 0.14);
  const front = d / 2 - board - 0.06;
  const deck = size.deck - 0.2;
  const den = groupOf();
  den.position.z = -d / 2 + board;
  envelope.add(den);

  return {
    group: groupOf(envelope, tray.group),
    prints: {
      face: { w, h, frame: { x: 0, y: tall + 1.5, w, h: h - tall - 1.5 } },
      sides: { w, h, d },
      back: { w, h, frame: { x: 0, y: 0, w, h } },
      note: { w: w - 0.06, h: tall, frame: { x: 0, y: 0.2, w, h: tall - 0.2 } },
    },
    seat: tray.seat,
    den,
    lies: false,
    sticker: {
      holder: envelope,
      spots: [
        {
          at: [w * 0.27, h / 2 - tall, d / 2],
          face: [0, 0, 1],
          up: [0, 1, 0],
          step: board * 2 + 0.03,
        },
      ],
    },
    behind: h + tall + d,
    deep: d + 1,
    message: over,
    hidden: [tray.group],
    casters: [pocket, tray.group],
    lit: () => 1,
    pose(open, lift) {
      const loose = span(open, 0, 0.2);
      string.geometry.setDrawRange(0, Math.floor((threads * (1 - loose)) / 3) * 3);
      string.visible = loose < 1;
      const unfold = heavy(span(open, 0.16, 0.5), 2.2);
      over.rotation.x = lerp(Math.PI, 0.05, unfold);
      bridge.rotation.x = lerp(Math.PI / 2, -0.12, heavy(span(open, 0.24, 0.56), 2));
      over.rotation.x -= bridge.rotation.x > 0 ? (Math.PI / 2) * (1 - unfold) : 0;

      cast.mesh.visible = unfold < 0.1;

      const rise = heavy(span(open, 0.34, 0.72), 2.4);
      const down = heavy(span(open, 0.62, 1), 2.2);
      const away = settle(span(open, 0.55, 0.95));
      envelope.position.z = -away * (h / 2 + d / 2 + 0.8);
      tray.group.position.set(
        0,
        lerp(-board / 2 + rise * h * 1.04, ground + deck + 0.02 + lift * 1.6, down),
        lerp(front - away * d, 0, down) + Math.sin(down * Math.PI) * 4,
      );
      tray.group.rotation.x = (-down * Math.PI) / 2 + lift * 0.1;
    },
  };
};

/** String wound in a figure of eight round two buttons, with a loose end. */
function tie(top: number, bottom: number) {
  const points: Vector3[] = [];
  const r = 0.27;
  const steps = 28;
  for (let i = 0; i <= steps * TURNS; i++) {
    const a = (i / steps) * Math.PI * 2;
    const y = (top + bottom) / 2 + (Math.cos(a) * (top - bottom + r * 2)) / 2;
    const x = Math.sin(2 * a) * r * 1.5;
    points.push(new Vector3(x, y, 0.02 + 0.03 * Math.sin(a * 3)));
  }
  // The loose end is unwound first, so it comes last.
  points.push(new Vector3(0.5, bottom - 0.6, 0.02), new Vector3(0.62, bottom - 1.7, 0));
  return new TubeGeometry(new CatmullRomCurve3(points), 150, 0.045, 5);
}
