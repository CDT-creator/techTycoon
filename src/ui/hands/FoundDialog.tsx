import { trialsLeft, type Found } from '../../business';
import { useGame } from '../../state/store';
import { Button, Dialog } from '../kit';
import { objects } from '../lab/objects';

interface FoundDialogProps {
  found: Found;
  /** What was done, whatever came of it. */
  report: { title: string; text: string };
  onClose(): void;
  onBench(): void;
}

const LEFT = ['No test is left', 'One more test', 'Two more tests', 'Three more tests'];

/** What a test of one's own came to: a bug with a name, or the good news that there is none here. */
export function FoundDialog({ found, report, onClose, onBench }: FoundDialogProps) {
  const project = useGame((s) => s.business?.project);
  const left = project ? trialsLeft(project) : 0;
  const { bug, full } = found;
  return (
    <Dialog
      open
      title={bug ? 'You found one' : report.title}
      onClose={onClose}
      actions={
        <>
          <Button onClick={onClose}>Go on with it</Button>
          <Button kind="primary" onClick={onBench}>
            Back to the bench
          </Button>
        </>
      }
    >
      <div className="found">
        <img src={bug ? objects.bug : objects.tick} alt="" />
        <div>
          {bug ? (
            <>
              <b>{bug.name}</b>
              <p>{bug.text}</p>
              <small>It will be mended before the launch. The lab had not seen it.</small>
            </>
          ) : (
            <>
              <p>{report.text}</p>
              <small>
                {full
                  ? 'You found two in this round. Nobody has the time to mend a third, so nobody looked.'
                  : 'No bug showed itself on this side of the phone.'}
              </small>
            </>
          )}
          <small className="found-left">
            {LEFT[left]}{' '}
            {left ? 'in this round.' : 'in this round. Everything can still be played with.'}
          </small>
        </div>
      </div>
    </Dialog>
  );
}
