import { useEffect, useMemo, useState } from 'react';
import { sound } from '../../../audio';
import { useGame } from '../../../state/store';
import { TextField } from '../../kit';
import { useStable } from '../../kit/shared';
import { shuffler } from '../../home/names';
import type { StationProps } from '../station';
import { useTrying } from '../trying';
import { Idea } from './brandIdea';
import { LONGEST_NAME, LONGEST_TAGLINE, nameIdeas, taglineIdeas } from './brandIdeas';
import { Poster, wallOf } from './brandPoster';
import { stageName, stagesFor } from './brandStages';
import { Swatches } from './brandSwatches';

/** What it is called, the stage it stands on, and the one line under the name on every poster. */
export function NamePage({ design, edit }: StationProps) {
  const company = useGame((s) => s.company);
  const { name, tagline, backdrop, back } = design;
  const [names] = useState(() => shuffler(nameIdeas));
  const [lines] = useState(() => shuffler(taglineIdeas(design)));
  const shown = useTrying((s) => s.phone) ?? design;
  const stages = useMemo(
    () => stagesFor(back.colour, company ? [company.colour, backdrop] : [backdrop]),
    [back.colour, company, backdrop],
  );

  const callIt = (called: string) =>
    edit((d) => ({ ...d, name: called }), 'name', `Named a phone ${called}`);
  const write = (next: string) =>
    edit((d) => ({ ...d, tagline: next }), 'tagline', `Wrote a tagline for ${name}`);
  const { draft, setDraft, save } = useDraft(name, callIt);
  return (
    <>
      <Poster design={shown} company={company} name={draft.trim() || name} />
      <div className="stages">
        <p className="paints-top">
          <span>Stage</span>
          <b>{stageName(shown.backdrop)}</b>
        </p>
        <Swatches
          label="Stage"
          colours={stages}
          value={backdrop}
          styleOf={wallOf}
          onPick={(hex) => {
            sound('pick');
            edit((d) => ({ ...d, backdrop: hex }), 'backdrop', `Changed the stage of ${name}`);
          }}
        />
        <p className="brand-hint">Behind it on its own page and in its pictures.</p>
      </div>
      <form
        onBlur={save}
        onSubmit={(e) => {
          e.preventDefault();
          (document.activeElement as HTMLElement).blur();
        }}
      >
        <Idea label="Another name" onIdea={() => callIt(names.next(1, name)[0]!)}>
          <TextField
            label="Name"
            value={draft}
            max={LONGEST_NAME}
            onChange={setDraft}
            error={draft.trim() ? undefined : `Left empty, it stays ${name}.`}
          />
        </Idea>
      </form>
      <Idea label="Another tagline" onIdea={() => write(lines.next(1, tagline)[0]!)}>
        <TextField
          label="Tagline"
          value={tagline}
          max={LONGEST_TAGLINE}
          placeholder="What it is like, in one line"
          onChange={write}
        />
      </Idea>
    </>
  );
}

/**
 * A name while it is being written. The phone keeps its old one until the field is left,
 * and for good when it is left empty, because a phone is never without a name.
 */
function useDraft(name: string, callIt: (called: string) => void) {
  const [draft, setDraft] = useState<string | null>(null);
  const save = useStable(() => {
    const called = draft?.trim();
    setDraft(null);
    if (called && called !== name) callIt(called);
  });
  // A page can close with the field still open.
  useEffect(() => save, [save]);
  return { draft: draft ?? name, setDraft, save };
}
