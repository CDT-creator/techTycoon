import type { Company, PhoneDesign } from '../../design/types';
import { Dialog } from '../kit';
import { Photo, SHELF_PHOTO, standing } from './Photo';
import type { RecapGroup } from './recap';

interface RecapDialogProps {
  open: boolean;
  groups: RecapGroup[];
  designs: PhoneDesign[];
  company: Company | null;
  onOpen(design: PhoneDesign): void;
  onClose(): void;
}

/** Everything in the diary up to the last visit, by day and by phone. */
export function RecapDialog({ open, groups, designs, company, onOpen, onClose }: RecapDialogProps) {
  return (
    <Dialog open={open} title="What you did lately" onClose={onClose}>
      <ol className="home-diary">
        {groups.map((g, i) => {
          const design = designs.find((d) => d.id === g.designId);
          return (
            <li key={i}>
              <div>
                <span className="k-hint">{g.when}</span>
                {design && (
                  <button type="button" onClick={() => onOpen(design)}>
                    {design.name}
                  </button>
                )}
                <ul>
                  {g.things.map((text) => (
                    <li key={text}>{text}</li>
                  ))}
                </ul>
              </div>
              {design && (
                <Photo design={design} company={company} view={standing(design)} {...SHELF_PHOTO} />
              )}
            </li>
          );
        })}
      </ol>
    </Dialog>
  );
}
