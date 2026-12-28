import type { PhoneDesign } from '../../design/types';
import { type Bug, bugsIn, chancesOf } from '../bugs';
import type { Job, Project, Range } from '../types';
import { trialFor, TRIALS } from './sides';
import type { TrialId, Trials } from './types';

/**
 * The player's own tests. While the lab does its round there is time for four, each looks at one
 * side of the phone, and what it finds there is mended before the launch. Whoever tries nothing has
 * a phone exactly as good as the plan said.
 */
export const EACH_ROUND = 4;
/** More than this nobody can mend beside the work of the lab. */
export const MOST_FINDS = 2;

const FRESH: Trials = { round: 0, done: [], finds: 0, found: [], shown: {} };
/** What was tried so far, with the list of this round only. */
export function trialsOf({ trials = FRESH, rounds }: Pick<Project, 'trials' | 'rounds'>): Trials {
  return trials.round === rounds ? trials : { ...trials, round: rounds, done: [], finds: 0 };
}

/** Tests of one's own that are left in this round. None once the phone has left the lab. */
export const trialsLeft = (project: Project) =>
  project.waits === 'lab' ? EACH_ROUND - trialsOf(project).done.length : 0;
export const mayTry = (project: Project, id: TrialId) =>
  trialsLeft(project) > 0 && !trialsOf(project).done.includes(id);

/** What a test of one's own came to. */
export interface Found {
  trial: TrialId;
  bug: Bug | null;
  /** Two were found in this round already, so nobody has the time for a third. */
  full: boolean;
}

const fewer = (n: number) => Math.max(0, n - 1);
/** One less is hidden, whatever the number was, so the truth stays inside the range. */
const lessOne = ({ low, middle, high }: Range): Range => ({
  low: fewer(low),
  middle: fewer(middle),
  high: fewer(high),
});

/** Tries one side of the phone. Null when it was tried in this round, or when no test is left. */
export function tryOut({ project, design }: Job, id: TrialId) {
  if (!mayTry(project, id)) return null;
  const trials = trialsOf(project);
  const { bugs } = project;
  const full = trials.finds >= MOST_FINDS;
  // The worst one shows itself first.
  const [bug = null] = full ? [] : here(bugs.hidden, design, id);
  const next: Project = {
    ...project,
    trials: {
      ...trials,
      done: [...trials.done, id],
      finds: trials.finds + (bug ? 1 : 0),
      found: bug ? [...trials.found, bug.id] : trials.found,
    },
    ...(bug && {
      bugs: {
        ...bugs,
        hidden: bugs.hidden.filter((other) => other !== bug.id),
        mended: bugs.mended + 1,
        guess: lessOne(bugs.guess),
      },
    }),
  };
  return { project: next, found: { trial: id, bug, full } satisfies Found };
}
const here = (hidden: readonly string[], design: PhoneDesign, id: TrialId) =>
  bugsIn(hidden, design).filter((bug) => trialFor(bug.id) === id);

/** What speaks for looking at one side of this phone. */
export interface Suspicion {
  trial: TrialId;
  /** The share of its bugs that is likely to sit there, 0 to 1. All sides add up to 1. */
  share: number;
  /** 1 to 3: less than others, as much, more. */
  worry: 1 | 2 | 3;
}
/** How likely each side is to hide something, by what is in the phone and what the lab has found. */
export function suspicions({ project, design }: Pick<Job, 'project' | 'design'>): Suspicion[] {
  const known = new Set([...project.bugs.open, ...trialsOf(project).found]);
  const chances = chancesOf(design).filter(({ id }) => !known.has(id));
  const all = chances.reduce((sum, { weight }) => sum + weight, 0);
  return TRIALS.map((trial) => {
    const mine = chances.filter(({ id }) => trialFor(id) === trial);
    const share = mine.reduce((sum, { weight }) => sum + weight, 0) / Math.max(all, 1);
    const against = share * TRIALS.length;
    return { trial, share, worry: against > 1.35 ? 3 : against > 0.65 ? 2 : 1 };
  });
}
