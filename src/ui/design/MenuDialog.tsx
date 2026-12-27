import { Copy, Dices, type LucideIcon, Shapes, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { starters } from '../../design/presets';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { Photo } from '../home/Photo';
import '../lab/sheet/dialogs.css';
import { Dialog, Icon } from '../kit';

export interface MenuActions {
  surprise(): void;
  starters(): void;
  duplicate(): void;
  scrap(): void;
}
interface MenuDialogProps extends MenuActions {
  design: PhoneDesign;
  onClose(): void;
}

/** Three phones that look nothing like each other. */
const FAN = ['Joinery', 'Nightjar', 'Gelato'].map((name) => starters.find((s) => s.name === name)!);

/** What can be done to a phone as a whole. */
export function MenuDialog({ design, onClose, ...actions }: MenuDialogProps) {
  const company = useGame((s) => s.company);
  const shot = (d: PhoneDesign, key?: string) => (
    <Photo key={key} design={d} company={company} view="back" width={240} height={300} />
  );
  const rows: [LucideIcon, string, string, () => void, ReactNode][] = [
    [
      Dices,
      'Surprise me',
      'A whole new phone for the same buyers, from parts of its year.',
      actions.surprise,
      <TwoDice key="dice" />,
    ],
    [
      Shapes,
      'Ready-made',
      `${starters.length} finished phones. Pick one and make it yours.`,
      actions.starters,
      <span key="fan" className="menu-fan">
        {FAN.map((d) => shot(d, d.id))}
      </span>,
    ],
    [
      Copy,
      'Make a copy',
      'Try something daring without losing this one.',
      actions.duplicate,
      <span key="pair" className="menu-pair">
        {shot(design, 'a')}
        {shot(design, 'b')}
      </span>,
    ],
    [
      Trash2,
      'Scrap it',
      'You can bring it back straight away.',
      actions.scrap,
      <span key="bin" className="menu-bin">
        {shot(design)}
        <Bin />
      </span>,
    ],
  ];
  return (
    <Dialog open title={design.name} onClose={onClose}>
      <div className="menu-tiles">
        {rows.map(([icon, label, hint, run, picture]) => (
          <button
            key={label}
            type="button"
            onClick={() => {
              onClose();
              run();
            }}
          >
            <span className="menu-picture">{picture}</span>
            <b>
              <Icon of={icon} size={18} />
              {label}
            </b>
            <small>{hint}</small>
          </button>
        ))}
      </div>
    </Dialog>
  );
}

const PIPS: Record<number, [number, number][]> = {
  5: [
    [-9, -9],
    [9, -9],
    [0, 0],
    [-9, 9],
    [9, 9],
  ],
  2: [
    [-8, -8],
    [8, 8],
  ],
};
/** Chance, in its usual clothes. */
function TwoDice() {
  const die = (x: number, y: number, turn: number, pips: number, tone: string) => (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <rect className="menu-shade" x="-19" y="-15" width="40" height="40" rx="9" />
      <rect className={tone} x="-20" y="-20" width="40" height="40" rx="9" />
      {PIPS[pips]!.map(([px, py]) => (
        <circle key={`${px}${py}`} cx={px} cy={py} r="3.6" />
      ))}
    </g>
  );
  return (
    <svg className="menu-dice" viewBox="0 0 130 100" aria-hidden>
      {die(44, 56, -14, 5, 'menu-light')}
      {die(90, 42, 19, 2, 'menu-glow')}
    </svg>
  );
}

const Bin = () => (
  <svg viewBox="0 0 100 60" preserveAspectRatio="xMidYMax meet" aria-hidden>
    <path d="M16 12H84L78 60H22Z" />
    <path className="menu-rim" d="M11 5H89V14H11Z" />
    <path className="menu-ribs" d="M34 22 37 56M50 22V56M66 22 63 56" />
  </svg>
);
