import {
  type ReactNode,
  useCallback,
  useDeferredValue,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useBack } from '../../app/back';
import { useSubject } from '../../app/studio';
import { freedomOf, whyFrozen } from '../../business';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { BoxBar } from '../box/BoxBar';
import { BoxRail, OpenButton } from '../box/BoxRail';
import { BoxStats } from '../box/BoxStats';
import { BoxViews } from '../box/BoxViews';
import type { EditBox } from '../box/panel';
import { holdPictures } from '../box/pictures/booth';
import { PictureProvider } from '../box/pictures/pictures';
import { type BoxSectionId, sections } from '../box/sections';
import { clickFor, isClose, useBoxCamera } from '../box/useBoxCamera';
import { useBoxModel } from '../box/useBoxModel';
import '../design/design.css';
import '../box/box.css';
import { patch } from '../design/panel';
import { editOrSay } from '../design/refused';
import { SHORT, useMedia, WIDE } from '../design/useMedia';
import { useStage } from '../design/useStage';
import { ClaimsCard } from '../hands';
import { Button, Empty, Sheet } from '../kit';
import { useRoom } from '../lab/Backroom';
import { objects } from '../lab/objects';

export function BoxScreen({ id }: { id: string }) {
  const design = useGame((s) => s.designs.find((d) => d.id === id));
  return design ? <PackagingStudio design={design} /> : <NoPhone />;
}

/** The lid moves slowly for the unboxing. While working on the box, nobody wants to wait for it. */
const HURRY = 1.7;
/** The section each box was left in, for coming back from opening it. */
const leftIn = new Map<string, BoxSectionId>();

function PackagingStudio({ design }: { design: PhoneDesign }) {
  const { id } = design;
  const company = useGame((s) => s.company);
  const business = useGame((s) => s.business);
  const wide = useMedia(WIDE);
  const short = useMedia(SHORT);
  const [open, setOpen] = useState(() => leftIn.get(id) ?? 'looks');
  /** The sections on the way here, for the Back button of a phone. Each is there once. */
  const [trail, setTrail] = useState<BoxSectionId[]>([]);
  const section = sections.find((s) => s.id === open)!;

  const model = useBoxModel(design, company);
  const subject = useMemo(
    () =>
      model && {
        group: model.group,
        tick(dt: number) {
          const moving = model.tick(dt * HURRY);
          if (moving) holdPictures(120);
          return moving;
        },
      },
    [model],
  );
  useSubject(subject);
  useRoom('box');
  const { spot, look, turnTo, demonstrate } = useBoxCamera(model, design, section.spot);
  const stage = useStage();
  const { onHeight } = stage;
  // Turned on its side, there is no sheet under the box any more.
  useLayoutEffect(() => {
    if (wide) onHeight(0);
  }, [wide, onHeight]);

  const edit: EditBox = useCallback(
    (fields, group, note) => editOrSay(id, patch('box', fields), `box-${group}`, note),
    [id],
  );
  const show = useCallback(
    (to: BoxSectionId) => {
      const next = sections.find((s) => s.id === to)!.spot;
      clickFor(spot, next);
      leftIn.set(id, to);
      setOpen(to);
      turnTo(next);
    },
    [id, spot, turnTo],
  );
  const walk = useCallback(
    (to: BoxSectionId) => {
      if (to !== open) setTrail((t) => [...t.filter((s) => s !== to), open]);
      show(to);
    },
    [open, show],
  );
  useBack(
    trail.length
      ? () => {
          setTrail(trail.slice(0, -1));
          show(trail.at(-1)!);
        }
      : null,
  );

  // The pictures in the rail may lag a slider by a frame or two instead of holding it up.
  const shown = useDeferredValue(design);
  const rail = <BoxRail design={shown} company={company} open={open} onOpen={walk} next={!wide} />;
  const Content = section.panel;
  const panel = (
    <Panel key={open} label={section.label}>
      {open === 'print' && <ClaimsCard design={design} />}
      {freedomOf(design, business) === 'none' ? (
        <Kept why={whyFrozen(design, business)} />
      ) : (
        <Content design={design} edit={edit} look={look} demonstrate={demonstrate} />
      )}
    </Panel>
  );
  return (
    <PictureProvider design={design} company={company}>
      <div
        className="design box"
        data-wide={wide || undefined}
        data-close={isClose(spot) || undefined}
      >
        <div ref={stage.top} className="design-top">
          <BoxBar design={design} />
          <BoxStats key={id} design={design} />
        </div>
        <BoxViews ref={stage.tools} spot={spot} turnTo={turnTo} />
        {wide ? (
          <section className="design-side" aria-label="Packaging" data-clear>
            {rail}
            <div className="design-side-body">{panel}</div>
            <OpenButton id={id} />
          </section>
        ) : (
          <Sheet
            label="Packaging"
            header={rail}
            half={short ? 0.54 : 0.49}
            gap={short ? 190 : 250}
            scrollFrom="half"
            onHeight={onHeight}
          >
            {panel}
          </Sheet>
        )}
      </div>
    </PictureProvider>
  );
}

/** A section opens at its top, wherever the last one was scrolled to. */
function Panel({ label, children }: { label: string; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    root.current!.parentElement!.scrollTop = 0;
  }, []);
  return (
    <div ref={root} id="box-panel" className="design-panel" role="tabpanel" aria-label={label}>
      {children}
    </div>
  );
}

/** Once it is ordered, a box can be looked at from every side and opened, and that is all. */
function Kept({ why }: { why: string }) {
  return (
    <div className="box-kept">
      <img src={objects.carton} alt="" />
      <p>{why}</p>
      <p>The box can still be turned, opened and played with.</p>
    </div>
  );
}

function NoPhone() {
  const goHome = () => useGame.setState({ stack: [{ name: 'home' }] });
  return (
    <div className="design-gone">
      <Empty
        title="This phone is no longer here"
        action={<Button onClick={goHome}>Go home</Button>}
      >
        It may have been scrapped, and its box with it.
      </Empty>
    </div>
  );
}
