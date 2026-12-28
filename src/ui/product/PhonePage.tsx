import { Facts } from '../device/Facts';
import { HoldButton } from '../hands';
import type { PageProps } from './page';
import { Panel } from './Panel';

/** The phone itself, as it left the drawing board. */
export function PhonePage({ design }: PageProps) {
  return (
    <Panel title="The phone" lead="As it was sold. Nothing in it can change any more.">
      <HoldButton id={design.id} className="k-btn k-btn-quiet k-btn-m k-wide" />
      <Facts design={design} />
    </Panel>
  );
}
