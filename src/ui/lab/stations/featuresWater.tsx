import { useMemo } from 'react';
import { choices } from '../../../design/catalog';
import { edgeLayout } from '../../../design/layout';
import type { PhoneDesign } from '../../../design/types';
import { patch } from '../../design/panel';
import { WaterPicture } from '../../design/pictures/parts';
import { inline, listed } from '../../design/words';
import { PeekContext } from '../../kit';
import { Family } from '../Family';
import type { StationProps } from '../station';
import { useTrial } from './coreTrial';
import { Buyers } from './featuresBuyers';
import { useGroup } from './featuresParts';
import { drawOf } from './featuresSums';
import { Tank } from './featuresTank';
import { hasChoice } from './offers';

type Water = PhoneDesign['inside']['water'];
const sealed = (id: string) => patch('inside', { water: id as Water });

/** Everything water could come in by. */
const OPENINGS: Record<string, string> = {
  port: 'a port',
  headphone: 'a headphone socket',
  tray: 'a SIM tray',
  stylus: 'the stylus hole',
};

/** Once anybody sells seals. */
export const canBeSealed = ({ year, inside }: PhoneDesign) =>
  hasChoice(choices.water, year, inside.water);

export function WaterPage({ design, edit, look }: StationProps) {
  const { back, body, inside, name, year } = design;
  const trial = useTrial(design, edit);
  const group = useGroup('water', design, sealed, (d) => d.inside.water);
  const dry = useMemo(() => sealed('none')(design), [design]);
  return (
    <PeekContext value={trial.peek}>
      <Tank design={trial.shown} />
      <Family
        label="Water resistance"
        options={group.options.toReversed()}
        value={inside.water}
        // Gluing and testing the seals costs more than the seals do.
        share={drawOf(dry, design).cost}
        year={year}
        disabled={group.blocked}
        trouble={group.trouble}
        facts={group.bill}
        onPick={(o) => {
          trial.edit(
            sealed(o.id),
            'inside.water',
            `Chose how ${name} copes with water: ${inline(o.name)}`,
          );
          look('bottom');
        }}
        fill
        picture={(o) => <WaterPicture kind={o.id as Water} body={body} back={back.colour} />}
      />
      <Buyers against="no seals" before={dry} after={trial.shown} />
      <Ways design={design} />
    </PeekContext>
  );
}

/** What there is to seal on this phone. */
function Ways({ design }: { design: PhoneDesign }) {
  const { parts } = edgeLayout(design);
  const named = parts.flatMap((p) => OPENINGS[p.kind] ?? []);
  const count = parts.filter((p) => p.kind !== 'antenna').length;
  return (
    <p className="features-note">
      {design.name} has {count} openings and keys to seal
      {named.length > 0 && `, among them ${listed(named, 'and')}`}. Fewer would be easier.
    </p>
  );
}
