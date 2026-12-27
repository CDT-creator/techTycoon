import { catalog, choices, pick } from '../../../design/catalog';
import type { BoxDesign, PhoneDesign } from '../../../design/types';
import type { UnboxStage } from '../../../three/box/model';
import { measure } from '../../kit/format';

export interface Caption {
  line: string;
  detail?: string;
}

const SEALS: Record<BoxDesign['seal'], string> = {
  sticker: 'Tap to break the seal',
  band: 'Tap to slide off the band',
  wrap: 'Tap to tear the wrap',
  none: 'Tap to open it',
};
/** What to do with a box that is still shut. */
export const promptFor = ({ box }: PhoneDesign): string => SEALS[box.seal];

/** Names that say how the material feels need no finish in front: no "Matte matte plastic". */
const SAYS_FINISH = /^(matte|glossy|frosted)/i;
/** The back in words, with its finish unless that is plain or was never a choice. */
function backWords({ material, finish }: PhoneDesign['back']): string {
  const { name, finishes } = pick(catalog.backs, material);
  if (SAYS_FINISH.test(name) || finishes.length < 2) return name;
  const word = finish === 'gloss' ? 'Glossy' : pick(choices.finish, finish).name;
  return `${word} ${lower(name)}`;
}

const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/** Words for what is on show at each stage, taken from the design. */
export function captionOf(stage: UnboxStage, d: PhoneDesign): Caption | null {
  const { box, back, frame, display, camera, body } = d;
  switch (stage) {
    case 'opening':
      return {
        line: `${pick(choices.boxStyle, box.style).name}.`,
        detail: pick(catalog.stocks, box.stock).name,
      };
    case 'reveal':
      return box.message.trim()
        ? { line: `“${box.message.trim()}”` }
        : { line: `Laid in ${lower(pick(choices.tray, box.tray).name)}.` };
    case 'turn': {
      const main = camera.lenses[0] && pick(catalog.lenses, camera.lenses[0]);
      return {
        line: `${backWords(back)}.`,
        detail: [
          `${pick(catalog.frames, frame.material).name} frame`,
          main && `${measure(main.megapixels, 0.1).replace(/\.0$/, '')} MP camera`,
        ]
          .filter(Boolean)
          .join(', '),
      };
    }
    case 'wake': {
      const inches =
        Math.hypot(
          body.width - display.bezelSide * 2,
          body.height - display.bezelTop - display.bezelBottom,
        ) / 25.4;
      return {
        line: `${inches.toFixed(1)} inches of light.`,
        detail: `${pick(catalog.panels, display.panel).name}, ${display.refresh} Hz`,
      };
    }
    case 'sealed':
    case 'done':
      return null;
  }
}

/**
 * A name set as a poster: up to three lines of about the same length, so that it
 * can be as large as possible.
 */
export function posterLines(name: string): string[] {
  const words = name.trim().split(/\s+/);
  if (words.length < 2) return words;
  let best = [name.trim()];
  const longest = (lines: string[]) => Math.max(...lines.map((l) => l.length));
  const cut = (from: number, lines: string[]) => {
    if (from === words.length) {
      if (longest(lines) < longest(best)) best = lines;
      return;
    }
    if (lines.length === 3) return;
    for (let to = from + 1; to <= words.length; to++)
      cut(to, [...lines, words.slice(from, to).join(' ')]);
  };
  cut(0, []);
  return best;
}
