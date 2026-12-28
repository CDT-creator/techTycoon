import { useEffect, useRef } from 'react';
import { Vector3 } from 'three';
import { useStudio } from '../../../app/studio';
import { useAppSize } from '../../../app/turn';
import type { Air as InTheAir } from './play';

interface Drop {
  x: number;
  y: number;
  r: number;
  speed: number;
  phase: number;
}

/**
 * Water, frost and heat, painted over the 3D view. It costs one flat picture, and no phone has to work out how
 * light bends in a tank.
 */
export function AirLayer({ air, busy }: { air: InTheAir; busy: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { width, height } = useAppSize();
  const { studio } = useStudio();
  useEffect(() => {
    const c = ref.current!.getContext('2d')!;
    const wet = air.water > 0 || air.cold > 0 || air.hot > 0;
    if (!busy && !wet) {
      c.clearRect(0, 0, width, height);
      return undefined;
    }
    let raf = 0;
    let last = performance.now();
    let time = 0;
    const bubbles: Drop[] = [];
    const flakes: Drop[] = Array.from({ length: 60 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.8 + Math.random() * 2,
      speed: 26 + Math.random() * 60,
      phase: Math.random() * 7,
    }));
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      time += dt;
      c.clearRect(0, 0, width, height);
      if (air.water > 0) water(dt);
      if (air.cold > 0) frost(dt);
      if (air.hot > 0) heat();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);

    function water(dt: number) {
      const top = height * (1.05 - 1.25 * air.water);
      const surface = () => {
        c.beginPath();
        c.moveTo(0, height);
        for (let x = 0; x <= width + 20; x += 20)
          c.lineTo(
            x,
            top + Math.sin(x * 0.021 + time * 2.4) * 4 + Math.sin(x * 0.047 - time * 1.7) * 2,
          );
        c.lineTo(width, height);
        c.closePath();
      };
      const g = c.createLinearGradient(0, Math.max(0, top), 0, height);
      const dark = 0.18 + air.deep * 0.42;
      g.addColorStop(0, `rgba(86,196,204,${0.34 - air.deep * 0.12})`);
      g.addColorStop(1, `rgba(4,44,62,${0.3 + dark})`);
      surface();
      c.fillStyle = g;
      c.fill();
      c.save();
      surface();
      c.clip();
      // Light falls through in broad, slow beams.
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) {
        const x = width * (0.05 + i * 0.13) + Math.sin(time * 0.5 + i * 1.8) * 26;
        const beam = c.createLinearGradient(0, top, 0, top + height * 0.9);
        beam.addColorStop(0, `rgba(180,255,246,${0.14 * (1 - air.deep * 0.8)})`);
        beam.addColorStop(1, 'rgba(180,255,246,0)');
        c.fillStyle = beam;
        c.beginPath();
        c.moveTo(x, top);
        c.lineTo(x + 26, top);
        c.lineTo(x + 92, height);
        c.lineTo(x + 6, height);
        c.fill();
      }
      c.globalCompositeOperation = 'source-over';
      if (air.leak && studio) {
        const at = new Vector3(...air.leak).project(studio.camera);
        const [x, y] = [((at.x + 1) / 2) * width, ((1 - at.y) / 2) * height];
        for (let i = 0; i < 2; i++)
          bubbles.push({
            x: x + (Math.random() - 0.5) * 7,
            y,
            r: 1.2 + Math.random() ** 2 * 5,
            speed: 70 + Math.random() * 90,
            phase: Math.random() * 7,
          });
      }
      c.lineWidth = 1.1;
      for (const b of bubbles) {
        b.y -= b.speed * dt;
        b.x += Math.sin(time * 5 + b.phase) * 14 * dt;
        c.strokeStyle = 'rgba(226,255,252,0.85)';
        c.fillStyle = 'rgba(200,255,250,0.2)';
        c.beginPath();
        c.arc(b.x, b.y, b.r, 0, 7);
        c.fill();
        c.stroke();
      }
      c.restore();
      for (let i = bubbles.length - 1; i >= 0; i--) if (bubbles[i]!.y < top) bubbles.splice(i, 1);
      surface();
      c.strokeStyle = 'rgba(224,255,252,0.7)';
      c.lineWidth = 1.6;
      c.stroke();
    }
    function frost(dt: number) {
      const g = c.createRadialGradient(
        width * 0.3,
        height * 0.5,
        height * (0.75 - air.cold * 0.4),
        width * 0.3,
        height * 0.5,
        height * 1.15,
      );
      g.addColorStop(0, 'rgba(214,238,255,0)');
      g.addColorStop(1, `rgba(222,242,255,${air.cold * 0.85})`);
      c.fillStyle = g;
      c.fillRect(0, 0, width, height);
      c.fillStyle = `rgba(120,170,220,${air.cold * 0.2})`;
      c.fillRect(0, 0, width, height);
      c.fillStyle = 'rgba(255,255,255,0.9)';
      flakes.slice(0, Math.round(flakes.length * air.cold)).forEach((f) => {
        f.y = (f.y + f.speed * dt) % height;
        f.x += Math.sin(time + f.phase) * 12 * dt;
        c.beginPath();
        c.arc(f.x, f.y, f.r, 0, 7);
        c.fill();
      });
    }
    function heat() {
      const g = c.createRadialGradient(
        width * 0.12,
        -height * 0.1,
        10,
        width * 0.12,
        0,
        width * 0.62,
      );
      g.addColorStop(0, `rgba(255,214,120,${air.hot * 0.85})`);
      g.addColorStop(0.4, `rgba(255,140,50,${air.hot * 0.34})`);
      g.addColorStop(1, 'rgba(255,90,20,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, width, height);
      // The air trembles over a hot floor.
      c.strokeStyle = `rgba(255,230,180,${air.hot * 0.07})`;
      c.lineWidth = 13;
      for (let i = 0; i < 7; i++) {
        const y = height - ((time * 26 + i * 44) % 300);
        c.beginPath();
        for (let x = 0; x < width * 0.62; x += 16)
          c.lineTo(x, y + Math.sin(x * 0.045 + time * 5 + i) * 5);
        c.stroke();
      }
    }
  }, [air, busy, width, height, studio]);
  return <canvas ref={ref} className="rig-air" width={width} height={height} aria-hidden />;
}
