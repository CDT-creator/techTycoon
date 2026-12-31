import { ArrowLeft } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useBack } from '../../app/back';
import { sound } from '../../audio';
import { type Bug, bugsIn, type LabChoice, labSheetOf, type Measured } from '../../business';
import { useGame } from '../../state/store';
import { useTap } from '../home/useTap';
import { IconButton } from '../kit';
import { Answer, Answers, Decide } from './Answers';
import { launchSentence } from './figures';
import { StopFrame } from './Frame';
import { useChoice } from './useChoice';
import { useFilm } from './useFilm';
import { settle, type StopProps, tooDear } from './useJob';
import { BugBench } from './work/BugBench';
import { tagsFor } from './work/bugTags';
import { labFigures } from './work/labFigures';
import { ARRIVE, type LabPage, ONWARD, PAGES, TAG, TAKES } from './work/labPages';
import { bugsLeft, DECIDE, DECIDED, hiddenLine, namedTitle, TITLES } from './work/labWords';
import { MeasureSheet } from './work/MeasureSheet';
import { Pins } from './work/Pins';
import { ScoreBand, scaleFor } from './work/ScoreBand';
import { Skip } from './work/Skip';
import { TryPage } from './work/TryPage';
import { useLabStage } from './work/useLabStage';

/** Where each round was left, for coming back to it from the garage or from a test of one's own. */
const leftAt = new Map<string, LabPage>();

/** The test lab: what was measured, what is wrong with it, and when it is ready. */
export function LabStop({ job }: StopProps) {
  const { design, project } = job;
  const sheet = useMemo(() => labSheetOf(job), [job]);
  const { lines, worst, known, choices, round } = sheet;
  const phone = `${design.id}:${project.began}`;
  const key = `${phone}:${round}`;
  // A later round has nothing new to measure. It goes straight to what was found.
  const [page, setPage] = useState<LabPage>(
    () => leftAt.get(key) ?? (round > 1 ? 'bugs' : 'sheet'),
  );
  const at = PAGES.indexOf(page);
  const goTo = (to: LabPage) => {
    sound('open');
    leftAt.set(key, to);
    setPage(to);
  };
  const back = at > 0 ? () => goTo(PAGES[at - 1]!) : null;
  useBack(back);

  const measures = useMemo(() => [ARRIVE, ...lines.map(({ id }) => TAKES[id])], [lines]);
  const measuring = useFilm(`lab:${phone}`, measures, page !== 'sheet');
  const now = measuring.beat - 1;
  const [open, setOpen] = useState<Measured['id']>(worst.id);
  const measured = measuring.over ? open : lines[now]?.id;

  const own = useMemo(() => bugsIn(project.trials?.found ?? [], design), [project.trials, design]);
  const beats = useMemo(() => [ARRIVE, ...known.map(() => TAG)], [known]);
  const tags = useFilm(`bugs:${key}`, beats, page !== 'bugs');
  const named = tags.over ? known.length : tags.beat;
  const [chosen, setChosen] = useState<Bug | null>(null);
  const looked = chosen ?? known[0] ?? own[0];

  const model = useLabStage(design, { page, measured, bug: chosen });
  const beat = page === 'sheet' ? measuring : tags;
  useEffect(() => {
    if (beat.beat > 0 && !beat.over) sound('tick');
  }, [beat.beat, beat.over]);
  const films = page === 'sheet' && !measuring.over;
  const pickUp = () => {
    sound('open');
    useGame.getState().go({ name: 'hands', id: design.id });
  };
  useTap(null, films ? measuring.next : page === 'try' ? pickUp : null);

  const choice = useChoice<LabChoice['id']>();
  const plan = choices.find((c) => c.id === 'plan')!;
  const shown = choices.find((c) => c.id === choice.shown) ?? plan;
  const scale = scaleFor(choices.map((c) => c.score));
  const decide = () => {
    const id = choice.picked!;
    settle(useGame.getState().answerLab(id), `${DECIDED[id]} ${launchSentence(job, shown.days)}`);
  };

  const title = {
    sheet: 'Is it what was drawn?',
    bugs: namedTitle(known),
    try: 'Find out for yourself',
    ready: 'When is it ready?',
  }[page];
  const lead = {
    sheet: undefined,
    bugs: hiddenLine(sheet),
    try: 'Nobody in the lab has to like the phones they test.',
    ready: undefined,
  }[page];
  return (
    <StopFrame
      stop="lab"
      job={job}
      title={title}
      lead={lead}
      close={page === 'sheet'}
      {...(page === 'ready' && { days: shown.days, figures: labFigures(job, plan, shown) })}
      over={
        page === 'bugs' &&
        model && (
          <Pins
            chosen={chosen?.id ?? null}
            view={model.viewOf('whole')}
            pins={tagsFor({
              bugs: [...known, ...own],
              toCome: [...known.slice(named), ...(tags.over ? [] : own)],
              own,
              chosen,
              model,
              onPick: (bug) => {
                sound('pick');
                setChosen(bug === chosen ? null : bug);
              },
            })}
          />
        )
      }
      foot={
        films ? (
          <Skip film={measuring} />
        ) : (
          <>
            {back && (
              <IconButton label="Back a page" icon={ArrowLeft} kind="solid" onClick={back} />
            )}
            {page === 'ready' ? (
              <Decide ready={!!choice.picked} onClick={decide}>
                {choice.picked && DECIDE[choice.picked]}
              </Decide>
            ) : (
              <Decide onClick={() => goTo(PAGES[at + 1]!)}>{ONWARD[page]}</Decide>
            )}
          </>
        )
      }
    >
      {page === 'sheet' && (
        <MeasureSheet
          lines={lines}
          now={now}
          takes={measured ? TAKES[measured] : 0}
          open={open}
          onOpen={setOpen}
        />
      )}
      {page === 'bugs' && (
        <BugBench
          sheet={sheet}
          shown={named}
          chosen={looked}
          own={!!looked && own.includes(looked)}
        />
      )}
      {page === 'try' && <TryPage job={job} />}
      {page === 'ready' && (
        <Answers choice={choice} label="When is it ready?">
          {choices.map((c) => (
            <Answer
              key={c.id}
              id={c.id}
              title={TITLES[c.id]}
              says={bugsLeft(c.bugs)}
              aside={<ScoreBand score={c.score} scale={scale} />}
              days={c.days}
              money={c.money}
              refused={tooDear(job, c.money)}
            />
          ))}
        </Answers>
      )}
    </StopFrame>
  );
}
