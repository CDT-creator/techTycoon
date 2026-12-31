import {
  bugsIn,
  type Cents,
  claimFigure,
  type Found,
  type Project,
  type RigResult,
  type RigSetting,
  trialsLeft,
} from '../../../business';
import type { PhoneDesign } from '../../../design/types';
import { Button } from '../../kit';
import { objects } from '../../lab/objects';
import { dollars } from '../../project/costs';
import { rigShut } from '../rigDoor';
import { verdict } from './words';

interface VerdictProps {
  design: PhoneDesign;
  setting: RigSetting;
  result: RigResult;
  found: Found | null;
  project: Project;
  price: Cents;
  poor: boolean;
  onAgain(): void;
  onDone(): void;
}

const LEFT = [
  'That was the last of your tests. The rig is closed until the next round.',
  'One of your tests is left in this round.',
  'Two of your tests are left in this round.',
  'Three of your tests are left in this round.',
];

/** What may be said on the box after this, if anything. */
function forTheBox(setting: RigSetting, { held }: RigResult): string {
  if (!held) return '';
  if (setting.test === 'drop')
    return setting.side === 'corner'
      ? `“Survives a fall of ${claimFigure({ kind: 'fall', value: setting.metres })}” may stand on the box. You have seen it.`
      : 'It says nothing about the box. Out there, stone usually meets a corner first.';
  if (setting.test === 'water' && setting.metres >= 1)
    return `“${setting.minutes} minutes under a metre of water” may stand on the box. You have seen it.`;
  if (setting.test === 'wear')
    return `“Takes its plug ${(setting.thousands * 1000).toLocaleString('en-GB')} times” may stand on the box. You have seen it.`;
  return '';
}

/** The end of a prototype, or of the worry about it. */
export function Verdict(p: VerdictProps) {
  const { design, project, setting, result, found, price, poor } = p;
  const { title, text, limit } = verdict(design, setting, result);
  const left = trialsLeft(project);
  const box = forTheBox(setting, result);
  return (
    <>
      <header className="tries-top">
        <h2>{title}</h2>
      </header>
      <div className="lab-side-body rig-body">
        <div className="found">
          <img src={result.held ? objects.tick : objects.prototype} alt="" />
          <div>
            <p>{text}</p>
            {limit && <p className="rig-limit figure">{limit}</p>}
            {box && <small>{box}</small>}
          </div>
        </div>
        {found && (
          <div className="found rig-found" data-bug={!!found.bug || undefined}>
            {found.bug && <img src={objects.bug} alt="" />}
            <div>
              {found.bug ? (
                <>
                  <b>You found one: {found.bug.name}</b>
                  <p>
                    {bugsIn([found.bug.id], design)[0]!.text} It will be mended before the launch.
                  </p>
                </>
              ) : (
                <p>
                  {found.full
                    ? 'You found two in this round, so nobody looked for a third.'
                    : 'No bug showed itself on this side of the phone.'}
                </p>
              )}
              <small className="found-left">{LEFT[left]}</small>
            </div>
          </div>
        )}
      </div>
      <footer className="tries-foot">
        {!rigShut(project) && (
          <Button disabled={poor} onClick={p.onAgain}>
            Another one, {dollars(price)}
          </Button>
        )}
        <Button kind="primary" onClick={p.onDone}>
          Back to the bench
        </Button>
      </footer>
    </>
  );
}
