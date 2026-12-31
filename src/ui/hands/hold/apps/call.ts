import { buzz } from '../../../../app/buzz';
import { music, playOnPhone, sound } from '../../../../audio';
import { signalOf } from '../../../../design/engineering/network';
import { inline } from '../../../../design/engineering/words';
import { factsOf } from '../../../../design/worked';
import { type Rect, rowsOf, write } from '../dress';
import { speakersOf } from '../feel';
import type { Phone } from '../machine';
import { button, inside, page } from '../page';
import type { App, Report } from '.';

/** Seconds until somebody rings, between two buzzes, and for one sentence. */
const SOON = 1.4;
const BUZZES = 1.9;
const SAYS = 2.9;

/** What Priya says, by how much of the signal gets out of the body. */
const GOOD = [
  'Is that you? You sound as if you were in this room.',
  'You are not in this room, are you?',
  'Good. Lunch, half past twelve.',
  'You can pay. You have a phone company.',
  'And bring the phone. I want to drop it.',
];
const FAIR = [
  'Is that you? You sound a little far away.',
  'Say something. No, something else.',
  'That will do. Lunch, half past twelve.',
  'You can pay. You have a phone company.',
  'Stand still when you ring me, that helps.',
];
const POOR = [
  'Is that you? Are you in a tunnel?',
  'Hold it differently. No, the other way.',
  'The other other way.',
  'Never mind. Lunch, half past twelve.',
  'Bring the old phone. I could hear that one.',
];
/** From these shares of the signal on it is good, and fair. */
const [CLEAR, LEAST] = [0.86, 0.7];

