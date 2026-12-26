import { useCallback, useEffect, useRef, useState } from 'react';
import { Box3, Vector3 } from 'three';
import { useStudio, useSubject } from '../../../app/studio';
import { music, sound } from '../../../audio';
import type { Company, PhoneDesign } from '../../../design/types';
import type { UnboxStage } from '../../../three/box/model';
import { boxSize } from '../../../three/box/size';
import { frame } from '../../../three/box/view';
import type { View } from '../../../three/studio';
import { calmMotion } from '../../kit/shared';
import { useBoxModel } from '../useBoxModel';

/** How the sealed box stands before it is opened. The film starts from the same view. */
function sealedView(d: PhoneDesign): View {
  const { w, h, d: deep, style } = boxSize(d);
  const shut = new Box3(
    new Vector3(-w / 2, -h / 2, -deep / 2),
    new Vector3(w / 2, h / 2, deep / 2),
  );
  return frame(shut, style === 'tube' ? 0.24 : 0.52, 0.12, 1.2);
}

/** Time for the box to turn back to where the film starts, in milliseconds. */
const TURN_BACK = 320;

/**
 * Runs the unboxing: the box, the camera, the sounds and the music. Everything is
 * put back as it was found however the player leaves.
 */
export function useShow(design: PhoneDesign, company: Company | null) {
  const { studio } = useStudio();
  const model = useBoxModel(design, company);
  useSubject(model);
  /** Null until the seal is broken. */
  const [stage, setStage] = useState<UnboxStage | null>(null);
  const skipped = useRef(false);
  const seen = useRef(false);
  const starting = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (!studio || !model) return undefined;
    studio.interactive = true;
    studio.look(sealedView(design));
    return () => {
      clearTimeout(starting.current);
      studio.interactive = true;
      music.mood('design');
    };
    // The design cannot change on this screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studio, model]);

  const play = useCallback(() => {
    if (!studio || !model) return;
    clearTimeout(starting.current);
    skipped.current = false;
    // Nobody can turn the box while the camera is on rails.
    studio.interactive = false;
    studio.look(sealedView(design));
    setStage('sealed');
    sound('lock');
    let over = false;
    const calm = calmMotion();
    const begin = () => {
      // The music lifts five seconds from now, as the phone comes into view.
      music.mood('reveal');
      model.playUnboxing(
        (next) => {
          setStage(next);
          // In a row of stills the lid is already off when the phone comes into view.
          if (next === 'opening' && !skipped.current && !calm) sound('lid');
          if (next === 'reveal' && !skipped.current) sound('reveal');
          if (next !== 'done') return;
          over = true;
          if (skipped.current) sound('open');
          music.mood('design');
          studio.interactive = true;
        },
        {
          calm,
          onView: (view) => !over && studio.look(view, true),
        },
      );
      // Skipped before it had begun.
      if (skipped.current) model.finish();
    };
    // The second time round there is nothing to turn back: it cuts straight to the sealed box.
    const cut = seen.current || calm;
    seen.current = true;
    starting.current = setTimeout(begin, cut ? 0 : TURN_BACK);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studio, model]);

  const skip = useCallback(() => {
    skipped.current = true;
    model?.finish();
  }, [model]);

  return { ready: !!model, stage, play, skip };
}
