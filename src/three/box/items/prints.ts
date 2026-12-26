import type { Company, Hex, PhoneDesign } from '../../../design/types';
import { random } from '../../grain';
import { type Area, logo } from '../artwork';
import { mix, readable } from '../colour';
import type { Sheet } from '../sheet';

/** Where each paper item is on the shared printed sheet, in centimetres. */
export const PRINTS = {
  guide: { x: 0, y: 0, w: 6, h: 10.5 },
  letter: { x: 6.1, y: 0, w: 6.2, h: 9.4 },
  stickers: { x: 12.4, y: 0, w: 6.2, h: 9.4 },
  postcard: { x: 18.7, y: 0, w: 6.4, h: 9.6 },
  poster: { x: 0, y: 10.6, w: 6.4, h: 9 },
  tote: { x: 6.5, y: 9.7, w: 7, h: 7 },
  postcard2: { x: 18.7, y: 9.7, w: 6.4, h: 9.6 },
  badge: { x: 13.6, y: 9.7, w: 2.6, h: 2.6 },
  card: { x: 16.3, y: 9.7, w: 2.2, h: 3 },
  tab: { x: 13.6, y: 12.8, w: 4.8, h: 1.6 },
} satisfies Record<string, Area>;

export function drawPrints(s: Sheet, d: PhoneDesign, company: Company) {
  const strong = company.colour;
  s.fill('#ffffff');
  for (const [name, draw] of Object.entries(artists)) {
    const area = PRINTS[name as keyof typeof PRINTS];
    s.c.save();
    s.c.beginPath();
    s.c.rect(area.x, area.y, area.w, area.h);
    s.c.clip();
    s.c.translate(area.x, area.y);
    draw(s, area, { d, company, strong, on: readable('#ffffff', strong, 1.9) });
    s.c.restore();
  }
}

interface Job {
  d: PhoneDesign;
  company: Company;
  strong: Hex;
  on: Hex;
}
type Artist = (s: Sheet, a: Area, job: Job) => void;

const INK = '#222226';
const fill = (s: Sheet, a: Area, colour: string) => {
  s.c.fillStyle = colour;
  s.c.fillRect(0, 0, a.w, a.h);
};

const artists: Record<keyof typeof PRINTS, Artist> = {
  guide: (s, a, { d, company, strong, on }) => {
    fill(s, a, strong);
    s.text('Start', 0.6, 1.5, { size: 1.05, weight: 700, spacing: -0.04, colour: on });
    s.text('here', 0.6, 2.55, { size: 1.05, weight: 700, spacing: -0.04, colour: on });
    // A line drawing of the phone with a finger-sized dot on its key.
    const tall = 4.6;
    const wide = tall * (d.body.width / d.body.height);
    const x = a.w - wide - 0.7;
    const y = 3.9;
    s.c.strokeStyle = on;
    s.c.lineWidth = 0.07;
    s.c.beginPath();
    s.c.roundRect(x, y, wide, tall, (tall * d.body.radius) / d.body.height);
    s.c.stroke();
    s.c.fillStyle = on;
    s.c.beginPath();
    s.c.arc(x + wide, y + tall * 0.33, 0.26, 0, 7);
    s.c.fill();
    const name = s.fitted(d.name, a.w - 2.2, { size: 0.42, colour: on });
    s.text(d.name, 0.6, a.h - 0.6, name);
    logo(s, company, on, a.w - 1.2, a.h - 1.15, 0.6);
  },

  letter: (s, a, { d, company, strong }) => {
    fill(s, a, '#fbf9f3');
    logo(s, company, strong, 0.7, 0.7, 0.85);
    const body = { size: 0.3, weight: 500, spacing: 0, colour: INK };
    const text = [
      'Hello,',
      `Thank you for choosing ${d.name}. We drew it, broke it and drew it again until it was one we wanted to keep.`,
      'If anything is not right, write to me. I read every letter.',
    ];
    let y = 2.6;
    for (const part of text) {
      for (const line of s.wrap(part, a.w - 1.4, body)) {
        s.text(line, 0.7, y, body);
        y += 0.46;
      }
      y += 0.28;
    }
    signature(s, 0.8, y + 0.7, company.founder || company.name);
    s.text(company.founder || company.name, 0.7, y + 1.75, { ...body, weight: 600 });
  },

  stickers: (s, a, { company, strong, on }) => {
    fill(s, a, '#f6f5f2');
    const spots: [number, number, number, Hex][] = [
      [1.75, 1.8, 1.25, strong],
      [4.5, 1.7, 1.0, INK],
      [3.9, 4.35, 1.45, mix(strong, '#ffffff', 0.55)],
      [1.35, 4.3, 0.8, mix(strong, INK, 0.45)],
      [1.6, 7.3, 1.1, INK],
      [4.4, 7.5, 1.15, strong],
    ];
    for (const [x, y, r, colour] of spots) {
      s.c.fillStyle = '#ffffff';
      s.c.shadowColor = 'rgba(0,0,0,.25)';
      s.c.shadowBlur = 3;
      s.c.beginPath();
      s.c.arc(x, y, r + 0.1, 0, 7);
      s.c.fill();
      s.c.shadowColor = 'transparent';
      s.c.fillStyle = colour;
      s.c.beginPath();
      s.c.arc(x, y, r, 0, 7);
      s.c.fill();
      const pale = colour === strong ? on : readable('#ffffff', colour, 1.9);
      logo(s, company, pale, x - r * 0.55, y - r * 0.55, r * 1.1);
    }
  },

  postcard: (s, a) => scene(s, a, ['#f7d9a8', '#ee8f5e', '#b6485a', '#5b2a4d'], 5),
  postcard2: (s, a) => scene(s, a, ['#cfe4ea', '#7fb3c8', '#3f7a8f', '#1f4558'], 9),

  poster: (s, a, { d, company }) => {
    fill(s, a, '#17324a');
    s.c.strokeStyle = 'rgba(255,255,255,.12)';
    s.c.lineWidth = 0.02;
    s.c.beginPath();
    for (let i = 0.4; i < a.h; i += 0.4) {
      s.c.moveTo(0, i);
      s.c.lineTo(a.w, i);
      s.c.moveTo(i, 0);
      s.c.lineTo(i, a.h);
    }
    s.c.stroke();
    // The layers of the phone, drawn apart along a slant.
    s.c.strokeStyle = '#ffffff';
    s.c.lineWidth = 0.045;
    for (let i = 0; i < 5; i++) {
      const y = 1.5 + i * 1.12;
      s.c.beginPath();
      s.c.moveTo(1, y + 0.7);
      s.c.lineTo(3.6, y);
      s.c.lineTo(5.4, y + 0.75);
      s.c.lineTo(2.8, y + 1.45);
      s.c.closePath();
      s.c.stroke();
    }
    s.text(d.name, 0.5, a.h - 0.55, s.fitted(d.name, a.w - 2, { size: 0.45, colour: '#ffffff' }));
    logo(s, company, '#ffffff', a.w - 1.1, a.h - 1.1, 0.6);
    // Folded in four.
    s.c.fillStyle = 'rgba(0,0,0,.28)';
    s.c.fillRect(0, a.h / 2, a.w, 0.05);
    s.c.fillStyle = 'rgba(255,255,255,.16)';
    s.c.fillRect(0, a.h / 2 + 0.05, a.w, 0.04);
  },

  tote: (s, a, { company, strong }) => {
    fill(s, a, '#f0e8d6');
    logo(s, company, strong, 1.5, 1.5, 4);
  },

  badge: (s, a, { company, strong, on }) => {
    fill(s, a, strong);
    logo(s, company, on, 0.6, 0.6, a.w - 1.2);
  },

  card: (s, a, { d, strong, on }) => {
    fill(s, a, INK);
    s.c.fillStyle = strong;
    s.c.fillRect(0, a.h * 0.62, a.w, a.h);
    const size = d.year < 2012 ? '8' : '64';
    s.text(size, 0.25, 1.3, { size: 1, weight: 700, colour: '#ffffff' });
    s.text('GB', 0.28, 2.55, { size: 0.55, weight: 700, colour: on });
  },

  tab: (s, a, { strong, on }) => {
    fill(s, a, strong);
    s.text('Peel off', a.w / 2, 1.05, { size: 0.62, align: 'center', colour: on });
  },
};

