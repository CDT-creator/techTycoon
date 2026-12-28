import { memo, useId } from 'react';
import {
  bodyPath,
  boxPath,
  cutoutPath,
  frameLip,
  type FrontKey,
  frontLayout,
} from '../../../design/layout';
import type { Cutout, FrontButton, Hex, Unlock, Wallpaper } from '../../../design/types';
import { paintWallpaper } from '../../../three/phone/screen';
import { onColour } from '../../kit';
import { Finger, LIT } from './finger';
import { lockScreenUrl, useYearOnBench } from './lockScreen';
import { blank } from './painted';
import { type Parts, REST, whole } from './whole';

const papers = new Map<string, string>();
/** A small copy of the wallpaper alone, for a phone that somebody is opening. */
function paperUrl(wallpaper: Wallpaper, colour: Hex): string {
  const key = wallpaper + colour;
  let url = papers.get(key);
  if (!url) {
    const c = blank(150, 320);
    paintWallpaper(c, 150, 320, wallpaper, colour);
    papers.set(key, (url = c.canvas.toDataURL('image/jpeg', 0.86)));
    if (papers.size > 12) papers.delete(papers.keys().next().value!);
  }
  return url;
}

interface FrontProps extends Parts<'body' | 'display' | 'front'> {
  frame: Hex;
  unlock?: Unlock;
  crop?: 'top' | 'bottom' | 'whole';
  aspect?: number;
  /** Show the front as it would be with one of these instead. */
  cutout?: Cutout;
  button?: FrontButton;
  bezelBottom?: number;
  /** Something to point out: the diagonal, a keypad, a finger or a face. */
  mark?: 'diagonal' | 'code' | 'finger' | 'face' | 'both';
}

/** The front of this phone, or its upper or lower end. */
export const FrontPicture = memo(function FrontPicture({
  body,
  front,
  frame,
  crop = 'top',
  aspect = 1.15,
  unlock = 'pin',
  mark,
  ...p
}: FrontProps) {
  const id = useId();
  const year = useYearOnBench();
  const display = {
    ...p.display,
    cutout: p.cutout ?? p.display.cutout,
    bezelBottom: p.bezelBottom ?? p.display.bezelBottom,
  };
  const design = whole({
    body,
    display,
    front: { ...front, button: p.button ?? front.button },
    inside: { ...REST.inside, unlock },
    year,
  });
  const layout = frontLayout(design);
  const { screen } = layout;
  const lip = frameLip(design);
  const { width, height, radius } = body;
  const pane = {
    x: 0,
    y: 0,
    width: width - 2 * lip,
    height: height - 2 * lip,
    radius: Math.max(0, radius - lip),
  };
  const w = crop === 'whole' ? width + 6 : width + 8;
  const h = crop === 'whole' ? height + 6 : w / aspect;
  const y = crop === 'bottom' ? height / 2 + 3 - h : -height / 2 - 3;
  const ink = onColour(front.colour);
  return (
    <svg
      viewBox={`${-w / 2} ${y} ${w} ${h}`}
      preserveAspectRatio={
        crop === 'whole' ? 'xMidYMid' : crop === 'top' ? 'xMidYMin slice' : 'xMidYMax slice'
      }
      aria-hidden
    >
      <defs>
        <clipPath id={id}>
          <path d={boxPath(screen)} />
        </clipPath>
      </defs>
      <path d={bodyPath(design)} fill={frame} stroke="#00000030" strokeWidth="0.4" />
      <path d={boxPath(pane)} fill={front.colour} />
      <g clipPath={`url(#${id})`}>
        <image
          href={mark ? paperUrl(display.wallpaper, display.wallpaperColour) : lockScreenUrl(design)}
          x={screen.x - screen.width / 2}
          y={-screen.y - screen.height / 2}
          width={screen.width}
          height={screen.height}
          preserveAspectRatio="xMidYMid slice"
        />
        <path d={cutoutPath(design)} fill="#050507" />
      </g>
      {layout.earpiece && (
        <path
          d={boxPath(layout.earpiece)}
          fill="#26272c"
          stroke={ink}
          strokeOpacity="0.25"
          strokeWidth="0.2"
        />
      )}
      {layout.sensors.map((s, i) => (
        <circle key={i} cx={s.x} cy={-s.y} r={s.r} fill="#1a1b26" />
      ))}
      {layout.selfie && (
        <g
          transform={`translate(${layout.selfie.x} ${-layout.selfie.y}) scale(${layout.selfie.r})`}
          opacity={display.cutout === 'under' ? 0.45 : 1}
        >
          <circle r="1" fill="#08080c" />
          <circle r="0.62" fill="#22406c" />
          <circle cx="-0.2" cy="-0.22" r="0.18" fill="#a9cbff" />
        </g>
      )}
      {layout.light && (
        <circle cx={layout.light.x} cy={-layout.light.y} r={layout.light.r} fill="#58cf90" />
      )}
      {layout.keys.map((k) => (
        <Key
          key={`${k.kind}${k.cap ?? ''}`}
          k={k}
          ink={ink}
          colour={front.colour}
          finger={mark === 'finger'}
        />
      ))}
      {mark && (
        <FrontMark
          mark={mark}
          screen={screen}
          home={layout.keys.some((k) => k.kind === 'home' || k.kind === 'pill')}
        />
      )}
    </svg>
  );
});

