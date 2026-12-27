import type { Figures, Reason, ScoreId } from '../../design/engineering';
import { scoreIds } from './phones';

/**
 * What engineering can already say for and against a phone, taken from the reasons
 * behind its seven scores. It is not a review: that needs tests and a price.
 */
export interface Point {
  title: string;
  /** The reason in full, when the title is only the verdict. */
  detail?: string;
  /** The score it comes from. */
  score?: ScoreId;
}
export interface Points {
  /** The strongest and the weakest in a line. */
  line: string;
  strong: Point[];
  weak: Point[];
}

const KEEP = 3;
/** The score of a phone nobody complains about, as in the engineering. */
const FAIR = 60;

/**
 * What the overall score says about one part of the phone, such as "The battery
 * lasts and lasts". Parts that hardly moved the score are not mentioned there.
 */
function verdictOn(id: ScoreId, { overall }: Figures): string | undefined {
  const ending = `: ${id}.`;
  const reason = overall.reasons.find(({ text }) =>
    text.replace(/: \d+ for /, ': ').endsWith(ending),
  );
  return reason?.text.split(':')[0];
}

/** What is wrong with a weak part, when the overall score did not mention it. */
const WEAK: Record<ScoreId, string> = {
  speed: 'It is a little slow',
  screen: 'The screen is ordinary',
  camera: 'The camera is ordinary',
  battery: 'The battery just gets through the day',
  build: 'It is made to an ordinary standard',
  comfort: 'It is a little awkward to hold',
  extras: 'It is short on extras',
};
/** Most reasons add points even when they grumble, so the words have to tell. */
const GRUMBLES =
  /\b(but|no|not|cannot|nothing|only|slow|slowly|thin|little|soft|poor|pale|grainy|blurs|crack|flexes|bend|bulges|stretch|tiring|drags|scratched|slippery|stains|peels|cheap|cheaper|copes|sharp and(?! flattering))\b|two hands|out of reach|needs bright|let down|step behind|short for|small (?:battery )?for|none to spare|lost in full|just be made out|worse than|dimmer than|are smoother|jerky|costs battery|(?:extra|more) power/;
export const grumbles = ({ text, effect }: Reason) =>
  effect < 0 || (GRUMBLES.test(text) && !/does not flex|no hole/.test(text));
const PRAISES = /very large|as (?:quick|good) as|apps fast/;

/**
 * Why a score is no higher: what took the most away, or else what holds it back. The chip
 * and the battery come with a figure, which says enough without a grumble.
 */
export function mainFault(id: ScoreId, reasons: Reason[]): Reason | undefined {
  const [first, last] = [reasons[0]!, reasons[reasons.length - 1]!];
  if (last.effect <= -3) return last;
  const counted = (id === 'speed' || id === 'battery') && !PRAISES.test(first.text);
  return counted ? first : reasons.find(grumbles);
}
/** What earns a good score most of its points. */
export const mainStrength = (reasons: Reason[]): Reason | undefined =>
  reasons.slice(0, 3).find((r) => !grumbles(r));

export function pointsOf(f: Figures): Points {
  const order = [...scoreIds].sort((a, b) => f.scores[b].value - f.scores[a].value);
  const strong = order
    .filter((id, i) => i === 0 || f.scores[id].value >= 62)
    .slice(0, KEEP)
    .map((id): Point => {
      const reason = mainStrength(f.scores[id].reasons);
      const title = verdictOn(id, f);
      if (title) return { title, detail: reason?.text, score: id };
      return { title: withoutStop((reason ?? f.scores[id].reasons[0]!).text), score: id };
    });

  const fault = (id: ScoreId): Point => ({
    title: verdictOn(id, f) ?? WEAK[id],
    detail: mainFault(id, f.scores[id].reasons)?.text,
    score: id,
  });
  const found: { weight: number; point: Point }[] = [
    ...scoreIds
      .filter((id) => f.scores[id].value < FAIR)
      .map((id) => ({ weight: (FAIR - f.scores[id].value) * 2 + 2, point: fault(id) })),
    ...f.problems
      .filter((p) => p.level === 'warn')
      .map((p) => ({ weight: 12, point: { title: p.title, detail: p.detail } })),
    ...scoreIds.flatMap((id) =>
      f.scores[id].reasons
        .filter((r) => r.effect <= -2)
        .map((r) => ({
          weight: -r.effect * 1.5,
          point: { title: withoutStop(r.text), score: id },
        })),
    ),
  ].sort((a, b) => b.weight - a.weight);

  const weak: Point[] = [];
  const said = (text: string) =>
    weak.some((w) => w.title === withoutStop(text) || w.detail === text || w.detail === `${text}.`);
  for (const { point } of found) {
    if (weak.length < KEEP && !said(point.title) && !(point.detail && said(point.detail)))
      weak.push(point);
  }
  if (!weak.length) weak.push(weakest(order[order.length - 1]!, f));
  const stop = f.problems.find((p) => p.level === 'stop');
  return {
    line: stop
      ? `${stop.title}, so it cannot be built yet.`
      : `${strong[0]!.title}. ${weak[0]!.title}.`,
    strong,
    weak,
  };
}

/** For a phone with no real faults: the part that did least well. */
function weakest(id: ScoreId, f: Figures): Point {
  const fault = mainFault(id, f.scores[id].reasons);
  return {
    title: `Its weakest score is ${f.scores[id].value}, for ${id}`,
    detail: fault?.text,
    score: id,
  };
}

const withoutStop = (text: string) => text.replace(/\.$/, '');
