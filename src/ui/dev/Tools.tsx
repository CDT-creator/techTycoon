import { useEffect } from 'react';
import { hasEveryPart, isTest } from '../../state/dev';
import { useGame } from '../../state/store';
import { Dialog } from '../kit';
import { DevKey } from './DevKey';
import { closeDevPanel, useDevPanel } from './open';
import { Offer } from './Offer';
import { Panel } from './Panel';
import { stocked } from './run/stock';
import './dev.css';

/** Dev mode itself: the floating key while a test company is open, and the panel. */
export default function Tools() {
  const open = useDevPanel((s) => s.open);
  const test = useGame((s) => isTest(s) && !!s.business);
  useEffect(keepStocked, []);
  return (
    <>
      {test && <DevKey />}
      <Dialog open={open} title="Dev mode" onClose={closeDevPanel}>
        {test ? <Panel /> : <Offer />}
      </Dialog>
    </>
  );
}

/** Where every part is on the shelves, phones that are begun later get them as well. */
function keepStocked() {
  return useGame.subscribe((now, was) => {
    if (now.designs === was.designs || !now.business || !hasEveryPart(now)) return;
    const designs = stocked({ business: now.business, designs: now.designs }, true);
    if (designs !== now.designs) useGame.setState({ designs });
  });
}
