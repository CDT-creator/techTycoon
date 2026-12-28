import { useMemo } from 'react';
import { sound } from '../../../audio';
import { drinkersOf, limits } from '../../../design/engineering';
import { factsOf } from '../../design/figures';
import { patch } from '../../design/panel';
import { ShareBar, verdict } from '../../design/pictures/parts';
import { measure } from '../../kit';
import { Beside } from '../Beside';
import { Dial } from '../Dial';
import { Meter } from '../Meter';
import { OpenBackPicture } from '../pictures/early';
import type { StationProps } from '../station';
import { drawOf } from './featuresSums';
import { Feature } from './featuresSwitch';
import { Days } from './powerDays';
import { largestBattery } from './powerSums';

const opening = (openBack: boolean) => patch('details', { openBack });

export function BatteryPage({ design, edit, look, expert }: StationProps) {
  const { name } = design;
  const facts = factsOf(design);
  const { space } = facts;
  const drinkers = drinkersOf(facts);
  const block = space.lines.find((l) => l.id === 'battery')?.volume ?? 0;
  const most = largestBattery(facts);
  return (
    <>
      <Dial
        label="Battery"
        dial="battery"
        design={design}
        edit={edit}
        note={`Changed the battery of ${name}`}
        value={design.inside.battery}
        {...limits.battery}
        most={{
          value: most,
          why:
            facts.batteryRoom < limits.battery.min
              ? 'This body has no room for a battery. Make it larger or thicker.'
              : `This body holds ${measure(most, 1, 'mAh')}. Make it larger or thicker for more.`,
        }}
        format={(n) => measure(n, 1, 'mAh')}
      />
      <Days facts={facts} year={design.year} />
      <Beside
        design={design}
        title="Hours of use, beside what else is on sale"
        tell={(d) => measure(factsOf(d).hours, 0.1)}
        small
      />
      <OpenBack design={design} edit={edit} look={look} />
      <h3>What drinks it</h3>
      <ShareBar
        label="What drinks the battery"
        portions={drinkers.map((d) => ({
          label: d.label,
          amount: d.watts,
          note: `${Math.round(d.share * 100)}%`,
        }))}
      />
      {expert && (
        <>
          <h3>Watts in mixed use</h3>
          {drinkers.map((d) => (
            <Meter
              key={d.id}
              label={d.label}
              value={d.watts}
              max={1.4}
              text={measure(d.watts, 0.01, 'W')}
            />
          ))}
          <Meter
            label="Space it takes"
            value={block}
            max={space.total}
            text={measure(block, 0.1, 'cm³')}
          />
        </>
      )}
    </>
  );
}

/** Whether the owner can get at it. */
function OpenBack({ design, edit, look }: Omit<StationProps, 'expert'>) {
  const { openBack } = design.details;
  const { draw, blocked } = useMemo(() => {
    const open = opening(true)(design);
    return {
      draw: drawOf(opening(false)(design), open),
      ...verdict(
        design,
        () => open,
        (d) => d.details.openBack,
      ),
    };
  }, [design]);
  return (
    <Feature
      id="openBack"
      name="Back that comes off"
      blurb="A spare battery goes in anywhere, and a tired one is replaced at home. It creaks a little, and rain finds the gap."
      who="Farah carries a full one in her bag."
      on={openBack}
      draw={draw}
      blocked={blocked}
      picture={<OpenBackPicture back={design.back.colour} frame={design.frame.colour} />}
      onFlip={() => {
        sound('pick');
        edit(
          opening(!openBack),
          'details.openBack',
          openBack
            ? `Glued the back on ${design.name}`
            : `Gave ${design.name} a back that comes off`,
        );
        look('back');
      }}
    />
  );
}
