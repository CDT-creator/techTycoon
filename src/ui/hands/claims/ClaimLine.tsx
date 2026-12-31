import { Trash2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { type ClaimCard, claimDial } from '../../../business';
import { claimFigure } from '../../../design/claims';
import type { PhoneDesign } from '../../../design/types';
import { IconButton, Slider } from '../../kit';
import { reveal } from '../../kit/shared';
import { objects } from '../../lab/objects';
import { percent } from './gains';
import { KIND_WORDS, knownText, PROOF_WORDS } from './words';

interface ClaimLineProps {
  line: ClaimCard;
  design: PhoneDesign;
  /** What it adds to the buyers. */
  gain: number;
  open: boolean;
  frozen: boolean;
  onOpen(): void;
  onSet(value: number): void;
  onRemove(): void;
}

/** One line: what it says, how it stands, and once it is open the dial beside what has been seen. */
export function ClaimLine(p: ClaimLineProps) {
  const { line, design, gain, open, frozen, onOpen, onSet, onRemove } = p;
  const { kind, value, figure, proof, known } = line;
  const root = useRef<HTMLElement>(null);
  // It opens downwards, and there is little room below.
  useEffect(() => {
    if (open) reveal(root.current!, true);
  }, [open]);
  const { name, picture } = KIND_WORDS[kind];
  const write = (n: number) => claimFigure({ kind, value: n });
  return (
    <article ref={root} className="claim" data-proof={proof} data-open={open || undefined}>
      <div className="claim-head">
        <button type="button" className="claim-top" aria-expanded={open} onClick={onOpen}>
          <img src={objects[picture]} alt="" />
          <span>
            <b>“{line.line}”</b>
            <small>{PROOF_WORDS[proof]}</small>
          </span>
          <em className="figure">+{percent(gain)}</em>
        </button>
        {open && !frozen && (
          <IconButton
            label={`Take it off: ${line.line}`}
            icon={Trash2}
            word="Off"
            onClick={onRemove}
          />
        )}
      </div>
      {open && (
        <div className="claim-open">
          <p>
            On the box <b className="figure">{figure}</b>, seen of the phone{' '}
            <b className="figure" data-proof={proof}>
              {knownText(known, write)}
            </b>
          </p>
          {!frozen && (
            <Slider
              label={name}
              value={value}
              {...claimDial(kind, design.year)}
              format={write}
              onChange={onSet}
            />
          )}
        </div>
      )}
    </article>
  );
}
