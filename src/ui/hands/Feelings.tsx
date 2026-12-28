import { useState } from 'react';
import { sound } from '../../audio';
import { factsOf } from '../../design/worked';
import type { PhoneDesign } from '../../design/types';
import { Dialog } from '../kit';
import { degreesAt } from './hold/feel';
import type { Machine } from './hold/machine';

interface Feeling {
  id: string;
  figure: string;
  unit?: string;
  label: string;
  warm?: boolean;
  why: string[];
}

/** What is felt, in figures, beside the phone: each explained by a tap with the parts that make it so. */
function feelingsOf(design: PhoneDesign, machine: Machine): Feeling[] {
  const { feel, warmth, worked, frames } = machine;
  const f = factsOf(design);
  const degrees = Math.round(degreesAt(warmth, feel.heat));
  const minutes = Math.round(worked);
  const slowed = frames < (worked && machine.at === 'game' ? feel.gameFrames : feel.frames);
  return [
    {
      id: 'frames',
      figure: `${frames}`,
      label: 'pictures a second',
      why: [
        `The screen could show ${design.display.refresh} pictures a second. The ${f.chip.name} draws ${feel.frames} of the menus and ${feel.gameFrames} of a game.`,
        slowed
          ? 'It is warm now, and slower than it began.'
          : f.heat.held < 0.99
            ? `After a long game it keeps ${Math.round(f.heat.held * 100)}% of that.`
            : 'It keeps that up for as long as you like.',
      ],
    },
    {
      id: 'delay',
      figure: `${feel.delay}`,
      unit: 'ms',
      label: 'until it answers',
      why: [
        `So long after your finger the first picture knows of it. The layer that feels a finger takes some of that, and two pictures at ${feel.frames} a second take the rest.`,
        feel.delay > 100
          ? 'You can see your finger run ahead.'
          : feel.delay > 50
            ? 'Quick eyes notice it when they drag something.'
            : 'It sticks to the finger.',
      ],
    },
    {
      id: 'warm',
      figure: `${degrees}`,
      unit: '°C',
      label: minutes ? `after ${minutes} min` : 'at the back',
      warm: degrees >= 38,
      why: [
        `The ${f.chip.name} and the radio make up to ${f.load.toFixed(1)}\u00a0W of heat, and this body gets rid of ${f.carry.toFixed(1)}\u00a0W. In a long game that ends at ${f.heat.skin.toFixed(0)}\u00a0°C.`,
        'While a game runs, a second here is as long as 24 seconds. Nobody wants to wait for the heat.',
      ],
    },
    {
      id: 'dots',
      figure: `${feel.across}`,
      label: 'lines on its screen',
      why: [
        `${feel.along.toLocaleString('en-GB')} dots along and ${feel.across.toLocaleString('en-GB')} across, ${Math.round(f.screen.ppi)} to the inch. No more than that are drawn here.`,
        f.panel.kind === 'lcd'
          ? `The ${f.panel.name} has a lamp behind it, so its black is a dark grey.`
          : `The ${f.panel.name} makes its own light, dot by dot, so black is black.`,
      ],
    },
  ];
}

export function Feelings({ design, machine }: { design: PhoneDesign; machine: Machine }) {
  const [open, setOpen] = useState<string | null>(null);
  const list = feelingsOf(design, machine);
  const told = list.find((f) => f.id === open);
  return (
    <>
      <ul className="hands-feel" aria-label="What it feels like">
        {list.map((f) => (
          <li key={f.id}>
            <button
              type="button"
              data-warm={f.warm || undefined}
              onClick={() => {
                sound('tap');
                setOpen(f.id);
              }}
            >
              <b className="figure">
                {f.figure}
                {f.unit && <small> {f.unit}</small>}
              </b>
              <i>{f.label}</i>
            </button>
          </li>
        ))}
      </ul>
      {told && (
        <Dialog
          open
          title={`${told.figure}${told.unit ? `\u00a0${told.unit}` : ''} ${told.label}`}
          onClose={() => setOpen(null)}
        >
          {told.why.map((line) => (
            <p key={line} className="hands-why">
              {line}
            </p>
          ))}
        </Dialog>
      )}
    </>
  );
}
