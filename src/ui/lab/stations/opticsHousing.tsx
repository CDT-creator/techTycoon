import { useDeferredValue, useMemo } from 'react';
import { limits } from '../../../design/engineering';
import { rocks } from '../../../design/engineering/scores/hand';
import type { PhoneDesign } from '../../../design/types';
import { factsOf } from '../../design/figures';
import { patch } from '../../design/panel';
import { coloursFor, DepthPicture, TablePicture } from '../../design/pictures/parts';
import { useUnits } from '../../design/units';
import { SwatchGrid } from '../../kit';
import { Dial } from '../Dial';
import type { StationProps } from '../station';
import { PlaceFamily, RingSize, WayFamily } from './opticsLayout';
import { mayHavePair, waysToHold } from './opticsRules';

/** What holds the lenses, how far it stands out and what colour it is. */
export function HousingPage(props: StationProps) {
  const { name } = props.design;
  // While a dial or a colour moves, the small backs catch up when there is time.
  const settled = useDeferredValue(props.design);
  const ways = useMemo(() => waysToHold(settled.camera), [settled.camera]);
  return (
    <div className="optics-plain">
      <WayFamily
        {...props}
        design={settled}
        label="Housing"
        field="housing"
        options={ways}
        note={(way) => `Chose the camera housing of ${name}: ${way}`}
      />
      {/* With one lens the ways to lay it out are no page of their own. */}
      {!mayHavePair(props.design) && (
        <>
          <h3>Place on the back</h3>
          <PlaceFamily {...props} />
          <RingSize {...props} />
        </>
      )}
      <Bump {...props} />
      <Colours {...props} />
    </div>
  );
}

function Bump({ design, edit }: StationProps) {
  const { back, body, camera, name } = design;
  const { thick } = useUnits();
  const facts = factsOf(design);
  const front = facts.lensReach - Math.max(...facts.lenses.map((l) => l.depth));
  const need = Math.max(0, Math.ceil((facts.lensReach - body.thickness) * 10 - 1e-6) / 10);
  const level =
    camera.place === 'centre' || camera.arrangement === 'bar' || camera.housing === 'bar';
  const tips = rocks(facts);
  const plate = camera.housing === 'none' ? camera.ring : camera.colour;
  return (
    <>
      <h3>How far it stands out</h3>
      <DepthPicture
        thickness={body.thickness}
        bump={camera.bump}
        front={front}
        lenses={facts.lenses}
        back={back.colour}
        plate={plate}
      />
      <Dial
        label="Bump"
        dial="bump"
        design={design}
        edit={edit}
        note={`Set the camera bump of ${name}`}
        value={camera.bump}
        {...limits.bump}
        least={{ value: need, why: `The deepest lens needs a bump of ${thick(need)} here.` }}
        format={(n) => (n ? thick(n) : 'Flush')}
      />
      <TablePicture
        body={body}
        bump={camera.bump}
        bounds={facts.camera().bounds}
        level={level}
        rocks={tips}
        back={back.colour}
        camera={plate}
      />
      <p className="display-note">
        {tips
          ? `It rocks on a table each time you tap the screen. Below ${thick(1.5)} nobody would notice, and a centred camera or a bar never does it.`
          : level && camera.bump > 0
            ? 'The camera is centred or runs right across, so the phone lies still however tall the bump is.'
            : camera.bump >= 1
              ? `It leans a little on a table, but lies still. From ${thick(1.5)} it starts to rock.`
              : 'It lies flat on a table.'}
      </p>
    </>
  );
}

const HOUSING_COLOURS = [
  'True black',
  'Graphite',
  'Slate',
  'Silver',
  'Pure white',
  'Linen',
  'Navy',
  'Pine',
  'Cherry',
  'Tangerine',
  'Sunflower',
  'Sky',
  'Wisteria',
  'Blush',
];
const RING_COLOURS = [
  'Silver',
  'Gunmetal',
  'True black',
  'Raw titanium',
  'Champagne',
  'Gold',
  'Rose gold',
  'Copper',
  'Bronze',
  'Pure white',
  'Signal red',
  'Tangerine',
  'Cobalt',
  'Emerald',
];

function Colours({ design, edit, look }: StationProps) {
  const { back, frame, camera, name } = design;
  const housing = useMemo(() => coloursFor({ back, frame }, HOUSING_COLOURS), [back, frame]);
  const rings = useMemo(() => coloursFor({ back, frame }, RING_COLOURS), [back, frame]);
  const paint = (fields: Partial<PhoneDesign['camera']>, what: string, note: string) => {
    edit(patch('camera', fields), `camera.${what}`, note);
    look('camera');
  };
  return (
    <>
      <h3>Colours</h3>
      {camera.housing !== 'none' && (
        <SwatchGrid
          label="Housing"
          colours={housing}
          value={camera.colour}
          onChange={(colour) => paint({ colour }, 'colour', `Recoloured the camera of ${name}`)}
        />
      )}
      <SwatchGrid
        label="Lens rings"
        colours={rings}
        value={camera.ring}
        onChange={(ring) => paint({ ring }, 'ring', `Recoloured the lens rings of ${name}`)}
      />
    </>
  );
}
