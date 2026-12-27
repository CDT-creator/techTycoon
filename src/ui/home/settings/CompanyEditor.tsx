import { ArrowLeft } from 'lucide-react';
import { useCallback, useState } from 'react';
import { sound } from '../../../audio';
import type { Company } from '../../../design/types';
import { useGame } from '../../../state/store';
import { Button, IconButton, toast } from '../../kit';
import { useBackdrop } from '../../usePhone';
import { ColourChoice } from '../ColourChoice';
import { useCompanyPhone } from '../company';
import { LogoPicker } from '../LogoPicker';
import { NameField } from '../NameField';
import { companies, founders } from '../names';
import { Stage } from '../Stage';
import { useAccent } from '../useAccent';
import { useTurntable } from '../useTurntable';

/** Changes to the company, tried on a phone before they are kept. */
export function CompanyEditor({ company, onClose }: { company: Company; onClose(): void }) {
  const [draft, setDraft] = useState(company);
  const tidy: Company = {
    ...draft,
    founder: draft.founder.trim() || company.founder,
    name: draft.name.trim() || company.name,
  };
  const model = useCompanyPhone(tidy);
  useTurntable(model, model && model.viewOf('back'), { turn: Math.PI * 2 });
  useBackdrop(tidy.colour);
  useAccent(tidy.colour, company.colour);

  const pickLogo = useCallback((logo: string) => {
    sound('pick');
    setDraft((d) => ({ ...d, logo }));
  }, []);
  const keep = () => {
    sound('success');
    useGame.getState().setCompany(tidy);
    toast({ text: 'Every phone now wears the new look.' });
    onClose();
  };
  return (
    <Stage
      label="Company details"
      top={
        <div className="home-bar">
          <IconButton
            label="Cancel without saving"
            icon={ArrowLeft}
            word="Cancel"
            onClick={onClose}
          />
          <h1>Your company</h1>
        </div>
      }
    >
      <div className="home-form">
        <LogoPicker value={tidy.logo} name={tidy.name} colour={tidy.colour} onChange={pickLogo} />
        <ColourChoice value={tidy.colour} onChange={(colour) => setDraft({ ...draft, colour })} />
        <NameField
          label="Company name"
          value={draft.name}
          fallback={company.name}
          max={20}
          ideas={companies}
          onChange={(name) => setDraft({ ...draft, name })}
        />
        <NameField
          label="Your name"
          value={draft.founder}
          fallback={company.founder}
          max={24}
          ideas={founders}
          onChange={(founder) => setDraft({ ...draft, founder })}
        />
        <div className="home-next">
          <Button kind="primary" size="l" onClick={keep}>
            Save changes
          </Button>
        </div>
      </div>
    </Stage>
  );
}