/** Hills in the evening, or a bay: whatever this phone was pointed at. */
function scene(s: Sheet, a: Area, tones: string[], seed: number) {
  const { c } = s;
  const next = random(seed);
  fill(s, a, '#ffffff');
  const m = 0.4;
  c.save();
  c.beginPath();
  c.rect(m, m, a.w - m * 2, a.h - m * 2 - 0.9);
  c.clip();
  const sky = c.createLinearGradient(0, 0, 0, a.h);
  sky.addColorStop(0, tones[0]!);
  sky.addColorStop(1, tones[1]!);
  c.fillStyle = sky;
  c.fillRect(0, 0, a.w, a.h);
  c.fillStyle = 'rgba(255,255,255,.85)';
  c.beginPath();
  c.arc(a.w * (0.3 + next() * 0.4), 2.9, 0.75, 0, 7);
  c.fill();
  for (let i = 0; i < 4; i++) {
    c.fillStyle = mix(tones[1 + Math.floor(i / 2)] as Hex, tones[3] as Hex, (i + 1) / 4);
    c.beginPath();
    const y = 4 + i * 1.15;
    c.moveTo(0, y + next());
    c.bezierCurveTo(
      a.w * 0.3,
      y - 1.6 + next(),
      a.w * 0.6,
      y + 1.8 * next(),
      a.w,
      y - 0.8 + next(),
    );
    c.lineTo(a.w, a.h);
    c.lineTo(0, a.h);
    c.fill();
  }
  c.restore();
}

/** A quick scrawl that is different for every founder. */
function signature(s: Sheet, x: number, y: number, name: string) {
  const { c } = s;
  c.strokeStyle = '#26418f';
  c.lineWidth = 0.05;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x, y);
  let at = x;
  for (const letter of name.slice(0, 9)) {
    const code = letter.charCodeAt(0);
    const tall = letter === letter.toUpperCase() ? 0.85 : 0.2 + (code % 5) * 0.09;
    c.bezierCurveTo(at + 0.05, y - tall * 1.3, at + 0.32, y - tall, at + 0.18, y - 0.02);
    at += 0.3;
    c.quadraticCurveTo(at - 0.06, y + 0.12, at, y - 0.05);
  }
  c.quadraticCurveTo(at + 0.6, y + 0.1, at + 1, y - 0.25);
  c.stroke();
}
