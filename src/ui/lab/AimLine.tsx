import { ChevronDown } from 'lucide-react';
import type { StationId } from '../../design/stations';
import type { PhoneDesign } from '../../design/types';
import { scoreNames } from '../device/phones';
import { Icon, signed } from '../kit';
import { MADE_HERE } from './ScoreSums';
import { Face } from './sheet/Face';
import { called, capital, fitFor, MOST_FIT } from './sheet/people';
import { useAim } from './sheet/useAim';
import { useTrying } from './trying';
import { useChanges } from './useChanges';

interface AimLineProps {
  station: StationId;
  design: PhoneDesign;
}

/** What the buyers this phone is for want from this bench, and how near it is. */
export function AimLine({ station, design }: AimLineProps) {
  const { ask, dialog } = useAim(design);
  const tried = useTrying((s) => s.phone);
  const { aim } = design;
  // Looks have no score of their own, so there it is the phone as a whole.
  const score = MADE_HERE[station];
  const read = (phone: PhoneDesign) => {
    const { value, lines } = fitFor(phone, aim);
    const line = lines.find((l) => l.score === score);
    return line ? { ours: line.ours, wanted: line.wanted } : { ours: value, wanted: null };
  };
  const now = read(design);
  const shown = tried ? read(tried) : now;
  const [change] = useChanges([now.ours]);
  const by = tried ? shown.ours - now.ours : change!;
  const written = (n: number) => (score ? `${Math.round(n)}` : n.toFixed(1));
  const met = shown.wanted !== null && shown.ours >= shown.wanted;
  const name = score ? scoreNames[score] : 'Fit';
  const group = capital(called(aim));
  return (
    <>
      <button type="button" className="lab-aim" data-met={met || undefined} onClick={ask}>
        <Face id={aim} round />
        <span>
          {name} <b className="figure">{written(shown.ours)}</b>
          {Math.abs(by) >= (score ? 0.5 : 0.05) && (
            <em className="figure" data-tone={by > 0 ? 'good' : 'bad'}>
              {signed(by, written)}
            </em>
          )}
          {shown.wanted === null
            ? ` of ${MOST_FIT} for ${called(aim)}.`
            : `. ${group} want ${shown.wanted}.`}
          <span className="visually-hidden"> Choose who it is for</span>
        </span>
        <Icon of={ChevronDown} size={13} />
      </button>
      {dialog}
    </>
  );
}
