import {
  type ReactNode,
  useCallback,
  useDeferredValue,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { useSubject } from '../../app/studio';
import { sound } from '../../audio';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import type { Focus } from '../../three/phone/model';
import '../design/design.css';
import { type DialogName, Dialogs } from '../design/Dialogs';
import { figuresOf } from '../design/figures';
import type { EditPhone } from '../design/panel';
import { BoxButton, Rail } from '../design/Rail';
import type { SectionId } from '../design/sectionIds';
import { sectionBy } from '../design/sections';
import { Stats } from '../design/Stats';
import { TopBar } from '../design/TopBar';
import { useCamera } from '../design/useCamera';
import { DESK, SHORT, useMedia, WIDE } from '../design/useMedia';
import { usePhoneActions } from '../design/usePhoneActions';
import { useStage } from '../design/useStage';
import { useWarnings } from '../design/useWarnings';
import { ViewButtons } from '../design/ViewButtons';
import { Button, Empty, Sheet } from '../kit';
import { useBackdrop, usePhoneModel } from '../usePhone';

export function DesignScreen({ id }: { id: string }) {
  const design = useGame((s) => s.designs.find((d) => d.id === id));
  return design ? <Designer design={design} /> : <Gone />;
}

const PANEL = 'design-panel';
/** Views that keep the phone clear of the words at the top. */
const WHOLE: Focus[] = ['whole', 'front', 'back', 'screen', 'inside'];

/** The section each phone was left in, for coming back from its box. */
const leftIn = new Map<string, SectionId>();

function Designer({ design }: { design: PhoneDesign }) {
  const { id } = design;
  const wide = useMedia(WIDE);
  const desk = useMedia(DESK);
  const short = useMedia(SHORT);
  const [open, setOpen] = useState(() => leftIn.get(id) ?? 'shape');
  const [dialog, setDialog] = useState<DialogName | null>(null);
  const section = sectionBy(open);

  const model = usePhoneModel(design);
  useSubject(model);
  useBackdrop(design.backdrop);
  const { focus, look, turnTo } = useCamera(model, design, section.focus);
  const stage = useStage();
  const { onHeight } = stage;
  // Turned on its side, there is no sheet under the phone any more.
  useLayoutEffect(() => {
    if (wide) onHeight(0);
  }, [wide, onHeight]);

  const edit: EditPhone = useCallback(
    (change, group, note) => useGame.getState().edit(id, change, group, note),
    [id],
  );
  const show = useCallback(
    (to: SectionId) => {
      sound('tap');
      leftIn.set(id, to);
      setOpen(to);
      turnTo(sectionBy(to).focus);
    },
    [id, turnTo],
  );
  const openReport = useCallback(() => show('report'), [show]);
  const openAbout = useCallback(() => setDialog('about'), []);
  const openMenu = useCallback(() => setDialog('menu'), []);
  useWarnings(design, edit, open);
  const actions = usePhoneActions(design, edit, () => turnTo('back'));

  const shown = useDeferredValue(design);
  const rail = <Rail design={shown} open={open} onOpen={show} controls={PANEL} next={!desk} />;
  const Content = section.panel;
  const panel = (
    <Panel key={open} label={section.label}>
      <Content design={design} edit={edit} look={look} open={show} />
    </Panel>
  );
  return (
    <div
      className="design"
      data-wide={wide || undefined}
      data-close={!WHOLE.includes(focus) || undefined}
    >
      <div ref={stage.top} className="design-top">
        <TopBar name={design.name} year={design.year} onName={openAbout} onMenu={openMenu} />
        <Stats
          key={id}
          figures={figuresOf(design)}
          thickness={design.body.thickness}
          onOpen={openReport}
        />
      </div>
      <ViewButtons ref={stage.tools} focus={focus} turnTo={turnTo} />
      {wide ? (
        <section className="design-side" aria-label="Design" data-desk={desk || undefined}>
          {rail}
          <div className="design-side-body">{panel}</div>
          {desk && <BoxButton id={id} />}
        </section>
      ) : (
        <Sheet
          label="Design"
          header={rail}
          half={short ? 0.54 : 0.49}
          gap={short ? 190 : 250}
          scrollFrom="half"
          onHeight={onHeight}
        >
          {panel}
        </Sheet>
      )}
      <Dialogs open={dialog} setOpen={setDialog} {...{ design, edit, actions }} />
    </div>
  );
}

/** A section opens at its top, wherever the last one was scrolled to. */
function Panel({ label, children }: { label: string; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    root.current!.parentElement!.scrollTop = 0;
  }, []);
  return (
    <div ref={root} id={PANEL} className="design-panel" role="tabpanel" aria-label={label}>
      {children}
    </div>
  );
}

function Gone() {
  const goHome = () => useGame.setState({ stack: [{ name: 'home' }] });
  return (
    <div className="design-gone">
      <Empty
        title="This phone is no longer here"
        action={<Button onClick={goHome}>Go home</Button>}
      >
        It may have been scrapped.
      </Empty>
    </div>
  );
}
