import { useMemo } from 'react';
import { sound } from '../../audio';
import { type StationId, stationBy } from '../../design/stations';
import { presetsFor } from '../../design/templates';
import type { PhoneDesign } from '../../design/types';
import { figuresOf } from '../design/figures';
import type { EditPhone } from '../design/panel';
import { money, signed } from '../kit';
import { usePeek } from '../kit/peek';

interface PresetsProps {
  id: StationId;
  design: PhoneDesign;
  edit: EditPhone;
}

/** The simple way: a few sound answers for the whole bench, each with what it costs you. */
export function Presets({ id, design, edit }: PresetsProps) {
  const presets = useMemo(() => presetsFor(id, design), [id, design]);
  return (
    <div className="lab-presets" role="group" aria-label="Ready-made answers">
      {presets.map((p) => (
        <PresetCard key={p.id} preset={p} id={id} design={design} edit={edit} />
      ))}
    </div>
  );
}

function PresetCard({
  preset,
  id,
  design,
  edit,
}: PresetsProps & { preset: ReturnType<typeof presetsFor>[number] }) {
  const next = useMemo(() => preset.apply(design), [preset, design]);
  const by = figuresOf(next).cost.total - figuresOf(design).cost.total;
  const pick = () => {
    sound('pick');
    edit(
      preset.apply,
      `preset.${id}`,
      `Set up the ${stationBy(id).name.toLowerCase()} of ${design.name}: ${preset.name.toLowerCase()}`,
    );
  };
  const { skipClick, ...peek } = usePeek(pick);
  return (
    <button type="button" className="lab-preset" {...peek} onClick={() => !skipClick?.() && pick()}>
      <span>
        <b>{preset.name}</b>
        <span className="figure">{Math.abs(by) < 0.005 ? 'Same cost' : signed(by, money)}</span>
      </span>
      <small>{preset.blurb}</small>
    </button>
  );
}
