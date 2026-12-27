import { Check } from 'lucide-react';
import { useMemo } from 'react';
import { sound } from '../../audio';
import { type StationId, stationBy } from '../../design/stations';
import { type Preset, presetsFor } from '../../design/templates';
import type { PhoneDesign } from '../../design/types';
import { figuresOf } from '../design/figures';
import type { EditPhone } from '../design/panel';
import { Icon, money, signed } from '../kit';
import { usePeek } from '../kit/peek';
import { effectsOf } from './effects';
import { PresetPicture } from './PresetPicture';
import './presets.css';
import { RestHint } from './RestHint';

interface PresetsProps {
  id: StationId;
  design: PhoneDesign;
  edit: EditPhone;
}

/** The simple way: a few sound answers for the whole bench, each with what it gives and takes. */
export function Presets({ id, design, edit }: PresetsProps) {
  const presets = useMemo(() => presetsFor(id, design), [id, design]);
  return (
    <>
      <RestHint />
      <div className="lab-presets" role="radiogroup" aria-label="Ready-made answers">
        {presets.map((p) => (
          <PresetCard key={p.id} preset={p} id={id} design={design} edit={edit} />
        ))}
      </div>
    </>
  );
}

/** The first sentence says what it is. The rest is told by the figures beside it. */
const gist = (blurb: string) => blurb.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? blurb;

function PresetCard({ preset, id, design, edit }: PresetsProps & { preset: Preset }) {
  const next = useMemo(() => preset.apply(design), [preset, design]);
  const inUse = JSON.stringify(next) === JSON.stringify(design);
  const by = figuresOf(next).cost.total - figuresOf(design).cost.total;
  const effects = useMemo(() => effectsOf(design, next), [design, next]);
  const pick = () => {
    // Choosing what is there already would only leave an empty step to undo.
    if (inUse) return;
    sound('pick');
    edit(
      preset.apply,
      `preset.${id}`,
      `Set up the ${stationBy(id).name.toLowerCase()} of ${design.name}: ${preset.name.toLowerCase()}`,
    );
  };
  const { skipClick, ...peek } = usePeek(pick);
  return (
    <button
      type="button"
      role="radio"
      aria-checked={inUse}
      className="lab-preset"
      {...peek}
      onClick={() => !skipClick?.() && pick()}
    >
      <span className="lab-preset-pic" aria-hidden>
        <PresetPicture station={id} phone={next} />
        {inUse && (
          <i className="k-card-badge">
            <Icon of={Check} size={14} />
          </i>
        )}
      </span>
      <span className="lab-preset-text">
        <b>{preset.name}</b>
        <span className="figure">
          {inUse ? 'In use' : Math.abs(by) < 0.005 ? 'Same cost' : signed(by, money)}
        </span>
        <small>{gist(preset.blurb)}</small>
        {effects.length > 0 && (
          <span className="lab-preset-effects">
            {effects.map(({ text, good }) => (
              <em key={text} className="figure" data-tone={good ? 'good' : 'bad'}>
                {text}
              </em>
            ))}
          </span>
        )}
      </span>
    </button>
  );
}
