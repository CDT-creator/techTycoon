import {
  type PointerEvent,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { buzz } from '../../../app/buzz';
import { appRoom, boxOf, isLying, point, type Size, useAppSize } from '../../../app/turn';
import { sound } from '../../../audio';
import { edgeLayout, type FrontKey } from '../../../design/layout';
import type { PhoneDesign } from '../../../design/types';
import { useGame } from '../../../state/store';
import type { AppId, Report } from './apps';
import { type Feel, feelOf } from './feel';
import './held.css';
import { Machine } from './machine';
import { AROUND, portraitOf } from './portrait';
import {
  dotIn,
  holeOf,
  homeKeys,
  letterKeys,
  type Pixels,
  pixelsOf,
  type Standing,
  standIn,
  upright,
} from './stand';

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
  const sideways = size.width > size.height;
  const [free, setFree] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const { width, height } = boxOf(room.current!);
    setFree({ width, height });
  }, [size]);
  const feel = useMemo(() => feelOf(design), [design]);
  const ratio = (devicePixelRatio || 1) * appRoom().scale;
  /** It lies down with the player's own phone, as long as what runs on it can. */
  const lies = machine.current?.lies ?? false;
  const stands = useMemo(
    () =>
      free.height ? standIn(design, feel.across, { ...(lies ? over(free) : free), ratio }) : null,
    [design, feel, free, lies, ratio],
  );
  // The phone keeps the pixels it was picked up with, enough for the largest it may get when the player's own phone
  // is turned. Whatever runs on it goes on when that happens, or when the browser hides its bars.
  const [lit, setLit] = useState<{ design: PhoneDesign; pixels: Pixels; sharp: number } | null>(
    null,
  );
  if (free.height && lit?.design !== design) {
    const largest = [free, over(isLying(size) ? size : free)]
      .map((r) => standIn(design, feel.across, { ...r, ratio }))
      .reduce((a, b) => (b.scale > a.scale ? b : a));
    setLit({
      design,
      pixels: pixelsOf(design, feel.across, largest, ratio),
      sharp: Math.min(24, Math.ceil(largest.scale * ratio)),
    });
  }
  const pixels = lit?.pixels;

  useEffect(() => {
    if (!pixels) return undefined;
    const held = new Machine(canvas.current!, design, feel);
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
  // After the one above, so that a new machine knows it as well.
  useEffect(() => machine.current?.turn(sideways), [sideways, pixels, machine]);

  const send = (kind: 'down' | 'move' | 'up') => (e: PointerEvent<HTMLCanvasElement>) => {
    if (kind === 'move' && !e.buttons) return;
    if (kind === 'down') e.currentTarget.setPointerCapture(e.pointerId);
    const box = boxOf(e.currentTarget);
    const at = point(e);
    machine.current?.touch(kind, (at.x - box.left) / box.width, (at.y - box.top) / box.height);
  };
  const dot = stands && pixels ? dotIn(stands, pixels, ratio) : 0;
  const keyStyle = (key: FrontKey) => ({
    ...inBody(upright(key, stands!.scale), stands!.body),
    borderRadius: key.radius * stands!.scale,
  });
  return (
    <div ref={room} className="held-room">
      {stands && lit && pixels && (
        <div
          className="held"
          data-lies={lies || undefined}
          style={{ width: stands.body.width, height: stands.body.height }}
        >
          <Body design={design} scale={stands.scale} sharp={lit.sharp} />
          <div
            className="held-screen"
            style={{ ...inBody(stands.screen, stands.body), borderRadius: stands.screen.radius }}
          >
            <canvas
              ref={canvas}
              width={pixels.across}
              height={pixels.along}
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
          <Hole design={design} body={stands.body} />
          {homeKeys(design).map((key) => (
            <button
              key={key.kind}
              type="button"
              className="held-key"
              aria-label="The key that leads home"
              style={keyStyle(key)}
              onClick={() => {
                buzz('key');
                machine.current?.home();
              }}
            />
          ))}
          {letterKeys(design).map((key) => (
            <button
              key={key.cap ?? 'space'}
              type="button"
              className="held-key held-letter"
              aria-label={key.cap ?? 'Space'}
              style={keyStyle(key)}
              onPointerDown={() => {
                buzz('key');
                machine.current?.type(key.cap ?? ' ');
              }}
            />
          ))}
          <button
            type="button"
            className="held-key"
            aria-label="The power key"
            style={powerKey(design, stands)}
            onClick={() => {
              sound('lock');
              buzz('key');
              machine.current?.power();
            }}
          />
        </div>
      )}
    </div>
  );
}
/** The same room for somebody who has turned it. */
const over = ({ width, height }: Size): Size => ({ width: height, height: width });

interface Place {
  left: number;
  top: number;
  width: number;
  height: number;
}
/** From the middle of the phone to the corner of its picture. */
const inBody = ({ left, top, width, height }: Place, body: Size) => ({
  left: left + body.width / 2,
  top: top + body.height / 2,
  width,
  height,
});

/** The power key is on the right side of a phone. */
function powerKey(design: PhoneDesign, { scale, body }: Standing) {
  const key = edgeLayout(design).parts.find((p) => p.kind === 'power');
  if (!key) return { display: 'none' };
  const { at, length } = key;
  const [x, y] = [(design.body.width / 2) * scale, -(at + length / 2) * scale];
  return inBody({ left: x - scale, top: y, width: 2.6 * scale, height: length * scale }, body);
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

function Hole({ design, body }: { design: PhoneDesign; body: Size }) {
  const path = holeOf(design);
  if (!path) return null;
  const { width, height } = design.body;
  return (
    <svg
      className="held-hole"
      viewBox={`${-width / 2 - AROUND} ${-height / 2 - AROUND} ${width + 2 * AROUND} ${height + 2 * AROUND}`}
      style={body}
      aria-hidden
    >
      <path d={path} />
    </svg>
  );
}

/** The photograph. Until it is there, the body is a plain shape. */
function Body({ design, scale, sharp }: { design: PhoneDesign; scale: number; sharp: number }) {
  const company = useGame((s) => s.company);
  const holder = useRef<HTMLDivElement>(null);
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
