import { useEffect, useMemo } from 'react';
import { prototypeOf, type WayOut } from '../../business';
import { sound } from '../../audio';
import { useGame } from '../../state/store';
import { useUnits } from '../design/units';
import { useTap } from '../home/useTap';
import { objects } from '../lab/objects';
import { Answer, Answers, Decide } from './Answers';
import { cashFigure, launchFigure, launchSentence, phoneFigures } from './figures';
import { StopFrame } from './Frame';
import { useChoice } from './useChoice';
import { useFilm } from './useFilm';
import { settle, type StopProps, tooDear, useWords } from './useJob';
import { useStagePhone } from './useStagePhone';
import { type CheckLine, Checks } from './work/Checks';
import { type Pin, Pins } from './work/Pins';
import { capital, inWords } from './work/labWords';
import { AMISS, amissText, CHECKS, CURED, GIVES, kept } from './work/prototypeWords';
import { Skip } from './work/Skip';
import { pointOf, SEEN } from './work/troublePlaces';

/** Milliseconds: the button is pressed, it lights up, and then one check after another. */
const BEATS = [1300, 900, 620, 620, 620, 1500];
/** The beat in which the screen lights up, and the one of the last check, which finds what is wrong. */
const ON = 1;
const LAST = BEATS.length - 1;

/** The first phone that works, with its cables still hanging out, and what it has found. */
export function PrototypeStop({ job }: StopProps) {
  const { design, project } = job;
  // Every way out is tried on the phone until it holds, so it is asked once and not for every picture.
  const { ways, says, budget, amiss, checks } = useMemo(() => prototypeOf(job), [job]);
  const tight = ways.length > 0;
  const film = useFilm(`prototype:${design.id}:${project.began}`, BEATS);
  const choice = useChoice<WayOut['id']>();
  const units = useUnits();
  const words = useWords();
  const way = ways.find((w) => w.id === choice.shown);
  const tried = way?.design ?? design;

  const { model, turnTo } = useStagePhone(tried, 'front');
  const looking = film.beat < LAST ? 'front' : tight ? SEEN[budget] : 'whole';
  useEffect(() => turnTo(looking), [turnTo, looking]);
  // It is only closed for good when nothing is in the way any more.
  const closed = looking === 'whole' || !!way;
  useEffect(() => {
    if (model) model.ajar = !closed && (looking === 'front' || looking === 'lid');
  }, [model, closed, looking]);
  const lit = film.beat >= ON;
  useEffect(() => {
    if (model) model.screenOn = lit;
  }, [model, lit]);
  useEffect(() => {
    if (film.beat && !film.over) sound(film.beat === ON ? 'reveal' : 'tick');
  }, [film.beat, film.over]);
  useTap(null, film.over ? null : film.next);

  const lines: CheckLine[] = [
    { text: 'It switches on', passed: lit || null },
    ...checks.map(({ id, used }, i): CheckLine => {
      const mine = i === checks.length - 1 && tight;
      const text = CHECKS[id];
      return {
        text,
        passed: film.beat < (mine ? LAST : i + 2) ? null : !mine,
        ...(!tight && { used }),
      };
    }),
  ];
  const decide = (id: WayOut['id'] | 'ok') =>
    settle(
      useGame.getState().answerPrototype(id),
      way && `${CURED[budget]}. ${launchSentence(job, way.days)}`,
    );
  const almost = tight && film.beat >= LAST;
  /** The label at the place: how much is amiss, or that the answer that is shown puts it right. */
  const pin: Pin = {
    id: budget,
    side: 'right',
    at: () => pointOf(budget, model!, tried),
    tone: way ? 'good' : 'bad',
    label: (
      <span className="pin-figure">
        <b className="figure">{way ? CURED[budget] : amissText(budget, amiss, units)}</b>
        {!way && <small>{AMISS[budget]}</small>}
      </span>
    ),
  };
  return (
    <StopFrame
      stop="prototype"
      job={job}
      title={!lit ? 'Does it switch on?' : almost ? 'It works. Almost.' : 'It works'}
      lead={
        film.beat < LAST
          ? `${capital(inWords(job.business.day - project.began))} days of solder and cold coffee. This is the first one with everything in it.`
          : words(says)
      }
      days={way?.days}
      figures={[
        cashFigure(job, way?.money),
        launchFigure(job, way?.days),
        ...phoneFigures(design, tried, units, ['thickness', 'hours', 'weight', 'heat', 'cost']),
      ]}
      over={almost && model && <Pins view={model.viewOf(SEEN[budget])} pins={[pin]} />}
      foot={
        !film.over ? (
          <Skip film={film} />
        ) : tight ? (
          <Decide ready={!!choice.picked} onClick={() => decide(choice.picked!)}>
            Build it this way
          </Decide>
        ) : (
          <Decide onClick={() => decide('ok')}>On to the test lab</Decide>
        )
      }
    >
      {film.over && tight ? (
        <Answers choice={choice} label="Ways out">
          {ways.map((w) => (
            <Answer
              key={w.id}
              id={w.id}
              title={words(w.what)}
              says={words(kept(w.keeps))}
              picture={<img src={objects[GIVES[w.gives]]} alt="" />}
              days={w.days}
              money={w.money}
              refused={tooDear(job, w.money)}
            />
          ))}
        </Answers>
      ) : (
        <Checks lines={lines} label="What was tried" />
      )}
    </StopFrame>
  );
}
