import { useEffect } from 'react';
import { type Prototype, prototypeOf, type WayOut } from '../../business';
import { sound } from '../../audio';
import type { Focus } from '../../three/phone/model';
import { useGame } from '../../state/store';
import { type unitsFor, useUnits } from '../design/units';
import { useTap } from '../home/useTap';
import { measure } from '../kit';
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
import { AMISS, CHECKS, CURED, GIVES, kept } from './work/prototypeWords';
import { Skip } from './work/Skip';

/** Milliseconds: the button is pressed, it lights up, and then one check after another. */
const BEATS = [1300, 900, 620, 620, 620, 1500];
/** The beat in which the screen lights up, and the one of the last check, which is the tightest budget. */
const ON = 1;
const LAST = BEATS.length - 1;

/** Where each budget is seen. What does not fit keeps the back from closing. */
const SEEN: Record<Prototype['budget'], Focus> = {
  space: 'lid',
  thickness: 'lid',
  heat: 'chip',
  hours: 'battery',
};

/** The first phone that works, with its cables still hanging out, and what it has found. */
export function PrototypeStop({ job }: StopProps) {
  const { design, project } = job;
  const { ways, says, budget, amiss, checks } = prototypeOf(job);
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
      return { text, passed: film.beat < i + 2 ? null : !mine, ...(!tight && { used }) };
    }),
  ];
  const decide = (id: WayOut['id'] | 'ok') =>
    settle(
      useGame.getState().answerPrototype(id),
      way && `${CURED[budget]}. ${launchSentence(job, way.days)}`,
    );
  const almost = tight && film.beat >= LAST;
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
      over={
        almost &&
        model && (
          <Pins
            view={model.viewOf(SEEN[budget])}
            pins={[pinOf(budget, amiss, !!way, units, model)]}
          />
        )
      }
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

type Model = NonNullable<ReturnType<typeof useStagePhone>['model']>;

/** The label at the tight place: how much is amiss, or that the answer that is shown puts it right. */
function pinOf(
  budget: Prototype['budget'],
  amiss: number,
  cured: boolean,
  units: ReturnType<typeof unitsFor>,
  model: Model,
): Pin {
  const text = {
    space: () => measure(amiss, 0.1, 'cm³'),
    thickness: () => units.thick(amiss),
    heat: () => measure(amiss, 0.1, 'W'),
    hours: () => measure(amiss, 0.1, 'hours'),
  }[budget]();
  const part = {
    space: 'lid',
    thickness: 'lid',
    heat: { bench: 'core', page: 'chip' },
    hours: { bench: 'power', page: 'battery' },
  } as const;
  return {
    id: budget,
    side: 'right',
    at: () => model.markedPlace() ?? model.placeOf(part[budget]),
    tone: cured ? 'good' : 'bad',
    label: (
      <span className="pin-figure">
        <b className="figure">{cured ? CURED[budget] : text}</b>
        {!cured && <small>{AMISS[budget]}</small>}
      </span>
    ),
  };
}
