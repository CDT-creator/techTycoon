/**
 * The stops on the way from a signed sheet to the shops: prototype, test lab, factory sample, price and
 * launch plan. Each is one question about the phone on the bench. They share a frame, and this is all of it:
 *
 *     export function PriceStop({ job }: StopProps) {
 *       const choice = useChoice<Id>();
 *       const { days, money } = answerOf(choice.shown);
 *       return (
 *         <StopFrame stop="price" job={job} title="Who is it for?" lead="One plain line."
 *           design={what the phone would look like}  days={days}
 *           figures={[cashFigure(job, money), launchFigure(job, days), ...phoneFigures(job.design, tried, units)]}
 *           foot={<Decide ready={!!choice.picked} onClick={() => settle(answer())}>Go with it</Decide>}>
 *           <Answers choice={choice} label="Five groups">
 *             <Answer id="…" title="…" says="…" days={6} money={4000000} />
 *           </Answers>
 *         </StopFrame>
 *       );
 *     }
 *
 * - **The frame** has the road to the launch on the left (a tried answer moves its dates), the name of the phone, a
 *   column of figures, the live phone in the middle and the question on the dark side of the room. `wide` gives
 *   the question more room. `room` chooses another picture. `over` lies over the stage, for tags and marks.
 * - **A figure** with a `story` is explained by a tap, in place of the question.
 * - **Rest and tap.** Resting a finger on an answer shows it (`choice.shown`), a tap keeps it there, and only the
 *   button at the foot decides, because no decision can be undone.
 * - **Leaving.** The store's action clears `project.waits`. `settle(done, 'said')` goes back to the garage when it was done, and says a
 *   sentence there.
 *   The screen keeps the job it began with, so nothing flashes on the way out.
 * - **Inches.** Sentences of the rules are metric. Pass them through `useWords()`.
 * - `useFilm(key, beats)` runs the short film before a question. It is seen once, a tap skips it, and a player who
 *   wants less movement never sees it move.
 *
 * `ProjectScreen` finds the five by name: `Prototype.tsx`, `Lab.tsx`, `Sample.tsx`, `Price.tsx` with `PriceStop` and
 * `Plan.tsx` with `PlanStop`, all taking `StopProps`.
 */
export { Answer, Answers, type AnswerProps, Decide } from './Answers';
export { cashFigure, type Figure, launchFigure, launchSentence, phoneFigures } from './figures';
export { StopFrame, type StopFrameProps } from './Frame';
export { daysText, dollars } from './costs';
export type { Story } from './Story';
export { type Choice, useChoice } from './useChoice';
export { type Film, useFilm } from './useFilm';
export { settle, type StopProps, tooDear, useJob, useWords } from './useJob';
