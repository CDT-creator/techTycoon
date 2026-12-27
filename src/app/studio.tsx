import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { Object3D } from 'three';
import { Studio, type View } from '../three/studio';

/**
 * One 3D view for the whole app. Screens put things in front of the camera with
 * `useSubject`, so moving between them never rebuilds the renderer.
 */
interface StudioValue {
  studio: Studio | null;
  /** Why 3D could not start, if it could not. */
  error: string | null;
  /** The device has taken the 3D view away for a moment, as phones do between apps. */
  away: boolean;
}
const Context = createContext<StudioValue>({ studio: null, error: null, away: false });
export const useStudio = () => useContext(Context);

interface StudioProviderProps {
  /** What is seen behind the product. */
  behind: ReactNode;
  children: ReactNode;
}

export function StudioProvider({ behind, children }: StudioProviderProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [started, setStarted] = useState<Omit<StudioValue, 'away'>>({ studio: null, error: null });
  const [away, setAway] = useState(false);
  useEffect(() => {
    try {
      const studio = new Studio(canvas.current!);
      studio.onAway = setAway;
      setStarted({ studio, error: null });
      if (import.meta.env.DEV) Object.assign(window, { studio });
      return () => studio.dispose();
    } catch (e) {
      setStarted({ studio: null, error: e instanceof Error ? e.message : String(e) });
      return undefined;
    }
  }, []);
  const value = useMemo(() => ({ ...started, away }), [started, away]);
  return (
    <Context.Provider value={value}>
      {behind}
      <canvas
        ref={canvas}
        className="studio"
        // Without its picture a canvas is a white hole in the room.
        style={away ? { visibility: 'hidden' } : undefined}
        aria-label="3D view. Drag to turn."
        role="img"
      />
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
