import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Vector3 } from 'three';
import { sound } from '../../audio';
import type { Company } from '../../design/types';
import { useGame } from '../../state/store';
import type { PhoneModel } from '../../three/phone/model';
import { aim, type View } from '../../three/studio';
import { blankPhone, LAST_YEAR } from '../home/blank';
import { ColourChoice } from '../home/ColourChoice';
import { companyColours, useCompanyPhone } from '../home/company';
import { LogoPicker } from '../home/LogoPicker';
import { NameField } from '../home/NameField';
import { companies, founders, shuffler } from '../home/names';
import { offerNewPhone } from '../home/starting';
import { Stage } from '../home/Stage';
import { useAccent } from '../home/useAccent';
import { useTurntable } from '../home/useTurntable';
import { Button, IconButton } from '../kit';
import { useBackdrop } from '../usePhone';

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
  const rested = useTurntable(
    model,
    model && (close ? lookAt(model) : model.viewOf('back')),
    Math.PI,
  );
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
  const button = [`Continue as ${company.founder}`, `Call it ${company.name}`, 'Open for business'];

  return (
    <Stage label="Your company">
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
          {step > 0 && (
            <IconButton
              label="Back"
              icon={ArrowLeft}
              kind="solid"
              onClick={() => {
                sound('close');
                setStep(step - 1);
              }}
            />
          )}
          <Button kind="primary" size="l" iconEnd={ArrowRight} onClick={next}>
            {button[step]}
          </Button>
        </div>
      </div>
    </Stage>
  );
}
