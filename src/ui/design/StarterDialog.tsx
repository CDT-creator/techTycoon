import { type CSSProperties, useEffect, useState } from 'react';
import { starters } from '../../design/presets';
import type { PhoneDesign } from '../../design/types';
import { photograph } from '../../three/photo';
import { Dialog, onColour } from '../kit';

interface StarterDialogProps {
  onPick(starter: PhoneDesign): void;
  onClose(): void;
}

/** Ready-made phones, newest first, photographed on their own backdrops. */
export function StarterDialog({ onPick, onClose }: StarterDialogProps) {
  return (
    <Dialog open title="Start from a ready-made phone" onClose={onClose}>
      <p className="design-lead">Your phone keeps its name. Undo brings the old one back.</p>
      <div className="design-starters">
        {[...starters].reverse().map((s) => (
          <button
            key={s.id}
            type="button"
            style={{ '--set': s.backdrop, '--on-set': onColour(s.backdrop) } as CSSProperties}
            onClick={() => onPick(s)}
          >
            <Photo design={s} />
            <span className="design-starter-name">
              {s.name}
              <span className="figure">{s.year}</span>
            </span>
            <small>{s.tagline}</small>
          </button>
        ))}
      </div>
    </Dialog>
  );
}

function Photo({ design }: { design: PhoneDesign }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    let gone = false;
    const request = { width: 240, height: 300, view: 'back' as const };
    photograph(design, null, request).then(
      (u) => gone || setUrl(u),
      () => {},
    );
    return () => {
      gone = true;
    };
  }, [design]);
  return <span className="design-photo">{url && <img src={url} alt="" />}</span>;
}
