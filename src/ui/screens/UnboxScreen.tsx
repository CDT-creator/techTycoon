import { ArrowLeft } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useStudio } from '../../app/studio';
import { sound } from '../../audio';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { captionOf, promptFor } from '../box/unbox/captions';
import { PosterFoot, PosterName } from '../box/unbox/Poster';
import { usePosterType } from '../box/unbox/posterType';
import { useRoom } from '../box/unbox/useRoom';
import { useShow } from '../box/unbox/useShow';
import '../box/unbox/unbox.css';
import { Button, IconButton } from '../kit';
import { useBackdrop } from '../usePhone';

export function UnboxScreen({ id }: { id: string }) {
  const design = useGame((s) => s.designs.find((d) => d.id === id));
  return design ? <Unboxing design={design} /> : null;
}

function Unboxing({ design }: { design: PhoneDesign }) {
  const company = useGame((s) => s.company);
  const back = useGame((s) => s.back);
  const { id } = design;
  /** The device page leads here too, and the box is not always the screen before this. */
  const toBox = () => {
    const { stack, replace } = useGame.getState();
    if (stack.at(-2)?.name === 'box') back();
    else replace({ name: 'box', id });
  };
  const { ready, stage, play, skip } = useShow(design, company);
  useBackdrop(design.backdrop);
  const type = usePosterType(design.name);
  useRoom(design, stage === 'done' ? type : null);
  const start = () => {
    useGame.getState().note(`unbox:${id}`, `Unboxed ${design.name}`, id);
    play();
  };
  useTap(stage === null && ready ? start : null);

  const caption = stage && captionOf(stage, design);
  return (
    <div className="unbox" data-stage={stage ?? 'shut'}>
      {stage === 'done' && <PosterName type={type} />}
      <header className="unbox-top">
        {stage === null && <IconButton label="Back" icon={ArrowLeft} onClick={back} />}
        {stage !== null && stage !== 'done' && (
          <Button autoFocus className="unbox-skip" onClick={skip}>
            Skip
          </Button>
        )}
      </header>
      <div className="unbox-words" role="status">
        {caption && (
          <p key={stage} className="unbox-caption">
            {caption.line}
            {caption.detail && <small>{caption.detail}</small>}
          </p>
        )}
      </div>
      {stage === null && (
        <button type="button" className="unbox-prompt" disabled={!ready} onClick={start}>
          {promptFor(design)}
        </button>
      )}
      {stage === 'done' && (
        <footer className="unbox-end">
          <PosterFoot design={design} company={company} />
          <div className="unbox-buttons">
            <Button onClick={play}>Play again</Button>
            <Button onClick={toBox}>Back to the box</Button>
            <Button autoFocus kind="primary" onClick={() => finish(id)}>
              Done
            </Button>
          </div>
        </footer>
      )}
    </div>
  );
}

/** On to the page of the finished phone. Going back from there leads home, not here. */
function finish(id: string) {
  sound('success');
  useGame.setState({ stack: [{ name: 'home' }, { name: 'device', id }] });
}

/** A tap anywhere on the scene counts, but turning the box with a finger does not. */
function useTap(run: (() => void) | null) {
  const { studio } = useStudio();
  const latest = useRef(run);
  useEffect(() => {
    latest.current = run;
  });
  useEffect(() => {
    if (!studio) return undefined;
    const canvas = studio.renderer.domElement;
    let from = { x: 0, y: 0 };
    const down = (e: PointerEvent) => {
      from = { x: e.clientX, y: e.clientY };
    };
    const up = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - from.x, e.clientY - from.y) < 8) latest.current?.();
    };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointerup', up);
    return () => {
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointerup', up);
    };
  }, [studio]);
}
