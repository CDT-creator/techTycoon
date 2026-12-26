import { TriangleAlert } from 'lucide-react';
import { sound } from '../../../audio';
import type { PhoneDesign } from '../../../design/types';
import { useGame } from '../../../state/store';
import { figuresOf } from '../../design/figures';
import { Button, Icon } from '../../kit';

/** What the engineers say is wrong with this box, each with a way to put it right. */
export function Notices({ design }: { design: PhoneDesign }) {
  // Things that are only missing are covered by what buyers expect.
  const wrong = figuresOf(design).problems.filter((p) => p.group === 'box' && p.level !== 'tip');
  if (!wrong.length) return null;
  return (
    <ul className="box-notices">
      {wrong.map(({ title, detail, fix }) => (
        <li key={title}>
          <Icon of={TriangleAlert} size={20} />
          <div>
            <strong>{title}</strong>
            <p>{detail}</p>
            {fix && (
              <Button
                size="s"
                onClick={() => {
                  sound('success');
                  useGame.getState().edit(design.id, fix.apply, 'box-fix');
                }}
              >
                {fix.label}
              </Button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
