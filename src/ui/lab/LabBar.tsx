import { ArrowLeft, ChevronDown } from 'lucide-react';
import { memo } from 'react';
import type { PhoneDesign } from '../../design/types';
import { leave } from '../design/usePhoneActions';
import { Icon, IconButton } from '../kit';

interface LabBarProps {
  design: PhoneDesign;
  onAbout(): void;
}

/** What is on the bench: its name and its year. Who it is for stands beside what they want. */
export const LabBar = memo(function LabBar({ design, onAbout }: LabBarProps) {
  return (
    <header className="lab-bar">
      <IconButton label="Leave the lab" icon={ArrowLeft} onClick={leave} />
      <div>
        <h1 title={design.name}>{design.name}</h1>
        <button type="button" onClick={onAbout}>
          <span className="figure">{design.year}</span>
          <Icon of={ChevronDown} size={13} />
          <span className="visually-hidden">Change the name and year</span>
        </button>
      </div>
    </header>
  );
});
