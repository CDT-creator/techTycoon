import { type PointerEvent, type RefObject, useEffect, useMemo, useRef, useState } from 'react';
import { appRoom, boxOf, point, useAppSize } from '../../../app/turn';
import { sound } from '../../../audio';
import { edgeLayout } from '../../../design/layout';
import type { PhoneDesign } from '../../../design/types';
import { useGame } from '../../../state/store';
import type { AppId, Report } from './apps';
import { type Feel, feelOf } from './feel';
import './held.css';
import { dotIn, holeOf, holeShare, homeKeys, lieIn, type Lying, lying } from './lie';
import { Machine } from './machine';
import { AROUND, portraitOf } from './portrait';

interface HeldProps {
  design: PhoneDesign;
  /** Opened as soon as the phone is there, past the ribbon. */
  first?: AppId | null;
  machine: RefObject<Machine | null>;
  onChange(): void;
  onDone(report: Report): void;
}

/** The phone itself: its body as a photograph taken straight on, and its screen alive in the middle. */
export function Held({ design, first, machine, onChange, onDone }: HeldProps) {
  const room = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const size = useAppSize();
  const [free, setFree] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const { width, height } = boxOf(room.current!);
    setFree({ width, height });
  }, [size]);
  const feel = useMemo(() => feelOf(design), [design]);
  const ratio = (devicePixelRatio || 1) * appRoom().scale;
  const lies = useMemo(
    () => (free.height ? lieIn(design, feel.across, { ...free, ratio }) : null),
    [design, feel, free, ratio],
  );
  // The phone keeps the pixels it was picked up with. Whatever runs on it has laid out its picture for them, and goes
  // on when the window changes its size, as it does when the browser hides its bars.
  const [lit, setLit] = useState<{ design: PhoneDesign; pixels: Lying['pixels'] } | null>(null);
  if (lies && lit?.design !== design) setLit({ design, pixels: lies.pixels });
  const pixels = lit?.pixels;

  useEffect(() => {
    if (!pixels) return undefined;
    const held = new Machine(canvas.current!, design, feel, holeShare(design));
    machine.current = held;
    held.onChange = onChange;
    held.onDone = onDone;
    if (first) held.open(first);
    held.start();
    // Like `window.studio`: for trying things in the console.
    if (import.meta.env.DEV) Object.assign(window, { held });
    const look = () => (document.hidden ? held.stop() : held.start());
    document.addEventListener('visibilitychange', look);
    onChange();
    return () => {
      document.removeEventListener('visibilitychange', look);
      held.dispose();
      machine.current = null;
    };
    // Another first app is opened by the frame, without switching the phone off.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [design, feel, pixels, machine, onChange, onDone]);

  const send = (kind: 'down' | 'move' | 'up') => (e: PointerEvent<HTMLCanvasElement>) => {
    if (kind === 'move' && !e.buttons) return;
    if (kind === 'down') e.currentTarget.setPointerCapture(e.pointerId);
    const box = boxOf(e.currentTarget);
    const at = point(e);
    machine.current?.touch(kind, (at.x - box.left) / box.width, (at.y - box.top) / box.height);
  };
  const dot = lies && pixels ? dotIn(lies, pixels, ratio) : 0;
  return (
    <div ref={room} className="held-room">
      {lies && pixels && (
        <div className="held" style={{ width: lies.body.width, height: lies.body.height }}>
          <Body design={design} scale={lies.scale} ratio={ratio} />
          <div
            className="held-screen"
            style={{ ...inBody(lies.screen, lies.body), borderRadius: lies.screen.radius }}
          >
            <canvas
              ref={canvas}
              width={pixels.along}
              height={pixels.across}
              data-dots={dot >= 1.7 || undefined}
              style={{ filter: throughPanel(feel) }}
              aria-label={`The screen of ${design.name}`}
              role="img"
              onPointerDown={send('down')}
              onPointerMove={send('move')}
              onPointerUp={send('up')}
              onPointerCancel={send('up')}
            />
            <Glass feel={feel} dot={dot / ratio} />
          </div>
          <Hole design={design} scale={lies.scale} body={lies.body} />
          {homeKeys(design).map((key) => (
            <button
              key={key.kind}
              type="button"
              className="held-key"
              aria-label="The key that leads home"
              style={{
                ...inBody(lying(key, lies.scale), lies.body),
                borderRadius: key.radius * lies.scale,
              }}
              onClick={() => machine.current?.home()}
            />
          ))}
          <button
            type="button"
            className="held-key"
            aria-label="The power key"
            style={powerKey(design, lies)}
            onClick={() => {
              sound('lock');
              machine.current?.power();
            }}
          />
        </div>
      )}
    </div>
  );
}

interface Place {
  left: number;
  top: number;
  width: number;
  height: number;
}
/** From the middle of the phone to the corner of its picture. */
const inBody = ({ left, top, width, height }: Place, body: { width: number; height: number }) => ({
  left: left + body.width / 2,
  top: top + body.height / 2,
  width,
  height,
});

/** The power key is on the right side of a phone, and so on the upper edge of one that lies. */
function powerKey(design: PhoneDesign, { scale, body }: Lying) {
  const key = edgeLayout(design).parts.find((p) => p.kind === 'power');
  if (!key) return { display: 'none' };
  const { at, length } = key;
  const [x, y] = [-(at + length / 2) * scale, -(design.body.width / 2) * scale];
  return inBody(
    { left: x, top: y - 1.6 * scale, width: length * scale, height: 2.6 * scale },
    body,
  );
}

/** Washed-out or loud colours, and how bright they are. The browser does this once for each picture. */
function throughPanel({ colours: { strength, light } }: Feel) {
  return `saturate(${strength}) brightness(${light})`;
}

/** What lies over every picture: light that comes through black, the gaps between large dots, and the room. */
function Glass({ feel, dot }: { feel: Feel; dot: number }) {
  const { black } = feel.colours;
  const grid = dot >= 0.7 ? `${dot}px ${dot}px` : null;
  return (
    <>
      {black > 0 && <i className="held-black" style={{ opacity: black }} />}
      {grid && <i className="held-grid" style={{ backgroundSize: grid }} />}
      <i className="held-shine" />
    </>
  );
}

function Hole({
  design,
  scale,
  body,
}: {
  design: PhoneDesign;
  scale: number;
  body: { width: number; height: number };
}) {
  const path = holeOf(design);
  if (!path) return null;
  const { width, height } = design.body;
  return (
    <svg
      className="held-hole"
      viewBox={`${-height / 2 - AROUND} ${-width / 2 - AROUND} ${height + 2 * AROUND} ${width + 2 * AROUND}`}
      style={{ width: body.width, height: body.height }}
      data-scale={scale}
      aria-hidden
    >
      <path d={path} transform="rotate(-90)" />
    </svg>
  );
}

/** The photograph, taken anew when the room changes. Until it is there, the body is a plain shape. */
function Body({ design, scale, ratio }: { design: PhoneDesign; scale: number; ratio: number }) {
  const company = useGame((s) => s.company);
  const holder = useRef<HTMLDivElement>(null);
  const sharp = Math.min(24, Math.ceil(scale * ratio));
  useEffect(() => {
    let gone = false;
    void portraitOf(design, company, sharp).then((picture) => {
      if (!gone) holder.current?.replaceChildren(picture);
    });
    return () => {
      gone = true;
    };
  }, [design, company, sharp]);
  return (
    <div
      ref={holder}
      className="held-body"
      style={
        {
          '--shell': design.frame.colour,
          '--round': `${design.body.radius * scale}px`,
          '--edge': `${AROUND * scale}px`,
        } as React.CSSProperties
      }
    />
  );
}
