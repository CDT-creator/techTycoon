import { useMemo } from 'react';
import { catalog, pick, pricedIn } from '../../../design/catalog';
import type { Modem } from '../../../design/catalog/types';
import { newestFirst } from '../../../design/days';
import { networkOf } from '../../../design/engineering/network';
import type { PhoneDesign } from '../../../design/types';
import { factsOf, figuresOf } from '../../design/figures';
import { patch } from '../../design/panel';
import { Advice, useVerdicts } from '../../design/pictures/parts';
import { inline } from '../../design/words';
import { measure, PeekContext } from '../../kit';
import { Family } from '../Family';
import { Meter } from '../Meter';
import { MastPicture } from '../pictures/coreMast';
import { RemotePicture } from '../pictures/coreRemote';
import type { StationProps } from '../station';
import { PartTag } from './coreTag';
import { useTrial } from './coreTrial';
import { drawOf } from './featuresSums';
import { Feature } from './featuresSwitch';

const fitted = (modem: string) => patch('inside', { modem });

/** How a network compares with what the shops of the year advertise. */
const standing = (modem: Modem, usual: number, year: number) =>
  ({
    ahead: `Ahead of most phones of ${year}`,
    expected: `What buyers expect in ${year}`,
    behind: 'A step behind',
    slow: `Slow for ${year}`,
  })[networkOf(modem, usual)];

export function RadioPage({ design, edit, look, expert }: StationProps) {
  const { inside, name, year } = design;
  const { usual, drains } = factsOf(design);
  const trial = useTrial(design, edit);
  const options = useMemo(() => pricedIn(catalog.modems, year).toSorted(newestFirst), [year]);
  const hours = useMemo(
    () => new Map(options.map((o) => [o.id, factsOf(fitted(o.id)(design)).hours])),
    [design, options],
  );
  const rules = useVerdicts(design, options, fitted, (d) => d.inside.modem);
  return (
    <PeekContext value={trial.peek}>
      <PartTag>{pick(catalog.modems, trial.shown.inside.modem).name}</PartTag>
      <div className="in-order">
        <Family
          label="Network"
          options={options}
          value={inside.modem}
          shelves={design}
          onPick={(o) => {
            trial.edit(fitted(o.id), 'inside.modem', `Put ${inline(o.name)} in ${name}`);
            look('radio');
          }}
          disabled={(o) => rules(o).blocked}
          facts={(o) => [
            `Lasts ${measure(hours.get(o.id)!, 0.1, 'hours')}`,
            standing(o, usual.generation, year),
          ]}
          picture={(o) => <MastPicture modem={o} />}
        />
      </div>
      <Signal design={design} edit={edit} />
      <Infrared design={design} edit={trial.edit} />
      {expert && (
        <Meter
          label="Watts the radio takes in daily use"
          value={drains.radio}
          max={0.35}
          text={measure(drains.radio, 0.01, 'W')}
          note={`The usual radio of ${year} takes ${measure(usual.radioDrain, 0.01, 'W')}.`}
        />
      )}
    </PeekContext>
  );
}

/** Whether the body lets the signal out, with the remedy where it does not. */
function Signal({ design, edit }: Pick<StationProps, 'design' | 'edit'>) {
  const trouble = figuresOf(design).problems.filter((p) => p.title.endsWith('signal'));
  if (trouble.length) return <Advice problems={trouble} edit={edit} />;
  return (
    <p className="core-note">
      The signal gets out: nothing in the frame or the back stands in its way.
    </p>
  );
}

function Infrared({ design, edit }: Pick<StationProps, 'design' | 'edit'>) {
  const set = (infrared: boolean) => (d: PhoneDesign) => patch('inside', { infrared })(d);
  const { infrared } = design.inside;
  return (
    <Feature
      id="infrared"
      name="Infrared remote"
      blurb="A remote for the television, the heater and whatever is on in the pub."
      who="Rhys will use it."
      on={infrared}
      draw={drawOf(set(false)(design), set(true)(design))}
      picture={<RemotePicture />}
      onFlip={() => {
        edit(
          set(!infrared),
          'inside.infrared',
          infrared
            ? `Took the infrared remote out of ${design.name}`
            : `Gave ${design.name} an infrared remote`,
        );
      }}
    />
  );
}
