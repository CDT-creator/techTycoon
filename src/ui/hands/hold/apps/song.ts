import { music, playOnPhone, sound } from '../../../../audio';
import { along } from '../../../../design/engineering/maths';
import { type Rect, write } from '../dress';
import { speakersOf } from '../feel';
import type { Phone } from '../machine';
import { button, inside, page } from '../page';
import type { App, Report } from '.';

/** What a speaker does to a song, in a sentence. */
const SAYS = {
  mono: 'One small speaker, at the lower end. The bass stayed at home.',
  loud: 'One loud speaker, at the lower end. The neighbours know this song now.',
  stereo: 'One at each end, so the drums stand above the singer.',
  quad: 'Four of them. You can hear which chair creaks.',
};
/** Seconds after which one has heard what there is to hear. */
const HEARD = 12;
/** Bars of the picture of the sound, from the lowest note to the highest. */
const BARS = 26;

/** One of the songs of the game, through the speakers of this phone. Without sound it can still be seen. */
export function openSong(phone: Phone): App {
  const { c, u, dress, design } = phone;
  const speakers = speakersOf(design);
  let track = music.now() ?? music.tracks[0]!;
  let stop: (() => void) | null = null;
  let playing = false;
  let heard = 0;
  let time = 0;
  let told = false;
  let boxes: { play: Rect; next: Rect } | null = null;

  const quiet = () => {
    stop?.();
    stop = null;
    playing = false;
  };
  const play = () => {
    stop?.();
    stop = playOnPhone(track.id, speakers);
    playing = true;
  };
  /** How much of a note is left by these speakers, from its place among the bars. */
  const kept = (i: number) => {
    const hertz = 60 * (16_000 / 60) ** (i / (BARS - 1));
    const low = 1 / (1 + (speakers.from / hertz) ** 4);
    return low / (1 + (hertz / speakers.to) ** 4);
  };

  return {
    get load() {
      return playing ? 0.06 : 0;
    },
    rest: quiet,
    close: quiet,
    tick(dt) {
      if (!playing) return false;
      time += dt;
      heard += dt;
      if (heard >= HEARD && !told) {
        told = true;
        const report: Report = {
          app: 'song',
          title: `“${track.name}”, all of it that got through`,
          text: SAYS[speakers.kind],
        };
        phone.done(report);
      }
      return true;
    },
    draw() {
      const box = page(phone, 'Song');
      // The cover takes what the words and the buttons leave.
      const cover = Math.min(box.w, box.h - 62 * u);
      art({ x: box.x + (box.w - cover) / 2, y: box.y, w: cover, h: cover });
      const under = box.y + cover + 10 * u;
      const words = { align: 'center' as const, most: box.w };
      write(c, track.name, box.x + box.w / 2, under, 9 * u, {
        ...words,
        weight: dress.bold,
        colour: dress.ink,
        narrow: dress.narrow,
      });
      write(c, 'The Night Shift', box.x + box.w / 2, under + 8 * u, 5.4 * u, {
        ...words,
        colour: dress.soft,
      });
      const y = box.y + box.h - 16 * u;
      const free = y - under - 12 * u;
      const tall = Math.min(34 * u, free - 3 * u);
      sounds({ x: box.x, y: under + 11 * u + (free - tall) / 2, w: box.w, h: tall });
      boxes = {
        play: { x: box.x, y, w: box.w * 0.6, h: 15 * u },
        next: { x: box.x + box.w * 0.6 + 4 * u, y, w: box.w * 0.4 - 4 * u, h: 15 * u },
      };
      button(phone, boxes.play, playing ? 'Stop' : 'Play it', true);
      button(phone, boxes.next, 'Another');
    },
    touch(kind, x, y) {
      if (kind !== 'down' || !boxes) return;
      if (inside(boxes.play, x, y)) {
        sound('tap');
        if (playing) quiet();
        else play();
      } else if (inside(boxes.next, x, y)) {
        sound('tick');
        const at = music.tracks.findIndex((t) => t.id === track.id);
        track = music.tracks[(at + 1) % music.tracks.length]!;
        if (playing) play();
      }
    },
  };

  /** A reel of ribbon that turns while it plays. */
  function art({ x, y, w }: Rect) {
    const [mx, my, r] = [x + w / 2, y + w / 2, w / 2];
    c.fillStyle = dress.tone(0.24, 0.8);
    c.fillRect(x, y, w, w);
    c.save();
    c.translate(mx, my);
    c.rotate(time * 1.6);
    const disc = (radius: number, colour: string) => {
      c.fillStyle = colour;
      c.beginPath();
      c.arc(0, 0, radius, 0, 7);
      c.fill();
    };
    disc(r * 0.88, '#f1e8d4');
    disc(r * 0.8, dress.dye(-0.05));
    c.lineWidth = Math.max(1, r * 0.03);
    for (let i = 0; i < 6; i++) {
      c.strokeStyle = dress.dye(i % 2 ? 0.1 : -0.14);
      c.beginPath();
      c.arc(0, 0, r * (0.74 - i * 0.075), 0, 7);
      c.stroke();
    }
    disc(r * 0.3, '#f1e8d4');
    c.fillStyle = '#463626';
    for (let i = 0; i < 3; i++) {
      c.rotate((Math.PI * 2) / 3);
      c.fillRect(-r * 0.05, r * 0.06, r * 0.1, r * 0.17);
    }
    c.restore();
  }

  /** What was recorded, pale, and what of it comes out here. One side of it is missing with one speaker. */
  function sounds({ x, y, w, h }: Rect) {
    const sides = speakers.kind === 'mono' || speakers.kind === 'loud' ? 1 : 2;
    const each = w / BARS;
    const middle = y + h / 2;
    const beat = (music.now() ? time : time * 0.9) * 2.1;
    for (let i = 0; i < BARS; i++) {
      const bass = along(i, [0, 1], [BARS, 0.35]);
      const wave = playing
        ? Math.abs(Math.sin(beat * (1 + i * 0.07) + i * 1.7)) *
          (0.55 + 0.45 * Math.abs(Math.sin(beat * 0.5 + i)))
        : 0.16;
      const full = (h / 2) * bass * wave;
      c.fillStyle = dress.line;
      c.fillRect(x + i * each, middle - full, each * 0.62, full * 2);
      const got = full * kept(i);
      c.fillStyle = dress.dye(0);
      c.fillRect(
        x + i * each,
        sides === 1 ? middle : middle - got,
        each * 0.62,
        sides === 1 ? got : got * 2,
      );
    }
  }
}
