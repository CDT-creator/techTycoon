import { ArrowLeft, Pencil } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAppSize } from '../../app/turn';
import { sound } from '../../audio';
import type { Company } from '../../design/types';
import { useGame } from '../../state/store';
import { DevEntry } from '../dev';
import { blankPhone, LAST_YEAR } from '../home/blank';
import { floorShadow } from '../home/floorShadow';
import { benchView, overBench } from '../home/garage/bench';
import { placesIn } from '../home/garage/place';
import { Mark } from '../home/LogoPicker';
import { CompanyEditor } from '../home/settings/CompanyEditor';
import { MusicSettings } from '../home/settings/MusicSettings';
import { PictureSettings, UnitSettings } from '../home/settings/PictureSettings';
import { SaveSettings } from '../home/settings/SaveSettings';
import { useSpeedCheck } from '../home/settings/useSpeedCheck';
import { version } from '../home/settings/version';
import { Stage } from '../home/Stage';
import { useTurntable } from '../home/useTurntable';
import { Button, IconButton } from '../kit';
import { useRoom } from '../lab/Backroom';
import { usePhoneModel } from '../usePhone';

export function SettingsScreen() {
  const company = useGame((s) => s.company);
  const [editing, setEditing] = useState(false);
  return editing && company ? (
    <CompanyEditor company={company} onClose={() => setEditing(false)} />
  ) : (
    <Main company={company} onEdit={() => setEditing(true)} />
  );
}

function Main({ company, onEdit }: { company: Company | null; onEdit(): void }) {
  const back = useGame((s) => s.back);
  const designs = useGame((s) => s.designs);
  const phone = useMemo(
    () => designs.toSorted((a, b) => b.updatedAt - a.updatedAt)[0] ?? blankPhone(LAST_YEAR),
    [designs],
  );
  const model = usePhoneModel(phone);
  const { run, live, result } = useSpeedCheck(model);
  const checking = live !== null;
  // On the bench, as at home. For the speed check it comes close, as it does in the lab.
  useTurntable(model, model && (checking ? model.viewOf('whole') : benchView(phone)), {
    turn: 0,
    floor: () => floorShadow(phone.body),
  });
  useRoom('garage');
  const size = useAppSize();
  const bench = useMemo(() => overBench(placesIn(size).foot), [size]);

  return (
    <Stage
      label="Settings"
      tall
      away={checking}
      place={bench}
      top={
        checking ? (
          <div role="status" aria-label="Counting frames">
            <h1 className="home-count figure">{live || 'Go'}</h1>
            <p>frames a second. Tap to stop.</p>
          </div>
        ) : (
          <div className="home-bar">
            <IconButton
              label="Back"
              icon={ArrowLeft}
              word="Back"
              onClick={() => {
                sound('close');
                back();
              }}
            />
            <h1>Settings</h1>
          </div>
        )
      }
    >
      <div className="home-settings">
        {company && (
          <section className="home-company">
            <Mark logo={company.logo} name={company.name} size={44} />
            <div>
              <h2>{company.name}</h2>
              <p>Run by {company.founder}</p>
            </div>
            <Button icon={Pencil} onClick={onEdit}>
              Edit
            </Button>
          </section>
        )}
        <PictureSettings result={result} onCheck={run} />
        <MusicSettings />
        <UnitSettings />
        <SaveSettings />
        <DevEntry />
        <p className="k-hint">Tech Dynasty {version}. Step two of eight: one launch.</p>
      </div>
    </Stage>
  );
}
