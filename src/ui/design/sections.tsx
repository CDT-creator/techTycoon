import type { ComponentType, ReactNode } from 'react';
import type { Figures } from '../../design/engineering';
import type { Company, PhoneDesign } from '../../design/types';
import type { Focus } from '../../three/phone/model';
import type { Category } from '../kit';
import { CamerasPanel } from './panels/CamerasPanel';
import { DetailsPanel } from './panels/DetailsPanel';
import { FinishPanel } from './panels/FinishPanel';
import { InsidePanel } from './panels/InsidePanel';
import { LogoPanel } from './panels/LogoPanel';
import { ReportPanel } from './panels/ReportPanel';
import { ScreenPanel } from './panels/ScreenPanel';
import { ShapePanel } from './panels/ShapePanel';
import {
  CamerasIcon,
  DetailsIcon,
  FinishIcon,
  InsideIcon,
  LogoIcon,
  ReportIcon,
  ScreenIcon,
  ShapeIcon,
} from './pictures/rail';
import { type SectionId, sectionOf, type SectionProps } from './sectionIds';

interface Section {
  id: SectionId;
  label: string;
  /** What the camera turns to when the section opens. */
  focus: Focus;
  panel: ComponentType<SectionProps>;
}

export const sections: Section[] = [
  { id: 'shape', label: 'Shape', focus: 'whole', panel: ShapePanel },
  { id: 'finish', label: 'Finish', focus: 'back', panel: FinishPanel },
  { id: 'screen', label: 'Screen', focus: 'screen', panel: ScreenPanel },
  { id: 'cameras', label: 'Cameras', focus: 'camera', panel: CamerasPanel },
  { id: 'details', label: 'Details', focus: 'bottom', panel: DetailsPanel },
  { id: 'inside', label: 'Inside', focus: 'inside', panel: InsidePanel },
  { id: 'logo', label: 'Logo', focus: 'logo', panel: LogoPanel },
  { id: 'report', label: 'Report', focus: 'whole', panel: ReportPanel },
];

export const sectionBy = (id: SectionId) => sections.find((s) => s.id === id)!;

function pictureOf(id: SectionId, design: PhoneDesign, company: Company | null, score: number) {
  const pictures: Record<SectionId, ReactNode> = {
    shape: <ShapeIcon design={design} />,
    finish: <FinishIcon design={design} />,
    screen: <ScreenIcon design={design} />,
    cameras: <CamerasIcon design={design} />,
    details: <DetailsIcon design={design} />,
    inside: <InsideIcon />,
    logo: <LogoIcon design={design} company={company} />,
    report: <ReportIcon score={score} />,
  };
  return pictures[id];
}

/** The sections as the rail shows them, with a dot where something cannot be built. */
export function categoriesOf(
  design: PhoneDesign,
  company: Company | null,
  figures: Figures,
): Category<SectionId>[] {
  const stops = figures.problems.filter((p) => p.level === 'stop');
  return sections.map(({ id, label }) => {
    const count = stops.filter((p) => sectionOf(p.group) === id).length;
    return {
      id,
      label,
      picture: pictureOf(id, design, company, figures.overall.value),
      alert: count ? `${count} problem${count > 1 ? 's' : ''}` : undefined,
    };
  });
}
