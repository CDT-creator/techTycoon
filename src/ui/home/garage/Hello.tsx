import { useMemo, useState } from 'react';
import { useAppSize } from '../../../app/turn';
import { sound } from '../../../audio';
import type { PhoneDesign } from '../../../design/types';
import { useGame } from '../../../state/store';
import { greet, ROOM } from '../recap';
import { RecapDialog } from '../RecapDialog';
import { putOnBench } from '../starting';

/** A word of welcome and, after a break, what was done last. */
export function Hello({ last }: { last: PhoneDesign | undefined }) {
  const company = useGame((s) => s.company);
  const diary = useGame((s) => s.diary);
  const designs = useGame((s) => s.designs);
  const previousVisit = useGame((s) => s.previousVisit);
  const { height } = useAppSize();
  const [reading, setReading] = useState(false);
  const founder = company?.founder ?? '';
  const room = height < 640 ? ROOM.short : ROOM.usual;
  const { title, text, groups } = useMemo(
    () => greet({ founder, diary, designs, last, previousVisit, room }, Date.now()),
    [founder, diary, designs, last, previousVisit, room],
  );
  return (
    <header className="garage-hello">
      <h1>{title}</h1>
      <p>
        {text}{' '}
        {groups.length > 0 && (
          <button type="button" aria-haspopup="dialog" onClick={() => setReading(true)}>
            See it all
          </button>
        )}
      </p>
      <RecapDialog
        open={reading}
        groups={groups}
        designs={designs}
        company={company}
        onOpen={(d) => {
          setReading(false);
          sound('pick');
          putOnBench(d.id);
        }}
        onClose={() => setReading(false)}
      />
    </header>
  );
}
