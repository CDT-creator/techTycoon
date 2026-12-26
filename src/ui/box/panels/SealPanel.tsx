import { memo } from 'react';
import { sound } from '../../../audio';
import { choices } from '../../../design/catalog';
import type { BoxDesign } from '../../../design/types';
import { OptionGrid, SectionHeading } from '../../kit';
import type { BoxPanelProps } from '../panel';
import { BoxPhoto } from '../pictures/pictures';

/** What has to be broken to get in. */
export const SealPanel = memo(function SealPanel({ design, edit, look }: BoxPanelProps) {
  const { box, name } = design;
  return (
    <section className="design-stack">
      <SectionHeading
        title="Seal"
        hint="The last thing before the box opens. It takes the colour of the lettering."
      />
      <OptionGrid
        label="Seal"
        options={choices.seal}
        value={box.seal}
        fill
        picture={(o) => <BoxPhoto kind="seal" id={o.id as BoxDesign['seal']} />}
        onChange={(id, o) => {
          sound('lock');
          const seal = id as BoxDesign['seal'];
          const note =
            seal === 'none'
              ? `Left the ${name} box unsealed`
              : `Sealed the ${name} box: ${o.name.toLowerCase()}`;
          edit({ seal }, 'seal', note);
          look('seal');
        }}
      />
    </section>
  );
});
