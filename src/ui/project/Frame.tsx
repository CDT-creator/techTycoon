import { ArrowLeft } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { sound } from '../../audio';
import type { Job, StopId } from '../../business';
import { useGame } from '../../state/store';
import { IconButton } from '../kit';
import { focusIfLost } from '../kit/shared';
import { useRoom } from '../lab/Backroom';
import '../lab/lab.css';
import { objects } from '../lab/objects';
import type { RoomId } from '../lab/rooms';
import { NotSaved } from '../saves';
import type { Figure } from './figures';
import './frame.css';
import { Road } from './Road';
import { StoryPanel } from './Story';
import { useAir } from './useAir';

const ROOMS: Record<StopId, RoomId> = {
  prototype: 'garage',
  lab: 'testlab',
  sample: 'factory',
  price: 'shop',
  plan: 'warehouse',
};

export interface StopFrameProps {
  stop: StopId;
  job: Job;
  /** The question, in a few words. */
  title: string;
  /** One plain line under it. */
  lead?: ReactNode;
  /** Beside the title, such as a small key. */
  aside?: ReactNode;
  /** The column between the road and the phone. */
  figures?: readonly Figure[];
  /** Days the answer that is shown moves the launch. */
  days?: number;
  /** Lies over the stage, for tags and marks. Fingers go through it, except on its buttons. */
  over?: ReactNode;
  /** Stays at the foot of the panel, whatever is scrolled. */
  foot?: ReactNode;
  /** More room for the question, and less for the phone. */
  wide?: boolean;
  /** The phone is seen from so close that it keeps clear of the name and the day. */
  close?: boolean;
  room?: RoomId;
  children?: ReactNode;
}

/**
 * The frame of every stop: the road to the launch, what the phone is and costs, the phone itself in the light, and
 * one question on the dark side of the room.
 */
export function StopFrame(p: StopFrameProps) {
  const { stop, job, title, lead, aside, figures = [], days = 0, wide = false, close = false } = p;
  const { business, project, design } = job;
  useRoom(p.room ?? ROOMS[stop]);
  const root = useRef<HTMLDivElement>(null);
  useAir(root, `${wide} ${close} ${figures.length > 0}`);
  const [asked, setAsked] = useState<string | null>(null);
  const story = figures.find((f) => f.id === asked)?.story?.();
  // The button that led here has gone with the last question, so keys go on from the new one.
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => focusIfLost(heading.current!), [title]);
  return (
    <div
      ref={root}
      className="lab stop"
      data-stop={stop}
      data-wide={wide || undefined}
      data-close={close || undefined}
    >
      <Road job={job} stop={stop} days={days} />
      <header className="lab-bar">
        <IconButton label="Back to the garage" icon={ArrowLeft} word="Back" onClick={leave} />
        <div>
          <h1 title={design.name} dir="auto" data-long={design.name.length > 9 || undefined}>
            {design.name}
          </h1>
          <p className="figure">
            Day {business.day - project.began}
            <small> of {project.stops.launch - project.began}</small>
          </p>
        </div>
      </header>
      {figures.length > 0 && <Figures list={figures} onOpen={setAsked} />}
      <div className="stop-air" />
      {p.over && <div className="stop-over">{p.over}</div>}
      <NotSaved className="lab-lost" />
      <section className="lab-side stop-side" aria-labelledby="stop-title" data-clear>
        <header className="stop-top">
          <h2 id="stop-title" ref={heading}>
            {title}
          </h2>
          {aside}
          {lead && <p>{lead}</p>}
        </header>
        <div className="lab-side-body stop-body">{p.children}</div>
        {p.foot && <footer className="stop-foot">{p.foot}</footer>}
      </section>
      {story && <StoryPanel story={story} onClose={() => setAsked(null)} />}
    </div>
  );
}

const leave = () => {
  sound('close');
  useGame.getState().back();
};

function Figures({ list, onOpen }: { list: readonly Figure[]; onOpen(id: string): void }) {
  // For ears, what the answer in hand does: "launch day +6 days, thick +0.3 mm".
  const said = list.flatMap((f) => (f.change ? `${f.label} ${f.change}` : [])).join(', ');
  return (
    <ul className="lab-readouts stop-figures" aria-label="What it comes to">
      <li className="visually-hidden" aria-live="polite">
        {said}
      </li>
      {list.map((f) => (
        <li key={f.id} data-over={f.over || undefined}>
          <button
            type="button"
            data-figure={f.id}
            disabled={!f.story}
            onClick={() => {
              sound('tap');
              onOpen(f.id);
            }}
          >
            <img src={objects[f.picture]} alt="" />
            <span>
              <b className="figure">
                {f.text}
                {f.unit && <small> {f.unit}</small>}
              </b>
              <i>{f.label}</i>
            </span>
            {f.change && (
              <em key={f.change} className="figure" data-tone={f.tone}>
                {f.change}
              </em>
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}