/** Somebody rings. How well she can be heard is up to the metal round the aerial. */
export function openCall(phone: Phone): App {
  const { c, u, dress, design } = phone;
  const facts = factsOf(design);
  const signal = signalOf(facts);
  const lines = signal >= CLEAR ? GOOD : signal >= LEAST ? FAIR : POOR;
  /** Words that get lost, out of a hundred. */
  const lost = Math.round(Math.max(0, CLEAR - signal) * 90);
  // The same words every time, and never the first one.
  const heard = lines.map((line, i) =>
    line
      .split(' ')
      .map((word, j) => (j && (i * 37 + j * 53) % 100 < lost ? '\u2026' : word))
      .join(' '),
  );
  let stage: 'quiet' | 'rings' | 'talks' | 'over' = 'quiet';
  let time = 0;
  let buzzed = 0;
  let stop: (() => void) | null = null;
  let boxes: { yes: Rect; no: Rect } | null = null;

  const silence = () => {
    stop?.();
    stop = null;
  };
  const ring = () => {
    stage = 'rings';
    time = buzzed = 0;
    stop = playOnPhone((music.now() ?? music.tracks[0]!).id, speakersOf(design));
    buzz('ring');
  };
  const hangUp = () => {
    silence();
    sound('close');
    const talked = stage === 'talks' ? time : 0;
    stage = 'over';
    if (!talked) return;
    const thin = facts.back.radio < facts.frame.radio ? facts.back : facts.frame;
    const report: Report = {
      app: 'call',
      title: `${clock(talked)} with Priya`,
      text: lost
        ? `${Math.round(signal * 100)}% of the signal gets out past the ${inline(thin.name)}. She heard about the same.`
        : 'Every word of it got through.',
    };
    phone.done(report);
  };

  return {
    load: 0.05,
    rest: silence,
    close: silence,
    tick(dt) {
      time += dt;
      if (stage === 'quiet' && time > SOON) ring();
      if (stage === 'rings' && time - buzzed > BUZZES) {
        buzzed = time;
        buzz('ring');
      }
      if (stage === 'talks' && time > SAYS * (heard.length + 0.6)) hangUp();
      return stage !== 'over';
    },
    draw() {
      const box = page(phone, 'Phone');
      const middle = box.x + box.w / 2;
      const words = { align: 'center' as const, most: box.w };
      const r = Math.min(17 * u, box.h * 0.14);
      // Lower while there is nothing to read.
      const face = box.y + r + (stage === 'talks' ? 5 * u : box.h * 0.12);
      person(middle, face, r);
      write(c, 'Priya', middle, face + r + 13 * u, 11 * u, {
        ...words,
        weight: dress.bold,
        colour: dress.ink,
        narrow: dress.narrow,
      });
      const is = {
        quiet: 'has your new number',
        rings: 'is ringing',
        talks: clock(time),
        over: 'has gone to lunch',
      }[stage];
      write(c, is, middle, face + r + 21 * u, 5.4 * u, { ...words, colour: dress.soft });
      const y = box.y + box.h - 17 * u;
      const half = (box.w - 5 * u) / 2;
      boxes = {
        yes: { x: box.x + half + 5 * u, y, w: half, h: 16 * u },
        no: { x: box.x, y, w: half, h: 16 * u },
      };
      if (stage === 'rings') {
        button(phone, boxes.no, 'Not now');
        button(phone, boxes.yes, 'Answer', true);
      } else if (stage === 'talks') {
        const said = heard[Math.min(heard.length - 1, Math.floor(time / SAYS))]!;
        speech(said, { x: box.x, y: face + r + 26 * u, w: box.w, h: y - face - r - 32 * u });
        button(phone, { ...boxes.no, w: box.w }, 'Hang up', true);
      } else if (stage === 'over') button(phone, { ...boxes.no, w: box.w }, 'Ring her again', true);
    },
    touch(kind, x, y) {
      if (kind !== 'down' || !boxes || y < boxes.no.y) return;
      if (stage === 'rings' && inside(boxes.yes, x, y)) {
        silence();
        sound('open');
        [stage, time] = ['talks', 0];
      } else if (stage === 'rings' || stage === 'talks') hangUp();
      else if (stage === 'over') {
        sound('tap');
        [stage, time] = ['talks', 0];
      }
    },
  };

  /** Head and shoulders in a round frame, which trembles while it rings. */
  function person(x: number, y: number, r: number) {
    const tremble = stage === 'rings' ? Math.sin(time * 40) * 0.7 * u : 0;
    c.save();
    c.translate(x + tremble, y);
    if (stage === 'rings')
      for (const n of [0, 0.5]) {
        const far = (time * 0.7 + n) % 1;
        c.globalAlpha = 0.5 * (1 - far);
        c.lineWidth = 1.2 * u;
        c.strokeStyle = dress.dye(0);
        disc(0, 0, r * (1 + far * 0.6));
        c.stroke();
      }
    c.globalAlpha = 1;
    disc(0, 0, r);
    c.fillStyle = dress.dye(0.06);
    c.fill();
    c.clip();
    c.fillStyle = '#2b1a20';
    disc(0, -r * 0.14, r * 0.47);
    c.fill();
    c.fillRect(-r * 0.47, -r * 0.14, r * 0.94, r * 0.62);
    c.fillStyle = '#a8683f';
    c.fillRect(-r * 0.13, r * 0.1, r * 0.26, r * 0.4);
    disc(0, -r * 0.06, r * 0.33);
    c.fill();
    c.fillStyle = '#f3ead4';
    c.beginPath();
    c.ellipse(0, r * 1.02, r * 0.74, r * 0.62, 0, 0, 7);
    c.fill();
    c.restore();
  }
  function disc(x: number, y: number, r: number) {
    c.beginPath();
    c.arc(x, y, r, 0, 7);
  }
  /** What she says, word by word, in as many lines as it takes. */
  function speech(text: string, { x, y, w, h }: Rect) {
    const size = 6.6 * u;
    const rows = rowsOf(c, text, w, size, 600);
    const from = y + (h - rows.length * size * 1.35) / 2 + size;
    rows.forEach((row, i) =>
      write(c, row, x + w / 2, from + i * size * 1.35, size, {
        weight: 600,
        colour: dress.ink,
        align: 'center',
      }),
    );
  }
}

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
