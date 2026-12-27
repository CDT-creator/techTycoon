import { useEffect, useState } from 'react';
import { sound } from '../../audio';
import { type Clash, type Keep, type Side, useGame } from '../../state/store';
import { Button, Dialog, toast } from '../kit';
import './saves.css';
import { moment, phones } from './words';

/** What the saves have to tell or ask, on whichever screen the player is. Put this once in the app. */
export function SaveNotices() {
  const clash = useGame((s) => s.clash);
  const news = useGame((s) => s.saveNews);
  const newsRead = useGame((s) => s.newsRead);
  // A dialog belongs inside the frame of the game, which is not there on the very first drawing.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const note = news?.tone === 'note' ? news.text : null;
  useEffect(() => {
    if (!note) return;
    toast({ text: note });
    newsRead();
  }, [note, newsRead]);
  if (!ready) return null;
  return (
    <>
      {clash && <ClashDialog clash={clash} />}
      <Dialog
        open={news?.tone === 'warning'}
        title="About your saves"
        onClose={newsRead}
        actions={
          <Button kind="primary" onClick={newsRead}>
            Carry on
          </Button>
        }
      >
        <p className="saves-ask">{news?.text}</p>
      </Dialog>
    </>
  );
}

function ClashDialog({ clash }: { clash: Clash }) {
  const { slot, where, mine, theirs, roomForBoth } = clash;
  const same = mine.company === theirs.company;
  const place = where === 'tab' ? 'in another tab' : 'on another device';
  const answer = (keep: Keep) => {
    if (useGame.getState().settleClash(keep)) sound(keep === 'later' ? 'close' : 'success');
  };
  return (
    <Dialog
      open
      title={same ? `Two versions of ${mine.company}` : `Two companies in slot ${slot}`}
      onClose={() => answer('later')}
      actions={
        <>
          <Button onClick={() => answer('theirs')}>Take the other</Button>
          {roomForBoth && <Button onClick={() => answer('both')}>Keep both</Button>}
          <Button kind="primary" onClick={() => answer('mine')}>
            Keep this one
          </Button>
        </>
      }
    >
      <div className="saves-ask saves-clash">
        <p>
          {same
            ? `It was changed here and ${place}. Which one do you go on with?`
            : `One was started here and one ${place}. Which one stays in this slot?`}
        </p>
        <dl>
          <Version title="This one" side={mine} newer={mine.at > theirs.at} />
          <Version
            title={where === 'tab' ? 'In the other tab' : 'On the other device'}
            side={theirs}
            newer={theirs.at > mine.at}
          />
        </dl>
        <p className="k-hint">
          The other stays as an automatic copy.
          {roomForBoth && ' With both, this one moves to a free slot.'}
        </p>
      </div>
    </Dialog>
  );
}

interface VersionProps {
  title: string;
  /** With the last line of its diary, when it has one. */
  side: Side & { did?: string };
  newer: boolean;
}

function Version({ title, side, newer }: VersionProps) {
  return (
    <div data-newer={newer || undefined}>
      <dt>
        {title}
        {newer && <em>, the newer one</em>}
      </dt>
      <dd>
        <b dir="auto">{side.company}</b>
        {side.did && <span>{side.did}</span>}
        <span>
          {moment(side.at)}, with {phones(side.phones)}
        </span>
      </dd>
    </div>
  );
}
