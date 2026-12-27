import { useState } from 'react';
import type { Company, PhoneDesign } from '../../../design/types';
import { useGame } from '../../../state/store';
import type { EditPhone } from '../../design/panel';
import { onColour, TextField } from '../../kit';
import { shuffler } from '../../home/names';
import { LogoMark } from '../pictures/bodyLogo';
import type { StationProps } from '../station';
import { Idea } from './brandIdea';
import { LONGEST_NAME, LONGEST_TAGLINE, nameIdeas, taglineIdeas } from './brandIdeas';

/** What it is called, and the one line under the name on every poster. */
export function NamePage({ design, edit }: StationProps) {
  const company = useGame((s) => s.company);
  const { name, tagline } = design;
  // A half-written name stays in the field, because a phone is never without one.
  const [draft, setDraft] = useState(name);
  const [names] = useState(() => shuffler(nameIdeas));
  const [lines] = useState(() => shuffler(taglineIdeas(design)));
  const rename = (next: string) => {
    setDraft(next);
    const called = next.trim();
    if (called) callIt(edit, called);
  };
  const write = (next: string) =>
    edit((d) => ({ ...d, tagline: next }), 'tagline', `Wrote a tagline for ${name}`);
  return (
    <>
      <Poster design={design} company={company} />
      <Idea label="Another name" onIdea={() => rename(names.next(1, name)[0]!)}>
        <TextField
          label="Name"
          value={draft}
          max={LONGEST_NAME}
          onChange={rename}
          error={draft.trim() ? undefined : 'It needs a name.'}
        />
      </Idea>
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

const callIt = (edit: EditPhone, called: string) =>
  edit((d) => ({ ...d, name: called }), 'name', `Named a phone ${called}`);

/** How the words will look on a wall, in the colours of the phone. */
function Poster({ design, company }: { design: PhoneDesign; company: Company | null }) {
  const { name, tagline, year } = design;
  const ground = design.back.colour;
  return (
    <figure className="poster" style={{ background: ground, color: onColour(ground) }}>
      <b>{name}</b>
      <p>{tagline.trim() || 'Your line goes here'}</p>
      <figcaption>
        <LogoMark company={company} />
        {company?.name ?? 'Your company'}, {year}
      </figcaption>
    </figure>
  );
}
