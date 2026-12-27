import { type ReactNode, useState } from 'react';
import { type CopyInfo, NAMED_COPIES, type SlotInfo, useGame } from '../../state/store';
import { Button, Dialog, TextField } from '../kit';
import { removeCompany } from './actions';
import { CodeDialog } from './CodeDialogs';
import { copyLine, lower, phones, stamp } from './words';

/** Something to settle before a slot or a copy is changed. */
export type Ask =
  | { about: 'keep' | 'remove' | 'code'; slot: SlotInfo }
  | { about: 'restore' | 'delete'; slot: SlotInfo; copy: CopyInfo };

interface QuestionProps {
  ask: Ask;
  onClose(): void;
  /** It was done. The text says what. */
  onDone(text: string): void;
  onRestore(slot: number, copy: CopyInfo): void;
}

const game = () => useGame.getState();

export function Question({ ask, onClose, onDone, onRestore }: QuestionProps) {
  const { slot } = ask;
  switch (ask.about) {
    case 'code':
      return <CodeDialog slot={slot.slot} onClose={onClose} />;
    case 'keep':
      return <KeepDialog slot={slot} onClose={onClose} onDone={onDone} />;
    case 'remove':
      return <RemoveDialog slot={slot} onClose={onClose} onDone={onDone} />;
    case 'restore':
      return (
        <Sure
          title={`Go back to "${ask.copy.name}"?`}
          yes="Go back to it"
          no="Stay here"
          onClose={onClose}
          onYes={() => onRestore(slot.slot, ask.copy)}
        >
          Kept {lower(copyLine(ask.copy))}. {slot.company?.name} as it is now becomes an automatic
          copy, so you can return to that too.
        </Sure>
      );
    case 'delete':
      return (
        <Sure
          title={`Delete "${ask.copy.name}"?`}
          yes="Delete it"
          no="Keep it"
          danger
          onClose={onClose}
          onYes={() => {
            game().removeCopy(slot.slot, ask.copy.id);
            onDone(`"${ask.copy.name}" is deleted.`);
          }}
        >
          This copy will be gone for good. {slot.company?.name ?? 'The company'} itself does not
          change.
        </Sure>
      );
  }
}

interface SureProps {
  title: string;
  yes: string;
  no: string;
  danger?: boolean;
  children: ReactNode;
  onYes(): void;
  onClose(): void;
}
function Sure({ title, yes, no, danger, children, onYes, onClose }: SureProps) {
  return (
    <Dialog
      open
      title={title}
      onClose={onClose}
      actions={
        <>
          <Button onClick={onClose}>{no}</Button>
          <Button kind={danger ? 'danger' : 'primary'} onClick={onYes}>
            {yes}
          </Button>
        </>
      }
    >
      <p className="saves-ask">{children}</p>
    </Dialog>
  );
}

function RemoveDialog({
  slot,
  onClose,
  onDone,
}: Pick<QuestionProps, 'onClose' | 'onDone'> & { slot: SlotInfo }) {
  const [code, setCode] = useState(false);
  const { company, copies } = slot;
  if (code) return <CodeDialog slot={slot.slot} onClose={() => setCode(false)} />;
  const remove = () => {
    const name = company?.name ?? `What was in slot ${slot.slot}`;
    removeCompany(slot.slot, name);
    onDone(`${name} is removed.`);
  };
  const lost = [phones(slot.phones), copies.length === 1 ? '1 copy' : `${copies.length} copies`];
  return (
    <Dialog
      open
      title={company ? `Remove ${company.name}?` : `Empty slot ${slot.slot}?`}
      onClose={onClose}
      actions={
        <>
          <Button onClick={onClose}>Keep it</Button>
          {company && <Button onClick={() => setCode(true)}>Take a save code first</Button>}
          <Button kind="danger" onClick={remove}>
            {company ? 'Remove it for good' : 'Empty it'}
          </Button>
        </>
      }
    >
      <p className="saves-ask">
        {company
          ? `The company, its ${lost.join(' and its ')} will be gone from this and your other devices. There is no way back without a save code.`
          : 'What is stored there cannot be read by the game, and will be gone.'}
      </p>
    </Dialog>
  );
}

/** Names a copy. With three there already it also asks which of them has to go. */
function KeepDialog({
  slot,
  onClose,
  onDone,
}: Pick<QuestionProps, 'onClose' | 'onDone'> & { slot: SlotInfo }) {
  const [idea] = useState(() => stamp(Date.now()));
  const [name, setName] = useState(idea);
  const named = slot.copies.filter((c) => c.kind === 'named');
  const full = named.length >= NAMED_COPIES;
  const [replaces, setReplaces] = useState<string>();
  const keep = () => {
    if (game().keepCopy(name.trim(), replaces)) onDone(`"${name.trim()}" is kept.`);
    else onClose();
  };
  return (
    <Dialog
      open
      title={`Keep a copy of ${slot.company?.name}`}
      onClose={onClose}
      actions={
        <Button kind="primary" disabled={!name.trim() || (full && !replaces)} onClick={keep}>
          {full ? 'Replace it with this copy' : 'Keep this copy'}
        </Button>
      }
    >
      <div className="saves-ask">
        <TextField
          label="Name of the copy"
          value={name}
          suggested={name === idea}
          max={40}
          onChange={setName}
        />
        {full && (
          <fieldset className="saves-replace">
            <legend>There are three already. Which one may go?</legend>
            {named.map((c) => (
              <label key={c.id}>
                <input
                  type="radio"
                  name="replaces"
                  checked={replaces === c.id}
                  onChange={() => setReplaces(c.id)}
                />
                <span>
                  <b>{c.name}</b>
                  {copyLine(c)}
                </span>
              </label>
            ))}
          </fieldset>
        )}
      </div>
    </Dialog>
  );
}
