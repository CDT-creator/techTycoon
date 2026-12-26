import { type Builder, groupOf, mesh } from '../carton';
import { heavy, lerp, settle, span } from '../motion';
import { strip } from '../ribbon';
import { collar, drum } from '../round';
import { makeTray } from '../tray';

const CAP = 3;
const LEAN = 0.62;

/**
 * A round cardboard tube that stands on its end. The cap twists off and the phone
 * is lifted out on a cradle.
 */
export const tube: Builder = (size, box, paper) => {
  const { w, h, board } = size;
  const { face, back, inner, plain, note, ribbon } = paper;
  const r = w / 2;
  const seam = h / 2 - CAP;
  const sheet = { bottom: -h / 2, top: h / 2 };
  const body = groupOf(
    mesh(
      drum({ r, from: -h / 2, to: seam - 0.02, board, sheet }),
      face,
      back,
      inner,
      plain,
      inner,
      plain,
    ),
    mesh(collar(r - board - 0.01, seam - 1.2, seam + 1.7, 0.08), inner),
  );
  const cap = mesh(
    drum({ r, from: h / 2, to: seam + 0.02, board, sheet }),
    face,
    back,
    inner,
    plain,
    note,
    plain,
  );
  const lid = groupOf(cap);
  // The cap turns about its own open end.
  cap.position.y = -seam;

  const clear = r - board - 0.12;
  const wide = 2 * Math.sqrt(clear * clear - 0.75 * 0.75);
  const tall = size.phone.h + 1.2;
  const low = -h / 2 + board + 0.1 + tall / 2;
  const tray = makeTray(size, box, paper, wide, tall);
  const deck = size.deck - 0.2;
  const middle = 0.55;
  if (box.ribbon) {
    const loop = mesh(
      strip(
        [
          [0, 0],
          [0.5, 0.06],
          [1.25, 0],
          [1.5, -0.12],
          [1.25, -0.24],
          [0.5, -0.3],
          [0, -0.24],
        ],
        1.3,
        0,
        false,
      ),
      ribbon,
    );
    loop.rotation.z = Math.PI / 2;
    loop.position.set(0, tall / 2, -0.35);
    tray.group.add(loop);
  }
  const den = groupOf();
  den.position.z = -r * 0.75;
  body.add(den);

  // The cap ends up leaning on the foot of the tube with its inside to the viewer.
  const [cos, sin] = [Math.cos(LEAN), Math.sin(LEAN)];
  const foot = CAP * sin + r * cos + 0.02;
  const reach = r + CAP * cos + r * sin + 0.05;
  const away = tall / 2 + reach + r * sin + 0.5;

  const sheetWide = Math.PI * r;
  const shown = w * 0.86;
  const frame = { x: (sheetWide - shown) / 2, y: 0, w: shown, h };
  const disc = (r - board) * 2;
  const text = disc * 0.8;
  const behind = h - CAP + 1.7;
  return {
    group: groupOf(body, lid, tray.group),
    prints: {
      // Words and pictures stay below the seam, and on the front below the sticker too.
      face: { w: sheetWide, h, frame: { ...frame, y: CAP + 1.1, h: h - CAP - 1.1 } },
      sides: null,
      back: { w: sheetWide, h, frame: { ...frame, y: CAP, h: h - CAP } },
      note: {
        w: disc,
        h: disc,
        frame: { x: (disc - text) / 2, y: (disc - text) / 2, w: text, h: text },
      },
    },
    seat: tray.seat,
    den,
    lies: false,
    sticker: {
      holder: body,
      spots: [{ at: [0, seam, r], face: [0, 0, 1], up: [0, 1, 0], round: r }],
    },
    behind,
    deep: away + r - h / 2,
    message: lid,
    hidden: [tray.group],
    casters: [body, lid, tray.group],
    lit: () => 1,
    pose(open, lift) {
      const twist = heavy(span(open, 0, 0.3), 2.2);
      const off = heavy(span(open, 0.2, 0.6), 2.2);
      const back = -settle(span(open, 0.4, 0.95)) * away;
      body.position.z = back;
      lid.position.set(
        0,
        lerp(seam + twist * 2.4, -h / 2 + foot, off) + Math.sin(off * Math.PI) * 5,
        back + off * reach + Math.sin(off * Math.PI) * 4,
      );
      lid.rotation.set(-off * (Math.PI / 2 + LEAN), twist * 2.1 * (1 - off), 0);

      const rise = heavy(span(open, 0.46, 0.8), 2.4);
      const down = heavy(span(open, 0.7, 1), 2.2);
      tray.group.position.set(
        0,
        lerp(low + rise * h * 0.98, -h / 2 + deck + 0.02 + lift * 1.6, down),
        lerp(middle + back * (1 - down), 0, down) + Math.sin(down * Math.PI) * 5,
      );
      tray.group.rotation.x = (-down * Math.PI) / 2 + lift * 0.1;
    },
  };
};
