import { useCallback, useEffect, useRef, useState } from 'react';
import { useStudio } from '../../../app/studio';
import { useGame } from '../../../state/store';
import type { PhoneModel } from '../../../three/phone/model';
import type { Studio } from '../../../three/studio';
import { deviceName, gpuName, rate, type SpeedResult } from '../speed';
import { turned } from '../useTurntable';

const SECONDS = 6;
/** Not counted: the first moments, while the panel slides away. */
const WARM_UP = 0.8;
/** Radians a second. */
const SPIN = 2.2;

/**
 * Spins the phone for a few seconds and counts frames on a real clock. Studio's own
 * `dt` is capped, so a very slow phone would look faster than it is.
 */
export function useSpeedCheck(model: PhoneModel | null) {
  const { studio } = useStudio();
  const quality = useGame((s) => s.settings.quality);
  /** Frames per second so far, while the check is running. */
  const [live, setLive] = useState<number | null>(null);
  const [result, setResult] = useState<SpeedResult | null>(null);
  const stop = useRef(() => {});
  useEffect(() => () => stop.current(), [model]);
  const checking = live !== null;
  // Six seconds are long for somebody who pressed the wrong button.
  useEffect(() => {
    if (!checking) return undefined;
    const began = performance.now();
    // The tap that started it is still on its way up the page.
    const tap = (e: MouseEvent) => e.timeStamp > began && stop.current();
    const keys = (e: KeyboardEvent) => e.key === 'Escape' && stop.current();
    addEventListener('click', tap);
    addEventListener('keydown', keys);
    return () => {
      removeEventListener('click', tap);
      removeEventListener('keydown', keys);
    };
  }, [checking]);

  const run = useCallback(() => {
    if (!studio || !model) return;
    const usual = studio.onFrame;
    const frames: number[] = [];
    const began = performance.now();
    let last = began;
    let said = 0;
    setResult(null);
    setLive(0);
    stop.current = () => {
      studio.onFrame = usual;
      turned(model, 0);
      stop.current = () => {};
      setLive(null);
    };
    studio.onFrame = (dt) => {
      const now = performance.now();
      const time = (now - began) / 1000;
      if (time > WARM_UP) frames.push(now - last);
      model.tick(dt);
      turned(model, SPIN * time);
      last = now;
      if (time - said > 0.5 && frames.length > 3) {
        said = time;
        setLive(rate(frames).fps);
      }
      if (time < SECONDS) return true;
      stop.current();
      setResult(describe(studio, frames, quality));
      return true;
    };
    studio.invalidate();
  }, [studio, model, quality]);

  return { run, live, result };
}

function describe(studio: Studio, frames: number[], quality: string): SpeedResult {
  const { renderer } = studio;
  const { triangles, calls } = renderer.info.render;
  return {
    ...rate(frames),
    sharpness: renderer.getPixelRatio(),
    screenSharpness: devicePixelRatio,
    quality,
    width: innerWidth,
    height: innerHeight,
    triangles,
    calls,
    gpu: gpuOf(renderer.getContext()),
    device: deviceName(navigator.userAgent),
  };
}

function gpuOf(gl: WebGLRenderingContext | WebGL2RenderingContext): string {
  const names = gl.getExtension('WEBGL_debug_renderer_info');
  return gpuName(String(gl.getParameter(names ? names.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
}
