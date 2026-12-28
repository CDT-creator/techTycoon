import { ArrowLeft, FlaskConical, Undo2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useBack } from '../../../app/back';
import { useStudio, useSubject } from '../../../app/studio';
import { sound } from '../../../audio';
import {
  called,
  type ClaimCard,
  claimCards,
  claimDial,
  claimKinds,
  firstValue,
  freedomOf,
  gainOf,
  gainOfOne,
  jobOf,
  knownOf,
  mayClaim,
  MOST_CLAIMS,
  outlookOf,
  rigOpen,
  whyFrozen,
} from '../../../business';
import type { Claim, ClaimKind, PhoneDesign } from '../../../design/types';
import { claimFigure } from '../../../design/claims';
import { useGame } from '../../../state/store';
import { useBoxModel } from '../../box/useBoxModel';
import { Button, IconButton, Slider, toast } from '../../kit';
import { useRoom } from '../../lab/Backroom';
import '../../lab/lab.css';
import { objects } from '../../lab/objects';
import { useAir } from '../useAir';
import './claims.css';
import { KIND_WORDS, knownText, PROOF_WORDS } from './words';

const KINDS = Object.keys(claimKinds) as ClaimKind[];
const percent = (gain: number) => `${(gain * 100).toFixed(1)}%`;
const count = (n: number) => Math.round(n).toLocaleString('en-GB');

/** The desk where the lines on the box are written: each beside what somebody has seen of the phone. */
export function ClaimsDesk({ design, onDone }: { design: PhoneDesign; onDone(): void }) {
  useRoom('box');
  useBack(onDone);
  const company = useGame((s) => s.company);
  const business = useGame((s) => s.business);
  const designs = useGame((s) => s.designs);
  const changed = useGame((s) => s.past.length > 0);
  const model = useBoxModel(design, company);
  useSubject(model);
  const { studio } = useStudio();
  useEffect(() => {
    if (model) studio?.look(model.viewOf('lid'));
  }, [studio, model]);
  const root = useAir();

  const lines = claimCards(design, business);
  const [open, setOpen] = useState<ClaimKind | null>(lines[0]?.kind ?? null);
  const job = useMemo(() => jobOf(business, designs), [business, designs]);
  const mine =
    job?.design.id === design.id && job.project.rounds > 0 && !job.project.order ? job : null;
  const outlook = useMemo(() => mine && outlookOf(mine), [mine]);
  const phones = outlook?.phones(outlook.fair.price, 'medium');
  const frozen = freedomOf(design, business) === 'none' ? whyFrozen(design, business) : '';

  /** `step` names what undo takes back in one go: a line that came or went, or one ride on a dial. */
  const write = (claims: Claim[], step: string, note: string) =>
    useGame
      .getState()
      .edit(design.id, (d) => ({ ...d, box: { ...d.box, claims } }), `claim-${step}`, note);
  const plain = lines.map(({ kind, value }) => ({ kind, value }));
  const add = (kind: ClaimKind) => {
    if (lines.length >= MOST_CLAIMS) {
      sound('error');
      return toast({ text: 'Three lines are as many as anybody reads. Take one off first.' });
    }
    sound('pick');
    const known = business ? knownOf(kind, design, business).held : undefined;
    const value = firstValue(kind, design.year, known);
    write([...plain, { kind, value }], `new-${kind}`, `Wrote a claim on the box of ${design.name}`);
    setOpen(kind);
  };
  const remove = (kind: ClaimKind) => {
    sound('undo');
    write(
      plain.filter((c) => c.kind !== kind),
      `off-${kind}`,
      `Took a claim off the box of ${design.name}`,
    );
  };
  const set = (kind: ClaimKind, value: number) =>
    write(
      plain.map((c) => (c.kind === kind ? { kind, value } : c)),
      kind,
      `Wrote a claim on the box of ${design.name}`,
    );

  const gain = gainOf(design, design.aim);
  const uneasy = lines.some((l) => l.proof !== 'proved');
  return (
    <div className="lab claims" ref={root}>
      <header className="lab-bar">
        <IconButton label="Back" icon={ArrowLeft} word="Back" onClick={onDone} />
        <div>
          <h1 dir="auto">{design.name}</h1>
          <p className="figure">Its box</p>
        </div>
      </header>
      <ul className="claims-sums" aria-label="What the lines come to">
        <li>
          <img src={objects.fans} alt="" />
          <span>
            <b className="figure">+{percent(gain)}</b>
            <i>more {called(design.aim)} pick it up</i>
          </span>
        </li>
        {phones && (
          <li data-uneasy={uneasy || undefined}>
            <img src={objects.forecast} alt="" />
            <span>
              <b className="figure">
                {count(phones.low)} to {count(phones.high)}
              </b>
              <i>
                {uneasy ? 'phones, if nobody tries it, or somebody does' : 'phones in the forecast'}
              </i>
            </span>
          </li>
        )}
      </ul>
      <div className="lab-air" />
      <section className="lab-side" aria-labelledby="claims-title" data-clear>
        <header className="tries-top">
          <h2 id="claims-title">What the box claims</h2>
          {changed && !frozen && (
            <IconButton
              label="Undo the last change"
              icon={Undo2}
              word="Undo"
              onClick={() => {
                sound('undo');
                useGame.getState().undo();
              }}
            />
          )}
          <p>{frozen || 'Three lines at most. Somebody out there has a tape measure.'}</p>
        </header>
        <div className="lab-side-body claims-body">
          {KINDS.filter((kind) => mayClaim(kind, design)).map((kind) => {
            const line = lines.find((l) => l.kind === kind);
            return line ? (
              <Line
                key={kind}
                {...{ line, design }}
                open={open === kind}
                frozen={!!frozen}
                onOpen={() => {
                  sound('tap');
                  setOpen(open === kind ? null : kind);
                }}
                onSet={(value) => set(kind, value)}
                onRemove={() => remove(kind)}
              />
            ) : (
              !frozen && (
                <button key={kind} type="button" className="claim-add" onClick={() => add(kind)}>
                  <img src={objects[KIND_WORDS[kind].picture]} alt="" />
                  <span>
                    <b>{KIND_WORDS[kind].name}</b>
                    <small>{KIND_WORDS[kind].asks}</small>
                  </span>
                  <em>Write it</em>
                </button>
              )
            );
          })}
        </div>
        <footer className="tries-foot">
          {rigOpen(business?.project) && business?.project?.design === design.id && (
            <Button
              icon={FlaskConical}
              onClick={() => {
                sound('open');
                useGame.getState().go({ name: 'hands', id: design.id });
              }}
            >
              Try it on the rig
            </Button>
          )}
          <Button
            kind="primary"
            onClick={() => {
              sound('close');
              onDone();
            }}
          >
            {lines.length ? 'Print it' : 'Leave it plain'}
          </Button>
        </footer>
      </section>
    </div>
  );
}

