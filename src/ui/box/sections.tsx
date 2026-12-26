import type { ComponentType } from 'react';
import type { Problem } from '../../design/engineering';
import type { Company, PhoneDesign } from '../../design/types';
import type { Category } from '../kit';
import type { BoxPanelProps } from './panel';
import { BuildPanel } from './panels/BuildPanel';
import { ContentsPanel } from './panels/ContentsPanel';
import { InsidePanel } from './panels/InsidePanel';
import { LooksPanel } from './panels/LooksPanel';
import { PaperPanel } from './panels/PaperPanel';
import { PrintPanel } from './panels/PrintPanel';
import { SealPanel } from './panels/SealPanel';
import {
  BuildIcon,
  ContentsIcon,
  InsideIcon,
  inksOf,
  LooksIcon,
  PaperIcon,
  PrintIcon,
  SealIcon,
} from './pictures/rail';
import type { Spot } from './useBoxCamera';

export type BoxSectionId = 'looks' | 'build' | 'paper' | 'print' | 'inside' | 'contents' | 'seal';

interface BoxSection {
  id: BoxSectionId;
  label: string;
  /** What the camera turns to when the section opens. */
  spot: Spot;
  panel: ComponentType<BoxPanelProps>;
}

export const sections: BoxSection[] = [
  { id: 'looks', label: 'Looks', spot: 'whole', panel: LooksPanel },
  { id: 'build', label: 'Box', spot: 'whole', panel: BuildPanel },
  { id: 'paper', label: 'Paper', spot: 'paper', panel: PaperPanel },
  { id: 'print', label: 'Print', spot: 'front', panel: PrintPanel },
  { id: 'inside', label: 'Inside', spot: 'inside', panel: InsidePanel },
  { id: 'contents', label: 'Contents', spot: 'contents', panel: ContentsPanel },
  { id: 'seal', label: 'Seal', spot: 'seal', panel: SealPanel },
];

/** The sections as the rail shows them, with a dot where something is wrong. */
export function categoriesOf(
  design: PhoneDesign,
  company: Company | null,
  problems: Problem[],
): Category<BoxSectionId>[] {
  const inks = inksOf(design);
  const pictures = {
    looks: <LooksIcon inks={inks} />,
    build: <BuildIcon inks={inks} />,
    paper: <PaperIcon inks={inks} />,
    print: <PrintIcon inks={inks} design={design} />,
    inside: <InsideIcon inks={inks} design={design} />,
    contents: <ContentsIcon count={design.box.contents.length} />,
    seal: <SealIcon inks={inks} company={company} />,
  };
  // Everything that can go wrong with a box is about what is in it.
  const wrong = problems.filter((p) => p.group === 'box' && p.level !== 'tip').length;
  return sections.map(({ id, label }) => ({
    id,
    label,
    picture: pictures[id],
    alert:
      id === 'contents' && wrong ? `${wrong} ${wrong > 1 ? 'problems' : 'problem'}` : undefined,
  }));
}