type Rect = { x: number; y: number; width: number; height: number; radius: number };

function FrontMark({
  mark,
  screen,
  home,
}: {
  mark: NonNullable<FrontProps['mark']>;
  screen: Rect;
  home: boolean;
}) {
  const [left, top] = [screen.x - screen.width / 2, -screen.y - screen.height / 2];
  const [right, low] = [left + screen.width, top + screen.height];
  if (mark === 'diagonal')
    return (
      <g stroke="#fff" strokeWidth="1.6" strokeLinecap="round" fill="none">
        <path d={`M${left + 7} ${low - 7}L${right - 7} ${top + 7}`} strokeDasharray="0.1 4.2" />
        <path
          d={`M${left + 5} ${low - 13}V${low - 5}H${left + 13}M${right - 5} ${top + 13}V${top + 5}H${right - 13}`}
        />
      </g>
    );
  if (mark === 'code')
    return (
      <g fill="#ffffff" fillOpacity="0.88">
        {Array.from({ length: 12 }, (_, i) => (
          <circle
            key={i}
            cx={((i % 3) - 1) * 13}
            cy={low - 41 + Math.floor(i / 3) * 11}
            r="4.1"
            opacity={i === 9 || i === 11 ? 0 : 1}
          />
        ))}
      </g>
    );
  const face = mark === 'face' || mark === 'both';
  return (
    <>
      {!home && mark === 'both' && <Finger x={18} y={top + 30} size={2.3} />}
      {!home && mark === 'finger' && (
        <g>
          <circle cx="0" cy={low - 22} r="9" fill="#fff" fillOpacity="0.16" />
          <Finger x={0} y={low - 22} size={1.5} />
        </g>
      )}
      {face && (
        <g
          transform={`translate(${mark === 'both' ? -15 : 0} ${top + 30})`}
          fill="none"
          stroke={LIT}
          strokeWidth="1.3"
          strokeLinecap="round"
        >
          <path d="M-13-7V-10A3 3 0 0 1-10-13H-7M7-13H10A3 3 0 0 1 13-10V-7M13 7V10A3 3 0 0 1 10 13H7M-7 13H-10A3 3 0 0 1-13 10V7" />
          <path d="M-4.6-4V-2M4.6-4V-2M0-3.4V1.4H-1.4M-4.6 5.4C-2 7.8 2 7.8 4.6 5.4" />
        </g>
      )}
    </>
  );
}

