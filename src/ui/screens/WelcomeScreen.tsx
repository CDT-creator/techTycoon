import { ArrowLeft, ArrowRight, LibraryBig } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Vector3 } from 'three';
import { useBack } from '../../app/back';
import { sound } from '../../audio';
import type { Company } from '../../design/types';
import { useGame } from '../../state/store';
import type { PhoneModel } from '../../three/phone/model';
import { aim, type View } from '../../three/studio';
import { blankPhone, LAST_YEAR } from '../home/blank';
import { ColourChoice } from '../home/ColourChoice';
import { companyColours, useCompanyPhone } from '../home/company';
import { Fitting } from '../home/Fitting';
import { LogoPicker } from '../home/LogoPicker';
import { NameField } from '../home/NameField';
import { companies, founders, shuffler } from '../home/names';
import { useFirstPhotos } from '../home/start/firstPhotos';
import { offerNewPhone } from '../home/starting';
import { Stage } from '../home/Stage';
import { useAccent } from '../home/useAccent';
import { useTurntable } from '../home/useTurntable';
import { Button, IconButton } from '../kit';
import { SavesDialog } from '../saves';
import { play } from '../saves/actions';
import { useBackdrop } from '../usePhone';

/** A name in a sentence, whichever way it is written. */
const named = (name: string) => <bdi>{name}</bdi>;

const STEPS: { title: string; look(model: PhoneModel): View }[] = [
  { title: 'Every phone starts with somebody.', look: smallPrint },
  { title: 'Somebody needs a company.', look: (model) => model.viewOf('logo') },
  { title: 'And a mark worth printing on things.', look: (model) => model.viewOf('back') },
];

/** Close to the line at the bottom of the back that says who designed it. */
function smallPrint(): View {
  const { height, thickness } = blankPhone(LAST_YEAR).body;
  const line = new Vector3(0.2, 1.5 - height / 20, -thickness / 20);
  return aim(line, Math.PI - 0.34, 0.16, 3.7, 4.6);
}

const opening = (): Company => ({
  founder: shuffler(founders).next(1)[0]!,
  name: shuffler(companies).next(1)[0]!,
  logo: 'orbit',
  colour: companyColours[0]!.hex,
});

/** Who you are, what the company is called and what its phones will wear. */
export function WelcomeScreen() {
  const [step, setStep] = useState(0);
  /** What is used where nothing has been typed. */
  const [start] = useState(opening);
  const [typed, setTyped] = useState({ founder: '', name: '' });
  const [look, setLook] = useState({ logo: start.logo, colour: start.colour });
  const company: Company = {
    founder: typed.founder.trim() || start.founder,
    name: typed.name.trim() || start.name,
    ...look,
  };
  const { title, look: lookAt } = STEPS[step]!;
  const model = useCompanyPhone(company);
  // The whole phone first. The camera moves in once it has turned round.
  const [close, setClose] = useState(false);
  const rested = useTurntable(model, model && (close ? lookAt(model) : model.viewOf('back')), {
    turn: Math.PI,
  });
  useEffect(() => {
    if (rested) setClose(true);
  }, [rested]);
  // Each step replaces the last one, so say where the player is now.
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (step > 0) heading.current?.focus({ preventScroll: true });
  }, [step]);
  useBackdrop(company.colour);
  useAccent(company.colour);
  useFirstPhotos(company, step === STEPS.length - 1 && rested);

  const pickLogo = useCallback((logo: string) => {
    sound('pick');
    setLook((l) => ({ ...l, logo }));
  }, []);
  const next = () => {
    if (step < STEPS.length - 1) {
      sound('open');
      setStep(step + 1);
      return;
    }
    sound('success');
    useGame.getState().found(company);
    offerNewPhone();
  };
  const back = () => {
    sound('close');
    setStep(step - 1);
  };
  useBack(step > 0 ? back : null);
  const button = [
    <Fitting key="founder" long={<>Continue as {named(company.founder)}</>} short="Continue" />,
    <Fitting key="name" long={<>Call it {named(company.name)}</>} short="Call it that" />,
    'Open for business',
  ];

  return (
    <Stage label="Your company" top={<Others />}>
      <div key={step} className="home-form">
        <header>
          <h1 ref={heading} tabIndex={-1}>
            {title}
          </h1>
          <span className="figure">
            {step + 1} of {STEPS.length}
          </span>
        </header>
        {step === 0 && (
          <>
            <NameField
              label="Your name"
              value={typed.founder}
              fallback={start.founder}
              max={24}
              ideas={founders}
              onChange={(founder) => setTyped({ ...typed, founder })}
              onEnter={next}
            />
            <p className="k-hint">
              Your first tap also starts the music. You can stop it any time.
            </p>
          </>
        )}
        {step === 1 && (
          <NameField
            label="Company name"
            value={typed.name}
            fallback={start.name}
            max={20}
            ideas={companies}
            onChange={(name) => setTyped({ ...typed, name })}
            onEnter={next}
          />
        )}
        {step === 2 && (
          <>
            <LogoPicker
              value={look.logo}
              name={company.name}
              colour={look.colour}
              onChange={pickLogo}
            />
            <ColourChoice value={look.colour} onChange={(colour) => setLook({ ...look, colour })} />
          </>
        )}
        <div className="home-next">
          {step > 0 && <IconButton label="Back" icon={ArrowLeft} kind="solid" onClick={back} />}
          <Button kind="primary" size="l" iconEnd={ArrowRight} onClick={next}>
            {button[step]}
          </Button>
        </div>
      </div>
    </Stage>
  );
}

/** A second company was begun from the first, so Back leads there and not out of the game. */
function playLast() {
  const saved = useGame.getState().slots.filter((slot) => slot.company);
  const last = saved.toSorted((a, b) => b.lastPlayed - a.lastPlayed)[0];
  if (last) play(last.slot);
}

/** The way back to companies that are already there. Without any, the opening has the place to itself. */
function Others() {
  const some = useGame((s) => s.slots.some((slot) => slot.company));
  const looking = useGame((s) => s.cloud === 'looking');
  const [open, setOpen] = useState(false);
  useBack(some ? playLast : null);
  if (!some)
    return looking && <p className="home-looking">Looking for companies you already have…</p>;
  return (
    <>
      <Button
        className="home-others"
        icon={LibraryBig}
        onClick={() => {
          sound('open');
          setOpen(true);
        }}
      >
        Your companies
      </Button>
      <SavesDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}
