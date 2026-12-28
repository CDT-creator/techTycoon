import { ArrowRight, Hammer, type LucideIcon, Package, RefreshCw } from 'lucide-react';
import { sound } from '../../../audio';
import {
  type Beginning,
  beginningOf,
  type Business,
  dateOn,
  dateText,
  freedomOf,
  mayDevelop,
  standingOf,
  waitsFor,
  waitsUntil,
  whyFrozen,
} from '../../../business';
import type { PhoneDesign } from '../../../design/types';
import { useGame } from '../../../state/store';
import { bringToToday, startDevelopment } from '../../home/garage/go';
import { DevelopFacts } from '../../home/garage/StartDevelopment';
import { takeHome } from '../../home/starting';
import { Button } from '../../kit';
import { dollars } from '../../project/costs';
import { SignedPaper } from './Paper';

/** The way on from a signed sheet: what it is, a sentence or two about it, and what the large button does. */
interface Way {
  title: string;
  says: string;
  /** Shows what development takes in full, because the button begins it. */
  facts?: boolean;
  label: string;
  icon: LucideIcon;
  go(): void;
}

function wayOn(design: PhoneDesign, business: Business): Way {
  const { name } = design;
  const home = { label: 'Take it to the garage', icon: ArrowRight, go: () => goHome(design) };
  const may = mayDevelop(design, business);
  if (may.ok)
    return {
      title: `${name} is signed off`,
      says: takes(beginningOf(design, business), business),
      facts: true,
      label: 'Start development',
      icon: Hammer,
      go: () => void startDevelopment(design),
    };
  switch (standingOf(design, business)) {
    case 'concept':
      return {
        ...home,
        title: `${name} is a concept`,
        says: conceptText(design, business),
        label: 'Put it on the shelf',
      };
    case 'older':
    case 'ready':
      return {
        title: `${name} was drawn for ${design.year}`,
        says: may.why,
        label: 'Bring it to today',
        icon: RefreshCw,
        go: () => bringToToday(design),
      };
    case 'signed':
      return { ...home, title: `${name} is signed`, says: may.why };
    default:
      return { ...home, title: `${name} is signed`, says: whyFrozen(design, business) };
  }
}

/** What the work will take, in a line above the button that begins it. */
const takes = ({ days, stops, test, tooling }: Beginning, { opened }: Business) =>
  `${days} days and ${dollars(test + tooling)} in bills. It could be out on ${dateText(dateOn(opened, stops.launch))}.`;

/** What a concept waits for, and until when. Said once, without a sigh. */
function conceptText(design: PhoneDesign, business: Business): string {
  const [last, ...others] = waitsFor(design, business);
  const more = others.length ? ` ${others.length} more of its parts come before that.` : '';
  return `It can be built in ${waitsUntil(design, business)}, on the day “${last}” goes on sale.${more} Until then it has a place on your shelf.`;
}

const goHome = ({ id }: PhoneDesign) => {
  sound('open');
  takeHome(id);
};

/** Signed and sealed, and the way on from here. */
export function Signed({ design }: { design: PhoneDesign }) {
  const business = useGame((s) => s.business);
  const { id } = design;
  if (!business) return <SignedPaper design={design} />;
  const { title, says, facts, label, icon, go } = wayOn(design, business);
  return (
    <>
      <SignedPaper design={design} />
      <div className="flight-says">
        <h3>{title}</h3>
        <p>{says}</p>
      </div>
      <div className="sign-keys">
        <Button
          icon={Package}
          onClick={() => {
            sound('open');
            useGame.getState().go({ name: 'box', id });
          }}
        >
          Design its box
        </Button>
        <Button kind="primary" iconEnd={icon} onClick={go}>
          {label}
        </Button>
      </div>
      {facts && <DevelopFacts design={design} business={business} />}
      {freedomOf(design, business) === 'all' && (
        <div className="flight-says">
          <p>
            Changing anything but its box opens the design again, and then it needs a new signature.{' '}
            <button
              type="button"
              className="flight-link"
              onClick={() => {
                sound('open');
                useGame.getState().unlock(id);
              }}
            >
              Reopen the design
            </button>
          </p>
        </div>
      )}
    </>
  );
}
