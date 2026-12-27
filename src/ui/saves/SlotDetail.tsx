import { ClipboardPaste, Copy, FolderPlus, KeyRound, Play, Plus, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { type CopyInfo, NAMED_COPIES, type SlotInfo, useGame } from '../../state/store';
import { Button, SectionHeading } from '../kit';
import type { Ask } from './Questions';
import { Badge } from './SlotList';
import { copyLine, phones, summary } from './words';

interface SlotDetailProps {
  slot: SlotInfo;
  onAsk(ask: Ask): void;
  onPlay(slot: number): void;
  onCopy(slot: number): void;
  onNew(): void;
  onUseCode(): void;
}

/** Everything that can be done with one slot. */
export function SlotDetail(p: SlotDetailProps) {
  const { slot: s, onAsk } = p;
  const open = useGame((g) => g.slot === s.slot);
  const free = useGame((g) => g.slots.some((x) => !x.company && !x.damaged));
  if (!s.company && !s.damaged)
    return (
      <Nothing title={`Slot ${s.slot} is empty`} text="There is room for another company here.">
        <Button kind="primary" icon={Plus} onClick={p.onNew}>
          New company
        </Button>
        <Button icon={ClipboardPaste} onClick={p.onUseCode}>
          Use a save code
        </Button>
      </Nothing>
    );
  if (!s.company)
    return (
      <Nothing
        title={`Slot ${s.slot} cannot be read`}
        text="The save in it is damaged, and so is every copy. It is left as it is until you empty the slot."
      >
        <Button icon={Trash2} onClick={() => onAsk({ about: 'remove', slot: s })}>
          Empty the slot
        </Button>
      </Nothing>
    );
  const named = s.copies.filter((c) => c.kind === 'named');
  const autos = s.copies.filter((c) => c.kind === 'auto');
  return (
    <div className="saves-detail">
      <div className="saves-head">
        <Badge slot={s} large />
        <div>
          <h3>{s.company.name}</h3>
          <p>
            {open
              ? `Slot ${s.slot}, playing now. ${capital(phones(s.phones))}.`
              : `Slot ${s.slot}. ${capital(summary(s))}.`}
          </p>
        </div>
      </div>
      {s.twoVersions && (
        <div className="saves-two">
          <p>It was changed on another device as well, so there are two versions.</p>
          <Button size="s" onClick={() => p.onPlay(s.slot)}>
            Choose one
          </Button>
        </div>
      )}
      <div className="saves-actions">
        {open ? (
          <Button
            kind="primary"
            icon={FolderPlus}
            onClick={() => onAsk({ about: 'keep', slot: s })}
          >
            Keep a copy
          </Button>
        ) : (
          <Button kind="primary" icon={Play} onClick={() => p.onPlay(s.slot)}>
            Play this one
          </Button>
        )}
        <Button icon={KeyRound} onClick={() => onAsk({ about: 'code', slot: s })}>
          Save code
        </Button>
        <Button icon={Copy} disabled={!free} onClick={() => p.onCopy(s.slot)}>
          {free ? 'Duplicate' : 'No free slot'}
        </Button>
        <Button icon={Trash2} onClick={() => onAsk({ about: 'remove', slot: s })}>
          Remove
        </Button>
      </div>
      <section>
        <SectionHeading
          small
          title={`Copies you named, ${named.length} of ${NAMED_COPIES}`}
          hint={
            named.length
              ? 'They stay until you delete them.'
              : open
                ? 'None yet. Keep one before you try something bold.'
                : 'None yet. Play this company to keep one.'
          }
        />
        <Copies copies={named} slot={s} onAsk={onAsk} />
      </section>
      <section>
        <SectionHeading
          small
          title="Automatic copies"
          hint={
            autos.length
              ? 'The last three. A new one takes the place of the oldest.'
              : 'None yet. The game makes them when a visit starts and after big moments.'
          }
        />
        <Copies copies={autos} slot={s} onAsk={onAsk} />
      </section>
    </div>
  );
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function Copies({
  copies,
  slot,
  onAsk,
}: { copies: CopyInfo[] } & Pick<SlotDetailProps, 'slot' | 'onAsk'>) {
  if (!copies.length) return null;
  return (
    <ul className="saves-copies">
      {copies.map((copy) => (
        <li key={copy.id}>
          <div>
            <b>{copy.name || 'A copy'}</b>
            <span>{copyLine(copy)}</span>
          </div>
          {!copy.damaged && (
            <Button
              size="s"
              aria-label={`Go back to ${copy.name}`}
              onClick={() => onAsk({ about: 'restore', slot, copy })}
            >
              Go back
            </Button>
          )}
          {(copy.kind === 'named' || copy.damaged) && (
            <Button
              size="s"
              aria-label={`Delete ${copy.name}`}
              onClick={() => onAsk({ about: 'delete', slot, copy })}
            >
              Delete
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}

function Nothing({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="saves-nothing">
      <h3>{title}</h3>
      <p>{text}</p>
      <div className="saves-actions">{children}</div>
    </div>
  );
}
