import { catalog, pick } from '../../design/catalog';
import { claimLine } from '../../design/claims';
import { gigabytes } from '../../design/engineering';
import type { Company, PhoneDesign } from '../../design/types';
import { random } from '../grain';
import { type Area, logo } from './artwork';
import { hash } from './noise';
import type { Sheet } from './sheet';

/** The words printed on the outside of the box, worked out from the design. */
export interface LabelText {
  name: string;
  company: Company;
  sideText: string;
  lines: string[];
  /** What the box promises, on its face. Most promise nothing. */
  claims: string[];
  inTheBox: string;
  code: string;
}

export function labelText(d: PhoneDesign, company: Company): LabelText {
  const { body, inside, display } = d;
  const across = Math.hypot(
    body.width - display.bezelSide * 2,
    body.height - display.bezelTop - display.bezelBottom,
  );
  const items = d.box.contents.map((id) => pick(catalog.boxItems, id).name.toLowerCase());
  const digits = random(hash(d.id + d.name));
  return {
    name: d.name || 'Untitled phone',
    company,
    sideText: d.box.sideText.trim(),
    lines: [
      `${gigabytes(inside.storage)} storage, ${gigabytes(inside.ram)} memory`,
      `${(across / 25.4).toFixed(1)}-inch screen, ${display.refresh} Hz`,
      `${inside.battery.toLocaleString('en-GB')} mAh battery`,
      `${body.height} x ${body.width} x ${body.thickness} mm`,
    ],
    claims: (d.box.claims ?? []).map((claim) => claimLine(claim, d)),
    inTheBox: ['phone', ...items].join(', '),
    code: Array.from({ length: 12 }, () => Math.floor(digits() * 10)).join(''),
  };
}

/** The big name along one side. */
export function drawSpine(s: Sheet, t: LabelText, a: Area, ink: string) {
  const size = Math.min(a.h * 0.42, 1.5);
  const margin = Math.max(0.5, a.h * 0.22);
  const middle = a.y + a.h / 2;
  const mark = size * 0.95;
  logo(s, t.company, ink, a.x + a.w - margin - mark, middle - mark / 2, mark);
  const style = s.fitted(t.name, a.w - margin * 3 - mark, { size, weight: 700, spacing: -0.035 });
  s.text(t.name, a.x + margin, middle + style.size * 0.35, { ...style, colour: ink });
}

/** Name, company, small print and barcode, side by side where there is the length for it. */
export function drawInfo(s: Sheet, t: LabelText, a: Area, ink: string) {
  const margin = Math.max(0.35, Math.min(0.7, a.h * 0.14));
  const left = a.x + margin;
  const right = a.x + a.w - margin;
  const top = a.y + margin;
  const base = a.y + a.h - margin;
  const barcode = Math.min(4.2, a.w * 0.28);
  drawBarcode(s, t.code, right - barcode, top, barcode, base - top);

  const text = right - barcode - margin * 1.4 - left;
  const beside = text > 6.5;
  const width = beside ? text * 0.5 - 0.3 : text;
  const name = s.fitted(t.name, width, {
    size: Math.min(0.78, (base - top) * 0.45),
    weight: 700,
    spacing: -0.03,
  });
  s.text(t.name, left, top + name.size * 0.74, { ...name, colour: ink });
  const second = beside ? text - width - 0.6 : text;
  const wanted = Math.min(0.4, beside ? (base - top) / 4.8 : (base - top - name.size) / 6.4);
  // Small enough for the longest line to stop short of the barcode.
  const small = Math.min(
    ...t.lines.map(
      (line) => s.fitted(line, second, { size: wanted, weight: 500, spacing: 0 }).size,
    ),
  );
  const step = small * 1.32;
  /** As many lines as there is room for, going down from `y`. */
  const print = (lines: string[], x: number, y: number, weight: number) => {
    const count = Math.max(1, Math.floor((base - y - small) / step + 1.1));
    lines.slice(0, count).forEach((line, i) =>
      s.text(line, x, y + small * 0.74 + i * step, {
        size: small,
        weight,
        spacing: 0,
        colour: ink,
      }),
    );
  };
  const under = top + name.size * 1.12;
  const says = t.sideText || `By ${t.company.name}`;
  const words = s.wrap(says, width, { size: small, weight: 600, spacing: 0 });
  print(words, left, under, 600);
  if (beside) print(t.lines, left + width + 0.6, top, 500);
  else print(t.lines, left, under + (words.length + 0.4) * step, 500);
}

/** The underside: what is in the box, and who made it. */
export function drawUnderside(s: Sheet, t: LabelText, a: Area, ink: string) {
  const margin = Math.min(0.9, a.w * 0.1);
  const left = a.x + margin;
  const width = a.w - margin * 2;
  let y = a.y + margin;
  logo(s, t.company, ink, left, y, 1.1);
  y += 2.5;
  const name = s.fitted(t.name, width, { size: 1, weight: 700, spacing: -0.035 });
  s.text(t.name, left, y, { ...name, colour: ink });
  y += 0.95;
  const block = (title: string, text: string[]) => {
    s.text(title, left, y, { size: 0.36, weight: 700, spacing: 0, colour: ink });
    for (const line of text) {
      y += 0.5;
      s.text(line, left, y, { size: 0.36, weight: 500, spacing: 0, colour: ink });
    }
    y += 0.85;
  };
  const body = { size: 0.36, weight: 500, spacing: 0 };
  if (t.sideText) {
    for (const line of s.wrap(t.sideText, width, { ...body, weight: 600 })) {
      s.text(line, left, y, { ...body, weight: 600, colour: ink });
      y += 0.5;
    }
    y += 0.35;
  }
  block('In the box', s.wrap(capital(t.inTheBox), width, body));
  block('The phone', t.lines);
  const code = Math.min(5, width);
  const bottom = a.y + a.h - margin;
  if (bottom - 1.7 > y - 0.4) drawBarcode(s, t.code, left, bottom - 1.7, code, 1.7);
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Bars that look right but belong to no real numbering system. */
function drawBarcode(s: Sheet, code: string, x: number, y: number, w: number, h: number) {
  const { c } = s;
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.roundRect(x, y, w, h, 0.08);
  c.fill();
  c.fillStyle = '#111111';
  const next = random(hash(code));
  const bars: number[] = [];
  while (bars.length < 61) bars.push(1 + Math.floor(next() ** 1.6 * 3.4));
  const digits = Math.min(0.34, h * 0.2);
  const unit = (w - 0.36) / bars.reduce((a, b) => a + b, 0);
  let at = x + 0.18;
  bars.forEach((n, i) => {
    if (i % 2 === 0) c.fillRect(at, y + 0.16, n * unit, h - 0.26 - digits * 1.1);
    at += n * unit;
  });
  const style = s.fitted(code, w - 0.4, { size: digits, weight: 500, spacing: 0.12 });
  s.text(code, x + w / 2, y + h - 0.12, { ...style, align: 'center', colour: '#111111' });
}
