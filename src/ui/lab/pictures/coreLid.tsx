import type { Chip } from '../../../design/catalog/types';
import { MakerMark } from '../../design/pictures/parts';
import './core.css';

/**
 * A chip as it lies on the bench: the board it is soldered to, a lid in its maker's own
 * metal, the mark and the name. Dearer chips are larger pieces of silicon.
 */
export function ChipLid({ chip }: { chip: Chip }) {
  return (
    <span className="core-chip" data-maker={chip.maker} data-class={chip.tier}>
      <span>
        <MakerMark maker={chip.maker} size={22} />
        <small className="figure">{chip.node} nm</small>
      </span>
    </span>
  );
}
