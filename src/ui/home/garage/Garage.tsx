import { Settings } from 'lucide-react';
import { type CSSProperties, useCallback, useMemo, useRef, useState } from 'react';
import { useClock } from '../../../app/clock';
import { useAppSize } from '../../../app/turn';
import { sound } from '../../../audio';
import { jobOf, productOf, progressOf } from '../../../business';
import type { PhoneDesign } from '../../../design/types';
import { type CopyInfo, useGame } from '../../../state/store';
import { Icon } from '../../kit';
import { useRoom } from '../../lab/Backroom';
import { NotSaved } from '../../saves';
import { NowPlaying } from '../NowPlaying';
import { HoldPhotos } from '../Photo';
import { putOnBench, useHome } from '../starting';
import { useAir } from '../useAir';
import { useTap } from '../useTap';
import { overBench } from './bench';
import { BugTags } from './BugTags';
import { Cartons } from './Cartons';
import { Clockwork } from './Clockwork';
import './bar.css';
import './garage.css';
import './going.css';
import './onward.css';
import './tags.css';
import { drawNewPhone, go, openPage } from './go';
import { GoingOn } from './Going';
import { isLit } from './goingOn';
import { Hello } from './Hello';
import { JobSheet } from './JobSheet';
import { Keys, WORKS } from './Keys';
import { nextStep, onTheBench } from './next';
import { Onward } from './Onward';
import { placesIn } from './place';
import { Shelf } from './Shelf';
import { Tag } from './Tag';
import { TopBar } from './TopBar';
import { useBank, usePaper, useStops } from './useStops';
import { useWorkbench } from './useWorkbench';
import { WelcomeBack } from './WelcomeBack';
import { shownAs } from './words';

const NO_COPIES: CopyInfo[] = [];

/** Home: the garage at night, with the phone you are working on under the lamp, and the clock. */
export function Garage() {
  const business = useGame((s) => s.business!);
  const company = useGame((s) => s.company);
  const designs = useGame((s) => s.designs);
  const running = useGame((s) => s.running);
  const chosen = useHome((s) => s.bench);
  const [sheet, setSheet] = useState(false);

  const bench = onTheBench(designs, business, chosen);
  const job = useMemo(() => jobOf(business, designs), [business, designs]);
  const isJob = !!job && bench === job.design;
  const copies = useGame((s) => s.slots[s.slot - 1]?.copies ?? NO_COPIES);
  const next = nextStep({ business, designs, bench, running, copies });
  const size = useAppSize();
  const places = useMemo(() => placesIn(size), [size]);

  useRoom('garage');
  const air = useRef<HTMLDivElement>(null);
  useAir(air);
  const shows = isJob ? progressOf(job).shows : null;
  const rested = useWorkbench(bench, company, shows);
  const onJob = useCallback(() => setSheet(true), []);
  const open = (design: PhoneDesign) => {
    if (isJob) {
      sound('open');
      return onJob();
    }
    const launched = productOf(business, design.id);
    return launched ? openPage(design) : go({ name: 'design', id: design.id });
  };
  useTap(air, bench ? () => open(bench) : null);

  // A day changes the company, but seldom what a phone is to it, and photographs are not to be asked for again.
  const standings = designs.map((d) => `${shownAs(d, business)} ${isLit(d, business)}`).join();
  const shelf = useMemo(
    () => (
      <Shelf
        {...{ designs, business, company }}
        onBench={bench}
        place={places.shelf}
        onTake={(design) => {
          sound('pick');
          putOnBench(design.id);
        }}
      />
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [designs, company, bench, places, standings],
  );
  const going = useClock(useStops());
  usePaper(business);
  useBank(business);
  const style = {
    '--foot-x': `${places.foot.x}px`,
    '--foot-y': `${places.foot.y}px`,
  } as CSSProperties;
  return (
    <div className="garage" style={style}>
      <TopBar />
      <Clockwork going={going} />
      <Hello />
      <div ref={air} className="garage-air" style={overBench(places.foot)} />
      <HoldPhotos value={!!bench && !rested}>
        {shelf}
        <GoingOn {...{ business, designs, onJob }} />
      </HoldPhotos>
      {job?.project.order && <Cartons units={job.project.order.units} place={places.trolley} />}
      {bench ? (
        <>
          <div key={bench.id} className="garage-label">
            <Tag design={bench} business={business} />
          </div>
          {isJob && <BugTags design={bench} project={job.project} />}
          <Keys
            design={bench}
            onJob={isJob ? onJob : null}
            works={shows ? WORKS.includes(shows) : !!productOf(business, bench.id)}
          />
        </>
      ) : (
        <button type="button" className="garage-chalk" onClick={drawNewPhone}>
          Your first phone goes here
        </button>
      )}
      <NotSaved className="garage-lost" />
      <div className="garage-corner">
        <button
          type="button"
          className="garage-settings"
          onClick={() => go({ name: 'settings' }, 'tap')}
        >
          <Icon of={Settings} size={20} />
          Settings
        </button>
        <NowPlaying />
      </div>
      <Onward {...{ next, bench, business, onJob }} />
      {sheet && job && <JobSheet job={job} onClose={() => setSheet(false)} />}
      <WelcomeBack next={next} />
    </div>
  );
}
