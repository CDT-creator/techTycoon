import { ArrowLeft, FlaskConical, Undo2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useBack } from '../../../app/back';
import { useStudio, useSubject } from '../../../app/studio';
import { sound } from '../../../audio';
import {
  claimCards,
  claimKinds,
  firstValue,
  freedomOf,
  knownOf,
  mayClaim,
  MOST_CLAIMS,
  rigOpen,
  whyFrozen,
} from '../../../business';
import type { Claim, ClaimKind, PhoneDesign } from '../../../design/types';
import { useGame } from '../../../state/store';
import { useBoxModel } from '../../box/useBoxModel';
import { Button, IconButton, toast } from '../../kit';
import { useRoom } from '../../lab/Backroom';
import '../../lab/lab.css';
import { objects } from '../../lab/objects';
import { rigShut } from '../rigDoor';
import { useAir } from '../useAir';
import './claims.css';
import { ClaimLine } from './ClaimLine';
import { ClaimSums } from './ClaimSums';
import { gainsOf } from './gains';
import { KIND_WORDS } from './words';

const KINDS = Object.keys(claimKinds) as ClaimKind[];
const LEAD = 'Three lines at most. Each further one is read less.';

/** The desk where the lines on the box are written: each beside what somebody has seen of the phone. */
export function ClaimsDesk({ design, onDone }: { design: PhoneDesign; onDone(): void }) {
  useRoom('box');
  useBack(onDone);
  const company = useGame((s) => s.company);
  const business = useGame((s) => s.business);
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

  const gains = gainsOf(design);
  const project = business?.project;
  return (
    <div className="lab claims" ref={root}>
      <header className="lab-bar">
        <IconButton label="Back" icon={ArrowLeft} word="Back" onClick={onDone} />
        <div>
          <h1 dir="auto">{design.name}</h1>
          <p className="figure">Its box</p>
        </div>
      </header>
      <ClaimSums design={design} proofs={lines.map((l) => l.proof)} />
      <div className="lab-air" />
      <section className="lab-side" aria-labelledby="claims-title" data-clear>
        <header className="tries-top">
          <h2 id="claims-title">What the box claims</h2>
          {!frozen && (
            <IconButton
              label="Undo the last change"
              icon={Undo2}
              word="Undo"
              disabled={!changed}
              onClick={() => {
                sound('undo');
                useGame.getState().undo();
              }}
            />
          )}
          <p>{frozen || LEAD}</p>
        </header>
        <div className="lab-side-body claims-body">
          {KINDS.filter((kind) => mayClaim(kind, design)).map((kind) => {
            const line = lines.find((l) => l.kind === kind);
            return line ? (
              <ClaimLine
                key={kind}
                {...{ line, design }}
                gain={gains.get(kind)!}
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
          {rigOpen(project) && project.design === design.id && !rigShut(project) && (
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
