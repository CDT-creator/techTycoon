import { memo, type ReactNode, type Ref, useMemo } from 'react';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import './device.css';
import { Costs, History } from './Making';
import { figuresOf, type Phone } from './phones';
import { Points } from './Points';
import { pointsOf } from './pointsOf';
import { Scores } from './Scores';
import { SpecSheet } from './SpecSheet';
import { Summary } from './Summary';

interface FactsProps {
  design: PhoneDesign;
  /** The first part, to see how much room it takes. */
  top?: Ref<HTMLDivElement>;
  /** Something that has to be said before the figures. */
  children?: ReactNode;
}

/** Everything there is to know about a phone: whom it suits, its strong and weak points, every part and its cost. */
export const Facts = memo(function Facts({ design, top, children }: FactsProps) {
  const company = useGame((s) => s.company);
  const units = useGame((s) => s.settings.units);
  const phone = useMemo<Phone>(
    () => ({ id: design.id, name: design.name, design, company, own: true }),
    [design, company],
  );
  const figures = figuresOf(design);
  const points = useMemo(() => pointsOf(figures), [figures]);
  return (
    <div className="device-details">
      <Summary ref={top} design={design} />
      {children}
      <Points points={points} />
      <Scores figures={figures} year={design.year} />
      <SpecSheet phone={phone} units={units} />
      <Costs cost={figures.cost} />
      <History design={design} />
    </div>
  );
});
