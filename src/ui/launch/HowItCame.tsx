import type { Piece } from '../../business';
import { imperial } from '../../design/engineering';
import { useGame } from '../../state/store';
import { Dialog, ReasonList } from '../kit';

interface HowItCameProps {
  piece: Piece;
  open: boolean;
  onClose(): void;
}

/** The whole sum behind one part of the score. Every line of it adds up to what the paper gives. */
export function HowItCame({ piece, open, onClose }: HowItCameProps) {
  const metric = useGame((s) => s.settings.units === 'metric');
  const { part, paper } = piece;
  const reasons = part.lines
    // Lines that change nothing are left out, unless there is no other.
    .filter(({ effect }, _, all) => effect !== 0 || all.length === 1)
    .map(({ text, effect }) => ({ text: metric ? text : imperial(text), effect }));
  return (
    <Dialog open={open} title={`${part.name}, by ${paper.name}`} onClose={onClose}>
      <ReasonList reasons={reasons} format={(n) => n.toFixed(2)} />
      <p className="cutting-sum">
        That makes <b className="figure">{part.value.toFixed(2)}</b> of {part.most}.
      </p>
    </Dialog>
  );
}
