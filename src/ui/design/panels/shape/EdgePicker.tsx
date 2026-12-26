import { memo } from 'react';
import { sound } from '../../../../audio';
import { choices } from '../../../../design/catalog';
import type { FrameProfile, PhoneDesign } from '../../../../design/types';
import { OptionGrid } from '../../../kit';
import type { PanelProps } from '../../panel';
import { EdgeSection } from '../../pictures/EdgeSection';

const withProfile = (d: PhoneDesign, profile: FrameProfile): PhoneDesign => ({
  ...d,
  body: { ...d.body, profile },
});

/** Each edge cut through and seen from the end, as it would be on this phone. */
export const EdgePicker = memo(function EdgePicker({ design, edit, look }: PanelProps) {
  const { name, body, year } = design;
  return (
    <section className="design-stack">
      <p className="design-lead">Your own phone, cut through from front to back.</p>
      <OptionGrid
        label="Edges"
        options={choices.profile}
        value={body.profile}
        year={year}
        fill
        picture={(o) => <EdgeSection design={withProfile(design, o.id as FrameProfile)} />}
        onChange={(id, option) => {
          sound('pick');
          const note = `Gave ${name} ${option.name.toLowerCase()} edges`;
          edit((d) => withProfile(d, id as FrameProfile), 'body.profile', note);
          look('profile');
        }}
      />
    </section>
  );
});
