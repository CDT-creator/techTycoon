import { useCallback, useEffect, useRef, useState } from 'react';
import { useStudio } from '../../app/studio';
import { rate } from '../home/speed';

const SECONDS = 3;

export interface Frames {
  fps: number;
  slowest: number;
  triangles: number;
  calls: number;
}

/**
 * Counts the frames of whatever the 3D view shows now, for three seconds, on a real clock. The speed
 * check in the settings turns a phone meanwhile. This one draws the screen as it is, again and again.
 */
export function useFrames() {
  const { studio } = useStudio();
  const [result, setResult] = useState<Frames | null>(null);
  const [counting, setCounting] = useState(false);
  const stop = useRef(() => {});
  useEffect(() => () => stop.current(), []);
  const count = useCallback(() => {
    if (!studio) return;
    const usual = studio.onFrame;
    const frames: number[] = [];
    const began = performance.now();
    let last = began;
    const counted = (dt: number) => {
      const now = performance.now();
      usual?.(dt);
      frames.push(now - last);
      last = now;
      if (now - began < SECONDS * 1000) return true;
      const { triangles, calls } = studio.renderer.info.render;
      stop.current();
      setResult({ ...rate(frames), triangles, calls });
      return true;
    };
    stop.current = () => {
      // Another screen may have put its own there meanwhile.
      if (studio.onFrame === counted) studio.onFrame = usual;
      stop.current = () => {};
      setCounting(false);
    };
    setCounting(true);
    studio.onFrame = counted;
    studio.invalidate();
  }, [studio]);
  return { count, counting, result, ready: !!studio };
}
