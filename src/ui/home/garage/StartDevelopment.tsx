import { ArrowRight } from 'lucide-react';
import { type Beginning, beginningOf, type Business, dateOn, dateText } from '../../../business';
import type { PhoneDesign } from '../../../design/types';
import { Button, Dialog } from '../../kit';
import { type ObjectId, objects } from '../../lab/objects';
import { dollars } from '../../project/costs';
import { startDevelopment } from './go';
import './develop.css';

/** What development takes: the days, the bills that are certain, and what is left for phones after them. */
export function DevelopFacts({ design, business }: { design: PhoneDesign; business: Business }) {
  const begin = beginningOf(design, business);
  const facts: [picture: ObjectId, value: string, label: string][] = [
    [
      'calendar',
      `${begin.days} days`,
      `out on ${dateText(dateOn(business.opened, begin.stops.launch))}`,
    ],
    ['factory', dollars(begin.test + begin.tooling), 'for the lab and the tools'],
    [
      'cash',
      dollars(begin.pay),
      begin.after
        ? `pay and rent until then, and ${dollars(begin.after)} more a month after it`
        : 'pay and rent until then',
    ],
    ['stock', roomFor(begin), `phones could still be paid for, at ${price(begin)} each`],
  ];
  return (
    <ul className="develop-facts">
      {facts.map(([picture, value, label]) => (
        <li key={picture}>
          <img src={objects[picture]} alt="" />
          <b className="figure">{value}</b>
          <span>{label}</span>
        </li>
      ))}
    </ul>
  );
}

/** Two figures are enough for a number that rests on so many others. */
const roomFor = ({ phones }: Beginning) => Number(phones.toPrecision(2)).toLocaleString('en-GB');
const price = ({ each }: Beginning) => `$${(each / 100).toFixed(2)}`;

interface StartProps {
  design: PhoneDesign;
  business: Business;
  onClose(): void;
}

/** Asked once more before the money begins to go. */
export function StartDevelopment({ design, business, onClose }: StartProps) {
  return (
    <Dialog
      open
      title={`Build ${design.name}?`}
      onClose={onClose}
      actions={
        <Button
          kind="primary"
          wide
          iconEnd={ArrowRight}
          onClick={() => {
            onClose();
            startDevelopment(design);
          }}
        >
          Start development
        </Button>
      }
    >
      <div className="develop">
        <DevelopFacts design={design} business={business} />
        <p className="k-hint">
          From now on only its box, its buyers and its price can change. The first prototype asks
          the first question.
        </p>
      </div>
    </Dialog>
  );
}
