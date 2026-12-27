import { useMemo } from 'react';
import { sound } from '../../../audio';
import { choices, pricedIn } from '../../../design/catalog';
import { limits } from '../../../design/engineering';
import type { Hex, LogoFinish, LogoPlace, PhoneDesign } from '../../../design/types';
import { useGame } from '../../../state/store';
import { patch } from '../../design/panel';
import { LogoShot } from '../../design/pictures/Photo';
import { paintNote } from '../../design/words';
import { measure, Slider } from '../../kit';
import { groupKeys } from '../../kit/shared';
import { Family } from '../Family';
import { LogoBoard } from '../pictures/bodyLogo';
import type { StationProps } from '../station';
import { ChoiceButton } from './brandChoice';
import { FaintLogo } from './brandFaint';
import { Paints } from './brandPaints';
import { Words } from './brandWords';

const percent = (n: number) => measure(Math.round(n * 100), 1, '%');
const METALS: Hex[] = ['#d6d8db', '#50565e', '#e4d2b3', '#d6ae5e', '#dfa791', '#b9683c'];
const INKS: Hex[] = ['#ffffff', '#17181a', '#d6d8db', '#d6ae5e', '#cc1224'];

/** The company's mark: where it goes, how it is made, and anything written with it. */
export function LogoPage({ design, edit, look }: StationProps) {
  const company = useGame((s) => s.company);
  const { name, year, brand } = design;
  const bare = brand.place === 'none';
  const change = (fields: Partial<PhoneDesign['brand']>, group: string, note: string) => {
    edit(patch('brand', fields), `brand.${group}`, note);
    // Only how it is made needs a close look.
    look(group === 'finish' ? 'logo' : 'back');
  };
  const move = (place: LogoPlace) => {
    if (place === brand.place) return;
    sound('pick');
    const where = choices.logoPlace.find((p) => p.id === place)!.name.toLowerCase();
    change(
      { place },
      'place',
      place === 'none' ? `Left the logo off ${name}` : `Moved the logo on ${name}: ${where}`,
    );
  };
  return (
    <>
      <div className="logo-top">
        <LogoBoard design={design} company={company} onPlace={move} />
        <div>
          <div
            className="logo-places"
            role="radiogroup"
            aria-label="Place"
            onKeyDown={(e) => groupKeys(e, false)}
          >
            {choices.logoPlace.map((p) => (
              <ChoiceButton
                key={p.id}
                on={p.id === brand.place}
                onPick={() => move(p.id as LogoPlace)}
              >
                {p.id === 'none' ? 'None' : p.name}
              </ChoiceButton>
            ))}
          </div>
          <FaintLogo {...{ design, edit, look }}>
            <p>{choices.logoPlace.find((p) => p.id === brand.place)!.blurb}</p>
          </FaintLogo>
          <Slider
            label="Size"
            value={brand.size}
            {...limits.logoSize}
            standard={1}
            format={percent}
            onChange={(size) => change({ size }, 'size', `Resized the logo on ${name}`)}
          />
        </div>
      </div>
      {!bare && (
        <Family
          label="How it is made"
          options={pricedIn(choices.logoFinish, year)}
          value={brand.finish}
          year={year}
          fill
          picture={(o) => (
            <LogoShot
              close
              company={company}
              design={patch('brand', { finish: o.id as LogoFinish })(design)}
            />
          )}
          onPick={(o) => {
            sound('pick');
            change(
              { finish: o.id as LogoFinish },
              'finish',
              `Made the logo on ${name} ${o.name.toLowerCase()}`,
            );
          }}
        />
      )}
      {!bare && <LogoColour design={design} change={change} />}
      <Words design={design} company={company} change={change} />
    </>
  );
}

type Change = (fields: Partial<PhoneDesign['brand']>, group: string, note: string) => void;

function LogoColour({ design, change }: { design: PhoneDesign; change: Change }) {
  const { name, brand, frame, back } = design;
  const shiny = brand.finish === 'foil' || brand.finish === 'mirror';
  // The frame's own colour comes first, for a logo that matches it.
  const suits = useMemo(
    () => [frame.colour, ...(shiny ? METALS : [...INKS, back.colour2])],
    [frame.colour, back.colour2, shiny],
  );
  if (brand.finish === 'engraved')
    return (
      <p className="brand-hint">
        An engraved logo is cut into the back, so it takes its colour from there.
      </p>
    );
  return (
    <Paints
      rolled
      label={shiny ? 'Metal' : 'Ink'}
      suits={suits}
      value={brand.colour}
      onChange={(colour) => change({ colour }, 'colour', paintNote('logo', name, colour))}
    />
  );
}
