import { useCallback, useEffect, useMemo, useState } from 'react';
import { useStudio, useSubject } from '../../app/studio';
import { useAppSize } from '../../app/turn';
import { sound } from '../../audio';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { type DialogName, Dialogs } from '../design/Dialogs';
import { figuresOf } from '../design/figures';
import { useCamera } from '../design/useCamera';
import { usePhoneActions } from '../design/usePhoneActions';
import { useWarnings } from '../design/useWarnings';
import { Button, Empty, PeekContext } from '../kit';
import { useStable } from '../kit/shared';
import { useRoom } from '../lab/Backroom';
import { Breakdown } from '../lab/Breakdown';
import { leaveAt, placeOf } from '../lab/depths';
import '../lab/lab.css';
import { LabBar } from '../lab/LabBar';
import { useLessons } from '../lab/LastTime';
import { type ReadoutId, Readouts } from '../lab/Readouts';
import { SheetPanel } from '../lab/SheetPanel';
import { StationPanel } from '../lab/StationPanel';
import { type PlaceId, StationRail } from '../lab/StationRail';
import { focusOf } from '../lab/stations';
import { useLab } from '../lab/useLab';
import { ViewKeys } from '../lab/ViewKeys';
import { NotSaved } from '../saves';
import { usePhoneModel } from '../usePhone';

export function LabScreen({ id }: { id: string }) {
  const design = useGame((s) => s.designs.find((d) => d.id === id));
  return design ? <Lab design={design} /> : <Gone />;
}

const viewFor = (place: PlaceId, design: PhoneDesign) =>
  place === 'sheet' ? 'whole' : focusOf(place, design);

function Lab({ design }: { design: PhoneDesign }) {
  const { id } = design;
  const signed = design.stage === 'locked';
  // What was signed is read. On a bench, one tap would break the seal.
  const [open, setOpen] = useState<PlaceId>(() => (signed ? 'sheet' : (placeOf(id) ?? 'drawing')));
  const [dialog, setDialog] = useState<DialogName | null>(null);
  const [breakdown, setBreakdown] = useState<ReadoutId | null>(null);
  const { edit, peek, peeked } = useLab(design);

  useRoom(open);
  const model = usePhoneModel(peeked ?? design);
  useSubject(model);
  const { focus, look, turnTo } = useCamera(model, peeked ?? design, viewFor(open, design));
  useStageRoom(open === 'sheet');

  const goTo = useStable((to: PlaceId) => {
    sound('open');
    leaveAt(id, to);
    setBreakdown(null);
    setOpen(to);
    turnTo(viewFor(to, design));
  });
  useWarnings(design, edit, open);
  const actions = usePhoneActions(design, edit, () => turnTo('back'));
  const figures = figuresOf(design);
  const lessons = useLessons(design);
  const taught = useMemo(() => lessons.map(({ place }) => place.bench), [lessons]);
  const openAbout = useCallback(() => setDialog('about'), []);
  const openMenu = useCallback(() => setDialog('menu'), []);

  // Browsing the lab with a keyboard or a pad: the dots on the rail come from the design itself.
  const rail = <StationRail {...{ figures, open, signed, taught }} onOpen={goTo} />;
  return (
    <PeekContext value={peek}>
      <div className="lab" data-place={open} data-focus={focus}>
        {rail}
        <LabBar design={design} onAbout={openAbout} />
        <Readouts key={id} design={design} peeked={peeked} onOpen={setBreakdown} />
        <NotSaved className="lab-lost" />
        <ViewKeys focus={focus} turnTo={turnTo} onMenu={openMenu} />
        {open === 'sheet' ? (
          <SheetPanel design={design} edit={edit} goTo={goTo} />
        ) : (
          <StationPanel key={open} id={open} design={design} edit={edit} look={look} goTo={goTo} />
        )}
        {breakdown && (
          <Breakdown
            id={breakdown}
            design={design}
            edit={edit}
            goTo={goTo}
            onClose={() => setBreakdown(null)}
          />
        )}
        <Dialogs open={dialog} setOpen={setDialog} {...{ design, edit, actions }} />
      </div>
    </PeekContext>
  );
}

/** Keeps the phone in the free part of the screen, between the figures and the controls. */
function useStageRoom(sheet: boolean) {
  const { studio } = useStudio();
  const { width, height } = useAppSize();
  const pad = useMemo(() => {
    const style = (name: string) => document.querySelector<HTMLElement>(name)?.offsetWidth ?? 0;
    // The panel of the sheet is wider, so its width has to be read again.
    return { width, height, sheet, style };
  }, [width, height, sheet]);
  useEffect(() => {
    if (!studio) return undefined;
    const place = () => {
      const left = pad.style('.lab-rail') + pad.style('.lab-readouts');
      const right = pad.style('.lab-side') + pad.style('.lab-tools') * 0.8;
      studio.setPadding(6, 6, left, right);
    };
    place();
    // Once more when the panel has its final width.
    const timer = requestAnimationFrame(place);
    return () => cancelAnimationFrame(timer);
  }, [studio, pad]);
  useEffect(() => () => studio?.setPadding(0, 0), [studio]);
}

function Gone() {
  const goHome = () => useGame.setState({ stack: [{ name: 'home' }] });
  return (
    <div className="lab-gone">
      <Empty
        title="This phone is no longer here"
        action={<Button onClick={goHome}>Go home</Button>}
      >
        It may have been scrapped.
      </Empty>
    </div>
  );
}
