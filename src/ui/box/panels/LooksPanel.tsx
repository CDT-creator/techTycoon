import { Dices } from 'lucide-react';
import { type CSSProperties, memo, useMemo } from 'react';
import { sound } from '../../../audio';
import { isOut } from '../../../design/days';
import { useGame } from '../../../state/store';
import { Button, OptionGrid, SectionHeading } from '../../kit';
import { lookOf, looksFor, surprise } from '../looks';
import type { BoxPanelProps } from '../panel';
import { LookPhoto } from '../pictures/pictures';
import { deepen } from '../../usePhone';

/** Finished boxes to start from. */
export const LooksPanel = memo(function LooksPanel({ design, edit, look }: BoxPanelProps) {
  const company = useGame((s) => s.company);
  const { name, back, frame } = design;
  const looks = useMemo(
    () => looksFor(design, company),
    // The looks only borrow colours from the phone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [back.colour, frame.colour, company],
  );
  const worn = lookOf(design.box, looks) ?? '';
  const options = looks.filter(
    ({ id, parts }) => id === worn || parts.every((p) => isOut(p, design)),
  );
  return (
    <section className="design-stack box-looks">
      <SectionHeading
        title="Start with a look"
        hint="It changes the whole box, but keeps your words and what is inside."
        action={
          <Button
            size="s"
            icon={Dices}
            onClick={() => {
              sound('pick');
              edit(surprise(design, Math.random), 'look', `Rolled the dice on the ${name} box`);
              look('whole');
            }}
          >
            Surprise me
          </Button>
        }
      />
      <OptionGrid
        label="Ready-made looks"
        options={options}
        value={worn}
        fill
        picture={({ dress, set }) => (
          <span className="box-set" style={{ '--backdrop': deepen(set).wall } as CSSProperties}>
            <LookPhoto dress={dress} />
          </span>
        )}
        onChange={(_, chosen) => {
          sound('success');
          edit(chosen.dress, 'look', `Dressed the ${name} box as ${chosen.name}`);
          look('whole');
        }}
      />
    </section>
  );
});
