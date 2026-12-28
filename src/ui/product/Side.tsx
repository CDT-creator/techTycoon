import { ClearStep } from './ClearStep';
import { EndPage } from './EndPage';
import { MoneyPage } from './MoneyPage';
import type { PageId, PageProps, StepId } from './page';
import { PhonePage } from './PhonePage';
import { ReorderStep } from './ReorderStep';
import { ReviewsPage } from './ReviewsPage';
import { SalesPage } from './SalesPage';

interface SideProps extends PageProps {
  page: PageId;
  step: StepId | null;
  onPage(page: PageId): void;
  onStep(step: StepId | null): void;
}

/** The dark side of the room: a page about the phone, or a decision that has taken its place. */
export function Side({ page, step, onPage, onStep, ...about }: SideProps) {
  const back = () => onStep(null);
  if (step === 'reorder') return <ReorderStep {...about} onDone={back} />;
  if (step === 'clear') return <ClearStep {...about} onDone={back} />;
  switch (page) {
    case 'end':
      return <EndPage {...about} onPage={onPage} />;
    case 'sales':
      return <SalesPage {...about} onStep={onStep} />;
    case 'money':
      return <MoneyPage {...about} />;
    case 'reviews':
      return <ReviewsPage {...about} />;
    case 'phone':
      return <PhonePage {...about} />;
  }
}
