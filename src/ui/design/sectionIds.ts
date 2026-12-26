import type { ProblemGroup } from '../../design/engineering';
import type { PanelProps } from './panel';

export type SectionId =
  'shape' | 'finish' | 'screen' | 'cameras' | 'details' | 'inside' | 'logo' | 'report';

/** The report can also send the player to the section that solves a problem. */
export interface SectionProps extends PanelProps {
  open(section: SectionId): void;
}

/** Where each group of problems is solved. The box has a screen of its own. */
const SOLVED_IN: Record<ProblemGroup, SectionId | null> = {
  body: 'shape',
  frame: 'finish',
  back: 'finish',
  display: 'screen',
  front: 'screen',
  camera: 'cameras',
  details: 'details',
  inside: 'inside',
  brand: 'logo',
  box: null,
};
export const sectionOf = (group: ProblemGroup): SectionId | null => SOLVED_IN[group];
