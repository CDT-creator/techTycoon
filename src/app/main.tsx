import '@fontsource-variable/instrument-sans/standard.css';
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { newPhone } from '../design/defaults';
import { PhoneModel } from '../three/phone/model';
import { Studio } from '../three/studio';

function Probe() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [line, setLine] = useState('Starting the 3D view');
  useEffect(() => {
    try {
      const studio = new Studio(canvas.current!);
      const model = new PhoneModel(newPhone());
      studio.setSubject(model.group);
      let t = 0;
      studio.onFrame = (dt) => {
        model.group.rotation.y = Math.PI + (t += dt) * 0.6;
        return true;
      };
      studio.onStats = (s) =>
        setLine(`${s.fps} frames per second, ${Math.round(s.triangles / 1000)}k triangles, ${s.pixelRatio}x sharpness`);
      Object.assign(window, { studio, model });
      return () => studio.dispose();
    } catch (e) {
      setLine(`3D did not start: ${String(e)}`);
      return undefined;
    }
  }, []);
  return (
    <>
      <canvas ref={canvas} style={{ position: 'fixed', inset: 0, width: '100%', height: '100%' }} />
      <p id="stats" style={{ position: 'fixed', left: 20, bottom: 20, margin: 0 }}>{line}</p>
    </>
  );
}

document.body.style.cssText =
  'margin:0;background:#e9b9a4;color:#17181a;font:500 16px "Instrument Sans Variable",sans-serif';
createRoot(document.getElementById('root')!).render(<Probe />);
