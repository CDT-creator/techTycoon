import type { ReactNode } from 'react';
import type { PaperId } from '../../business';

/** The marks of the four papers, each drawn in one colour and a line of the paper it stands on. */
const MARKS: Record<PaperId, ReactNode> = {
  // A pocket with its seam, and a phone looking out of it.
  carry: (
    <>
      <path d="M15 21V8.5A3.5 3.5 0 0 1 18.5 5h8A3.5 3.5 0 0 1 30 8.5V21Z" opacity=".55" />
      <path d="M5 17h34v11c0 7-7.500 12-17 14C12.500 40 5 35 5 28Z" />
      <path
        className="paper-line"
        d="M9 22.500h26M9 26c.5 5.500 6 9.500 13 11.500 7-2 12.500-6 13-11.500"
        strokeDasharray="3 2.600"
      />
    </>
  ),
  // Four strokes and one across: the oldest sum there is.
  tally: (
    <path
      className="paper-stroke"
      d="M8 7.500 7 36.500M17.500 7l-.5 30M27 7.500l.5 29.500M36.500 7 37 36.500M3 31.500 41.500 12"
    />
  ),
  // A nut out of the vice, with the number of the bench.
  bench: (
    <>
      <path d="M12.500 4h19L42 22 31.500 40h-19L2 22Z" />
      <path
        className="paper-line"
        d="M28 19.500a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm0 0c0 6.500-2.500 10-8 12"
        strokeWidth="4"
      />
    </>
  ),
  // A box that has just been opened. The lid is still in the air.
  lid: (
    <>
      <path d="M6 21h32v19H6Z" />
      <path d="m3.500 11.500 35-7.800 1.600 7.200-35 7.800Z" />
      <path className="paper-line" d="M14 21v19" strokeWidth="2" />
    </>
  ),
};

/** The mark at the head of a paper, in the colour of its print. */
export const PaperMark = ({ id }: { id: PaperId }) => (
  <svg className="paper-mark" viewBox="0 0 44 44" fill="currentColor" aria-hidden>
    {MARKS[id]}
  </svg>
);
