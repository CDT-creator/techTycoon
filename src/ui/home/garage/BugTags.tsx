import { useEffect, useState } from 'react';
import { type Bug, bugsIn, type Project } from '../../../business';
import type { PhoneDesign } from '../../../design/types';

/** More than this and the phone would disappear behind them. */
const MOST = 4;
/** The time a tag takes to fall off, in milliseconds. */
const FALLS = 900;
/** The bugs that hung on the phone when the player last saw it, so that cured ones are seen to go. */
let hanging: { design: string; bugs: string[] } = { design: '', bugs: [] };

interface BugTagsProps {
  design: PhoneDesign;
  project: Project;
}

/** Every bug that is known hangs on the phone as a tag, until somebody has mended it. */
export function BugTags({ design, project }: BugTagsProps) {
  const { open } = project.bugs;
  const [gone, setGone] = useState<string[]>([]);
  useEffect(() => {
    const before = hanging.design === design.id ? hanging.bugs : [];
    hanging = { design: design.id, bugs: open };
    const cured = before.filter((id) => !open.includes(id));
    if (!cured.length) return undefined;
    setGone(cured);
    const timer = setTimeout(() => setGone([]), FALLS + 300);
    return () => clearTimeout(timer);
  }, [design.id, open]);
  const bugs = bugsIn(open, design);
  const falling = bugsIn(gone, design);
  if (!bugs.length && !falling.length) return null;
  const rest = bugs.length - MOST;
  return (
    <ul className="garage-bugs" aria-label="Bugs that are known">
      {bugs.slice(0, rest === 1 ? MOST + 1 : MOST).map((bug) => (
        <BugTag key={bug.id} bug={bug} />
      ))}
      {rest > 1 && <li className="garage-bug">and {rest} more</li>}
      {falling.slice(0, MOST).map((bug) => (
        <BugTag key={bug.id} bug={bug} cured />
      ))}
    </ul>
  );
}

const BugTag = ({ bug, cured }: { bug: Bug; cured?: boolean }) => (
  <li
    className="garage-bug"
    data-grave={bug.grave}
    data-cured={cured || undefined}
    aria-hidden={cured || undefined}
  >
    {bug.name}
  </li>
);