interface LineProps {
  line: ClaimCard;
  design: PhoneDesign;
  open: boolean;
  frozen: boolean;
  onOpen(): void;
  onSet(value: number): void;
  onRemove(): void;
}
/** One line: what it says, what has been seen beside it, and the dial. */
function Line({ line, design, open, frozen, onOpen, onSet, onRemove }: LineProps) {
  const { kind, value, figure, proof, known } = line;
  const dial = claimDial(kind, design.year);
  const { name, picture } = KIND_WORDS[kind];
  return (
    <article className="claim" data-proof={proof} data-open={open || undefined}>
      <button type="button" className="claim-top" aria-expanded={open} onClick={onOpen}>
        <img src={objects[picture]} alt="" />
        <span>
          <b>“{line.line}”</b>
          <small>{PROOF_WORDS[proof]}</small>
        </span>
        <em className="figure">+{percent(gainOfOne(line, design.aim, design.year))}</em>
      </button>
      {open && (
        <div className="claim-open">
          <dl>
            <div>
              <dt>On the box</dt>
              <dd className="figure">{figure}</dd>
            </div>
            <div data-proof={proof}>
              <dt>Seen of the phone</dt>
              <dd className="figure">{knownText(known, (n) => claimFigure({ kind, value: n }))}</dd>
            </div>
          </dl>
          {!frozen && (
            <>
              <Slider
                label={name}
                value={value}
                {...dial}
                format={(n) => claimFigure({ kind, value: n })}
                onChange={onSet}
              />
              <Button size="s" onClick={onRemove}>
                Take this line off
              </Button>
            </>
          )}
        </div>
      )}
    </article>
  );
}
