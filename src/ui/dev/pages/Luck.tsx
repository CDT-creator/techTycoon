import { useMemo, useState } from 'react';
import type { TroubleId } from '../../../business';
import type { World } from '../../../state/dev';
import { Button, Stepper } from '../../kit';
import { travel, useWorld } from '../act';
import { Row } from '../Row';
import {
  atFactory,
  caughtLying,
  hiddenBugs,
  labWith,
  prototypeWith,
  sampleWith,
} from '../run/luck';
import { launchWith } from '../run/score';

const TROUBLES: [TroubleId, string][] = [
  ['thickness', 'Too thick'],
  ['heat', 'Too hot'],
  ['hours', 'Empty too soon'],
  ['space', 'Too full'],
  ['weight', 'Too heavy'],
  ['signal', 'Weak signal'],
  ['lens', 'Loose lens'],
  ['light', 'Dim screen'],
  ['keys', 'Side keys'],
  ['buttons', 'Front buttons'],
  ['sound', 'Buzzing speaker'],
  ['frame', 'Bending frame'],
];

export function Luck() {
  const world = useWorld();
  const { business, designs } = world;
  const now = useMemo<World>(() => ({ business, designs }), [business, designs]);
  const bugs = useMemo(() => hiddenBugs(now), [now]);
  const [score, setScore] = useState(7);
  return (
    <>
      <p className="k-hint">
        Each of these goes to the stop where it is decided. The phone on the bench is taken if that
        stop is still before it, otherwise an ordinary one of today. “Go to” on the page Time takes
        everything as it comes.
      </p>
      <Row
        name="Prototype trouble"
        hint="It follows from the design and a little luck, so an ordinary phone is looked for that has it. Some troubles belong to their years."
      >
        {TROUBLES.map(([trouble, name]) => (
          <Button
            key={trouble}
            onClick={() => travel(name, (from) => prototypeWith(from, trouble))}
          >
            {name}
          </Button>
        ))}
      </Row>
      <Row
        name="Hidden bugs"
        hint={
          bugs
            ? `After the first round. The rules allow this phone ${bugs.low} to ${bugs.high}, no fewer and no more. Which ones they are cannot be chosen.`
            : 'No phone can go to the test lab now. Set the cash first.'
        }
      >
        {bugs &&
          Array.from({ length: bugs.high - bugs.low + 1 }, (_, i) => bugs.low + i).map((n) => (
            <Button key={n} onClick={() => travel(`${n} hidden bugs`, (from) => labWith(from, n))}>
              {n}
            </Button>
          ))}
      </Row>
      <Faults world={now} />
      <Row
        name="Caught with a lie"
        hint="A phone whose box promises far too many hours, and a reviewer who has counted them."
      >
        <Button onClick={() => travel('caught with a lie', caughtLying)}>To the letter</Button>
      </Row>
      <Row
        name="Review score"
        hint="Reached by the choice of phone, buyers, price and rounds in the lab. Where no phone can get it, you get the nearest and are told so. The words of the papers cannot be chosen."
      >
        <Stepper label="Score" value={score} min={0} max={10} step={0.1} onChange={setScore} />
        <Button
          kind="primary"
          onClick={() =>
            travel(`a score of ${score.toFixed(1)}`, (from) => launchWith(from, score))
          }
        >
          To launch evening
        </Button>
      </Row>
    </>
  );
}

function Faults({ world }: { world: World }) {
  const phones = useMemo(() => atFactory(world), [world]);
  const known = new Set<string>();
  // Every fault once, with the first phone that may have it: the one on the bench if it can.
  const faults = phones.flatMap((phone) =>
    phone.faults.flatMap((fault) => {
      if (known.has(fault.id)) return [];
      known.add(fault.id);
      return [{ ...fault, phone }];
    }),
  );
  const [plain] = phones;
  return (
    <Row
      name="Factory fault"
      hint="What the phone on the bench, or an ordinary one of today, may really have. Any other needs a phone drawn for it: put that on the bench, and it stands here."
    >
      {plain && (
        <Button onClick={() => travel('no fault', () => sampleWith(plain, null))}>None</Button>
      )}
      {faults.map(({ id, name, phone }) => (
        <Button key={id} onClick={() => travel(name, () => sampleWith(phone, id))}>
          {name.replace(/^an? /, '')}
        </Button>
      ))}
    </Row>
  );
}