/** A key with its letter. The space bar has none. */
function LetterKey({ k, ink, colour }: { k: FrontKey; ink: Hex; colour: Hex }) {
  return (
    <g>
      <path d={boxPath(k)} fill={colour} stroke={ink} strokeOpacity="0.45" strokeWidth="0.25" />
      <text
        x={k.x}
        y={-k.y + k.height * 0.24}
        textAnchor="middle"
        fontSize={Math.min(k.height, k.width) * 0.66}
        fontWeight="600"
        fill={ink}
      >
        {k.cap}
      </text>
    </g>
  );
}

/** A ring that rocks four ways, round a key of bare metal. */
function ArrowRing({ k, ink, colour }: { k: FrontKey; ink: Hex; colour: Hex }) {
  const r = k.width / 2;
  return (
    <g transform={`translate(${k.x} ${-k.y})`}>
      <circle r={r} fill={colour} stroke={ink} strokeOpacity="0.45" strokeWidth="0.35" />
      <circle r={r * 0.44} fill="#c9ccd2" stroke={ink} strokeOpacity="0.4" strokeWidth="0.3" />
      {[0, 90, 180, 270].map((turn) => (
        <path
          key={turn}
          transform={`rotate(${turn})`}
          d={`M${-r * 0.13} ${-r * 0.68}L0 ${-r * 0.8}L${r * 0.13} ${-r * 0.68}`}
          fill="none"
          stroke={ink}
          strokeWidth="0.45"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </g>
  );
}

function Key({ k, ink, colour, finger }: { k: FrontKey; ink: Hex; colour: Hex; finger: boolean }) {
  if (k.kind === 'letter') return <LetterKey {...{ k, ink, colour }} />;
  if (k.kind === 'arrows') return <ArrowRing {...{ k, ink, colour }} />;
  const [x, y, s] = [k.x, -k.y, Math.min(k.width, k.height)];
  const line = {
    fill: 'none',
    stroke: ink,
    strokeWidth: s * 0.08,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  } as const;
  if (k.kind.startsWith('touch'))
    return (
      <g
        transform={`translate(${x} ${y}) scale(${s / 10})`}
        {...line}
        strokeWidth="1.1"
        opacity="0.85"
      >
        {k.kind === 'touchBack' && <path d="M1.4-3.4-2.4 0 1.4 3.4" />}
        {k.kind === 'touchHome' && <path d="M-4 0 0-3.6 4 0M-2.6-1V3.6H2.6V-1" />}
        {k.kind === 'touchMenu' && <path d="M-3.6-2.8H3.6M-3.6 0H3.6M-3.6 2.8H3.6" />}
      </g>
    );
  const body = (
    <path d={boxPath(k)} fill={colour} stroke={ink} strokeOpacity="0.4" strokeWidth="0.35" />
  );
  if (k.kind === 'home' || k.kind === 'pill')
    return (
      <g>
        {body}
        <path
          d={boxPath({ ...k, width: k.width * 0.86, height: k.height * 0.8, radius: s * 0.4 })}
          fill={ink}
          fillOpacity="0.08"
        />
        {finger ? (
          <Finger x={x} y={y} size={s / 13} colour={ink} />
        ) : (
          k.kind === 'home' && (
            <rect
              x={x - s * 0.17}
              y={y - s * 0.17}
              width={s * 0.34}
              height={s * 0.34}
              rx={s * 0.09}
              {...line}
              strokeWidth="0.5"
            />
          )
        )}
      </g>
    );
  if (k.kind === 'ball')
    return (
      <g>
        {body}
        <circle cx={x} cy={y} r={s * 0.36} fill="#c9ccd2" />
        <circle cx={x - s * 0.1} cy={y - s * 0.12} r={s * 0.13} fill="#fff" />
      </g>
    );
  const tone = { call: '#3fbf5f', end: '#e8483f' }[k.kind as 'call'] ?? ink;
  return (
    <g>
      {body}
      <rect
        x={x - k.width * 0.22}
        y={y - 0.45}
        width={k.width * 0.44}
        height="0.9"
        rx="0.45"
        fill={tone}
      />
    </g>
  );
}
