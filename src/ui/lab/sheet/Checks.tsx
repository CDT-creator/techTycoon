import { Ban, CircleCheck, Lightbulb, TriangleAlert, Wrench } from 'lucide-react';
import { type CSSProperties, useRef } from 'react';
import { sound } from '../../../audio';
import type { Problem } from '../../../design/engineering';
import { stationOf } from '../../../design/stations';
import { backdate, TOO_NEW } from '../../design/backdate';
import { figuresOf } from '../../design/figures';
import type { EditPhone } from '../../design/panel';
import { useUnits } from '../../design/units';
import { inline } from '../../design/words';
import { Button, Icon } from '../../kit';
import { usePeek } from '../../kit/peek';
import { type Budget, budgetsOf } from './budgets';
import { newParts } from './newParts';
import type { SheetProps } from './sections';
import { StationLink } from './StationLink';

const LEVELS = [
  { level: 'stop', title: 'Cannot be built', icon: Ban },
  { level: 'warn', title: 'Buyers will complain', icon: TriangleAlert },
  { level: 'tip', title: 'Could be better', icon: Lightbulb },
] as const;

/** How close it is to its limits, everything engineering found, and what no factory has made yet. */
export function Checks({ design, edit, goTo }: SheetProps) {
  const { problems } = figuresOf(design);
  return (
    <>
      <Budgets design={design} />
      {!problems.length && (
        <p className="flight-clear">
          <Icon of={CircleCheck} size={22} />
          Nothing to fix. The engineers have gone for lunch.
        </p>
      )}
      {LEVELS.map(({ level, title, icon }) => {
        const list = problems.filter((p) => p.level === level);
        return (
          list.length > 0 && (
            <div key={level} className="flight-level" data-level={level}>
              <h3>
                <Icon of={icon} size={18} />
                {title}
                <span className="figure">{list.length}</span>
              </h3>
              <ul>
                {list.map((p) => (
                  <Fault key={p.title} problem={p} name={design.name} {...{ edit, goTo }} />
                ))}
              </ul>
            </div>
          )
        );
      })}
      <FirstOfTheirKind design={design} goTo={goTo} />
    </>
  );
}

function Budgets({ design }: Pick<SheetProps, 'design'>) {
  const budgets = budgetsOf(design, useUnits());
  const tightest = budgets[0]!;
  return (
    <div className="flight-says">
      <h3>
        {tightest.used > 1 ? 'Over budget' : 'The tightest budget'}: {tightest.name.toLowerCase()}
      </h3>
      <p>
        {tightest.says}{' '}
        {tightest.used <= 1 && 'If the first prototype has bad news, it will be about this.'}
      </p>
      <ul className="flight-budgets">
        {budgets.map((b) => (
          <Gauge key={b.id} budget={b} first={b === tightest} />
        ))}
      </ul>
    </div>
  );
}

function Gauge({ budget: { name, used, text }, first }: { budget: Budget; first: boolean }) {
  return (
    <li
      data-first={first || undefined}
      data-over={used > 1.0001 || undefined}
      style={{ '--used': `${Math.min(1, used) * 100}%` } as CSSProperties}
    >
      <span>{name}</span>
      <i />
      <b className="figure">{text}</b>
    </li>
  );
}

interface FaultProps {
  problem: Problem;
  name: string;
  edit: EditPhone;
  goTo: SheetProps['goTo'];
}

function Fault({ problem, name, edit, goTo }: FaultProps) {
  const { title, detail, group, fix } = problem;
  const station = stationOf(group, title);
  return (
    <li>
      <strong>{title}</strong>
      <p>{detail}</p>
      <div>
        {fix && (
          <Remedy
            label={fix.label}
            run={() => edit(fix.apply, `fix:${title}`, `Fixed ${name}: ${inline(fix.label)}`)}
          />
        )}
        {title === TOO_NEW && (
          <Remedy
            label="Use older parts"
            run={() =>
              edit(
                (d) => backdate(d, d.year),
                'backdate',
                `Swapped the parts of ${name} that were not invented yet`,
              )
            }
          />
        )}
        {station ? (
          <StationLink to={station} goTo={goTo} />
        ) : (
          <small>The box has a table of its own.</small>
        )}
      </div>
    </li>
  );
}

/** One tap puts it right. Resting a finger on it shows what that would do. */
function Remedy({ label, run }: { label: string; run(): void }) {
  const { skipClick, ...peek } = usePeek(run);
  // Asked as the finger lifts: by the time of the click it has left, and the rest is forgotten.
  const rested = useRef(false);
  return (
    <Button
      size="s"
      icon={Wrench}
      {...peek}
      onPointerUpCapture={() => {
        rested.current = skipClick?.() ?? false;
      }}
      onClick={() => {
        const onlyLooking = rested.current;
        rested.current = false;
        if (onlyLooking) return;
        sound('success');
        run();
      }}
    >
      {label}
    </Button>
  );
}

function FirstOfTheirKind({ design, goTo }: Pick<SheetProps, 'design' | 'goTo'>) {
  const parts = newParts(design);
  if (!parts.length)
    return (
      <p className="flight-note">
        Nothing in it is new to the trade, so the factory has made all of it before.
      </p>
    );
  return (
    <div className="flight-says">
      <h3>
        {parts.length === 1 ? 'One part' : `${parts.length} parts`} nobody has built with before
      </h3>
      <p>
        New in {design.year}. Expect the first samples to come back with a fault or two, and the
        highest price these parts will ever have.
      </p>
      <ul className="flight-new">
        {parts.map(({ name, station }) => (
          <li key={name}>
            <button type="button" onClick={() => goTo(station)}>
              {name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
