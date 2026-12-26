import type { Figures, Reason, ScoreId } from '../../design/engineering';
import { scoreIds } from './phones';

/** One thing a reviewer would pick out, taken from the reasons behind the scores. */
export interface Remark {
  title: string;
  /** The reason in full, when the title is only the verdict. */
  detail?: string;
  /** The score it comes from. */
  score?: ScoreId;
}
export interface Review {
  /** One or two words for the whole phone. */
  word: string;
  /** The best and the worst in a line. */
  line: string;
  best: Remark[];
  worst: Remark[];
}

const KEEP = 3;
/** The score of a phone nobody complains about, as in the engineering. */
const FAIR = 60;

/** Best first. */
const WORDS: [least: number, word: string][] = [
  [82, 'Outstanding'],
  [74, 'Excellent'],
  [66, 'Very good'],
  [57, 'Good'],
  [47, 'Fair'],
  [0, 'Poor'],
];
export const wordFor = (score: number) => WORDS.find(([least]) => score >= least)![1];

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
/** Parts whose first reason decides the score, whichever way it goes. */
const DECIDED: ScoreId[] = ['speed', 'screen', 'camera', 'battery'];

/** Most reasons add points even when they grumble, so the words have to tell. */
const GRUMBLES =
  /\b(but|no|not|cannot|nothing|only|slow|slowly|thin|little|soft|poor|pale|grainy|crack|flexes|bend|bulges|stretch|tiring|drags|scratched|slippery|sharp and)\b|two hands|out of reach/;
const grumbles = ({ text, effect }: Reason) =>
  effect < 0 || (GRUMBLES.test(text) && !/does not flex/.test(text));

/** Why a score is no higher: what took the most away, or else what holds it back. */
export function mainFault(id: ScoreId, reasons: Reason[]): Reason | undefined {
  const last = reasons[reasons.length - 1]!;
  if (last.effect <= -3) return last;
  return DECIDED.includes(id) ? reasons[0] : reasons.find(grumbles);
}
/** What earns a good score most of its points. */
export const mainStrength = (reasons: Reason[]): Reason | undefined =>
  reasons.slice(0, 3).find((r) => !grumbles(r));

export function review(f: Figures): Review {
  const order = [...scoreIds].sort((a, b) => f.scores[b].value - f.scores[a].value);
  const best = order
    .filter((id, i) => i === 0 || f.scores[id].value >= 62)
    .slice(0, KEEP)
    .map((id): Remark => {
      const reason = mainStrength(f.scores[id].reasons);
      const title = verdictOn(id, f);
      if (title) return { title, detail: reason?.text, score: id };
      return { title: withoutStop((reason ?? f.scores[id].reasons[0]!).text), score: id };
    });

  const weak = (id: ScoreId): Remark => ({
    title: verdictOn(id, f) ?? WEAK[id],
    detail: mainFault(id, f.scores[id].reasons)?.text,
    score: id,
  });
  const found: { weight: number; remark: Remark }[] = [
    ...scoreIds
      .filter((id) => f.scores[id].value < FAIR)
      .map((id) => ({ weight: (FAIR - f.scores[id].value) * 2 + 2, remark: weak(id) })),
    ...f.problems
      .filter((p) => p.level === 'warn')
      .map((p) => ({ weight: 12, remark: { title: p.title, detail: p.detail } })),
    ...scoreIds.flatMap((id) =>
      f.scores[id].reasons
        .filter((r) => r.effect <= -2)
        .map((r) => ({
          weight: -r.effect * 1.5,
          remark: { title: withoutStop(r.text), score: id },
        })),
    ),
  ].sort((a, b) => b.weight - a.weight);

  const worst: Remark[] = [];
  const said = (text: string) =>
    worst.some(
      (w) => w.title === withoutStop(text) || w.detail === text || w.detail === `${text}.`,
    );
  for (const { remark } of found) {
    if (worst.length < KEEP && !said(remark.title) && !(remark.detail && said(remark.detail)))
      worst.push(remark);
  }
  if (!worst.length) worst.push(weakest(order[order.length - 1]!, f));
  const stop = f.problems.find((p) => p.level === 'stop');
  return {
    word: stop ? 'Not ready' : wordFor(f.overall.value),
    line: stop
      ? `${stop.title}, so it cannot be built yet.`
      : `${best[0]!.title}. ${worst[0]!.title}.`,
    best,
    worst,
  };
}

/** For a phone with no real faults: the part that did least well. */
function weakest(id: ScoreId, f: Figures): Remark {
  const fault = mainFault(id, f.scores[id].reasons);
  return {
    title: `Its weakest score is ${f.scores[id].value}, for ${id}`,
    detail: fault?.text,
    score: id,
  };
}

const withoutStop = (text: string) => text.replace(/\.$/, '');
