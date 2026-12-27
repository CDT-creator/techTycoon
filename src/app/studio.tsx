import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react';
import type { Object3D } from 'three';
import { Backroom } from '../ui/lab/Backroom';
import { Studio, type StudioStats, type View } from '../three/studio';

/**
 * One 3D view for the whole app. Screens put things in front of the camera with
 * `useSubject`, so moving between them never rebuilds the renderer.
 */
interface StudioValue {
  studio: Studio | null;
  stats: StudioStats | null;
  /** Why 3D could not start, if it could not. */
  error: string | null;
}
const Context = createContext<StudioValue>({ studio: null, stats: null, error: null });
export const useStudio = () => useContext(Context);

export function StudioProvider({ children }: { children: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [value, setValue] = useState<StudioValue>({ studio: null, stats: null, error: null });
  useEffect(() => {
    try {
      const studio = new Studio(canvas.current!);
      studio.onStats = (stats) => setValue((v) => ({ ...v, stats }));
      setValue({ studio, stats: null, error: null });
      if (import.meta.env.MODE !== 'production') Object.assign(window, { studio });
      return () => studio.dispose();
    } catch (e) {
      setValue({ studio: null, stats: null, error: e instanceof Error ? e.message : String(e) });
      return undefined;
    }
  }, []);
  return (
    <Context.Provider value={value}>
      <Backroom />
      <canvas ref={canvas} className="studio" aria-label="3D view. Drag to turn." role="img" />
      {children}
    </Context.Provider>
  );
}

/** Something that can be shown and animated in the studio. */
export interface Subject {
  group: Object3D;
  /** Return true while still moving. */
  tick?(dt: number): boolean;
}

/** Show a subject while the calling screen is mounted. Pass null for an empty set. */
export function useSubject(subject: Subject | null, view?: Partial<View>) {
  const { studio } = useStudio();
  useEffect(() => {
    if (!studio) return undefined;
    studio.setSubject(subject?.group ?? null);
    studio.onFrame = subject?.tick ? (dt) => subject.tick!(dt) : null;
    if (view) studio.look(view);
    return () => {
      studio.onFrame = null;
      studio.setSubject(null);
    };
    // The view is only the opening position.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studio, subject]);
}
