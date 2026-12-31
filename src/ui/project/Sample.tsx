import { useEffect, useMemo } from 'react';
import { sound } from '../../audio';
import { type SampleAnswer, sampleOf } from '../../business';
import { useGame } from '../../state/store';
import { hasPicture } from '../../three/phone/flaws';
import type { Focus } from '../../three/phone/model';
import { useUnits } from '../design/units';
import { useTap } from '../home/useTap';
import { objects } from '../lab/objects';
import { Answer, Answers, Decide } from './Answers';
import { launchSentence } from './figures';
import { StopFrame } from './Frame';
import { useChoice } from './useChoice';
import { useFilm } from './useFilm';
import { settle, type StopProps, tooDear, useWords } from './useJob';
import { useStagePhone } from './useStagePhone';
import { Bill } from './work/Bill';
import { type CheckLine, Checks } from './work/Checks';
import { partOf } from './work/partOf';
import { type Pin, Pins } from './work/Pins';
import { sampleFigures } from './work/sampleFigures';
import { ALWAYS, DECIDE, DECIDED, MEANS, PICTURES, TAGS, without } from './work/sampleWords';
import { Skip } from './work/Skip';

/** Milliseconds: it comes along the belt, is turned round, and looked at once more from close by. */
const BEATS = [1900, 1100, 1100, 1700];
const LAST = BEATS.length - 1;
/** What an inspector looks at, one after another. */
const ROUND: Focus[] = ['whole', 'back', 'profile'];
/** Things that might have gone wrong, on the inspector's list. */
const LIST = 3;

/** The first phones off the line, and what is wrong with them if anything is. */
export function SampleStop({ job }: StopProps) {
  const { design, project } = job;
  const { fault, answers, risks } = useMemo(() => sampleOf(job), [job]);
  const film = useFilm(`sample:${design.id}:${project.began}`, BEATS);
  const choice = useChoice<SampleAnswer['id']>();
  const units = useUnits();
  const words = useWords();
  const answer = answers.find((a) => a.id === choice.shown);

  const { model, turnTo, arrive } = useStagePhone(answer?.design ?? design, 'whole');
  const found = !!fault && film.beat >= LAST;
  const there = !answer || answer.id === 'ship';
  const looking = film.beat < LAST ? ROUND[film.beat]! : found ? closeUp(fault) : 'whole';
  useEffect(() => {
    // The fault first, because the way to stand follows from it.
    model?.showFault(fault?.id ?? null, there);
    turnTo(looking);
  }, [model, turnTo, looking, fault?.id, there]);
  const starts = film.beat === 0;
  useEffect(() => {
    if (starts && model) arrive();
  }, [starts, model, arrive]);
  useEffect(() => {
    if (film.beat && !film.over) sound(film.beat === LAST && !fault ? 'reveal' : 'tick');
  }, [film.beat, film.over, fault]);
  useTap(null, film.over ? null : film.next);

  const others = risks.filter((r) => r.id !== fault?.id).map((r) => without(r.id, r.name));
  const lines: CheckLine[] = [
    ...[...others, ...ALWAYS].slice(0, LIST - (fault ? 1 : 0)).map((text, i) => ({
      text,
      passed: film.beat > i ? true : null,
    })),
    ...(fault ? [{ text: without(fault.id, fault.name), passed: found ? false : null }] : []),
  ];
  const decide = (id: SampleAnswer['id'] | 'ok') =>
    settle(
      useGame.getState().answerSample(id),
      answer && `${DECIDED[answer.id]} ${launchSentence(job, answer.days)}`,
    );
  const pin: Pin | null = fault && {
    id: fault.id,
    side: 'right',
    at: () => model!.markedPlace() ?? model!.faultPlace(),
    tone: there ? 'bad' : 'good',
    label: (
      <span className="pin-figure">
        <b className="figure">{there ? (TAGS[fault.id] ?? 'Here') : 'Gone'}</b>
      </span>
    ),
  };
  const asks = film.over && !!fault;
  return (
    <StopFrame
      stop="sample"
      job={job}
      title={
        found
          ? 'Something is off'
          : film.beat < LAST
            ? 'The first ones off the line'
            : 'As good as drawn'
      }
      lead={
        found
          ? twoLines(words(fault.says), fault.why)
          : film.beat < LAST
            ? undefined
            : 'The inspector found no reason to send them back.'
      }
      close
      days={answer?.days}
      figures={asks ? sampleFigures(job, answer, units) : []}
      over={found && model && pin && <Pins view={model.viewOf(looking)} pins={[pin]} />}
      foot={
        !film.over ? (
          <Skip film={film} />
        ) : fault ? (
          <Decide ready={!!choice.picked} onClick={() => decide(choice.picked!)}>
            {choice.picked && DECIDE[choice.picked]}
          </Decide>
        ) : (
          <Decide onClick={() => decide('ok')}>On to the price</Decide>
        )
      }
    >
      {asks ? (
        <Answers choice={choice} label="What to do about it">
          {answers.map((a) => (
            <Answer
              key={a.id}
              id={a.id}
              title={words(a.what)}
              says={MEANS[a.id]}
              picture={<img src={objects[pictureOf(a.id, fault.place)]} alt="" />}
              days={a.days}
              money={a.money}
              refused={tooDear(job, a.money)}
            />
          ))}
        </Answers>
      ) : (
        <>
          <Bill paid={-(project.sums.tooling ?? 0)} short={film.over} />
          <Checks lines={lines} label="What the inspector looks for" />
        </>
      )}
    </StopFrame>
  );
}

/** What happened, and why where there is room for it: three lines would push the answers down. */
const twoLines = (says: string, why: string) =>
  says.length + why.length < 104 ? `${says} ${why}` : says;

type Fault = NonNullable<ReturnType<typeof sampleOf>['fault']>;
/** Most faults have a picture of their own. Of the others the part is shown that has them. */
const closeUp = ({ id, place }: Fault): Focus =>
  hasPicture(id) || place.at !== 'lab' ? 'flaw' : partOf(place);

type Place = Fault['place'];
/** A change of design has the picture of the bench it is made on. */
const pictureOf = (id: SampleAnswer['id'], place: Place) =>
  id !== 'change' ? PICTURES[id] : place.at === 'lab' ? place.bench : 'drawing';
