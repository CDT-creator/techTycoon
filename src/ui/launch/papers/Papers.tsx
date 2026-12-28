import { ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useBack } from '../../../app/back';
import { type Subject, useStudio, useSubject } from '../../../app/studio';
import { useAppSize } from '../../../app/turn';
import { sound } from '../../../audio';
import type { Product } from '../../../business';
import type { PhoneDesign } from '../../../design/types';
import type { PhoneModel } from '../../../three/phone/model';
import { useCamera } from '../../design/useCamera';
import { Button } from '../../kit';
import { useRoom } from '../../lab/Backroom';
import { Cutting } from '../Cutting';
import '../cuttings.css';
import { Total } from '../total/Total';
import { useCure, usePieces } from '../usePieces';
import { focusFor } from './focus';
import { Marks } from './Marks';
import './papers.css';
import { useFit } from './useFit';

interface PapersProps {
  product: Product;
  design: PhoneDesign;
  model: PhoneModel | null;
  /** The clock may run on. */
  onHome(): void;
  /** To the page of the phone, where all of this can be read again. */
  onPage(): void;
}

/** Shares of the width: the four marks on the left, and the paper on the right. The phone has the rest. */
const RAIL = 0.17;
const PAPER = 0.53;

/** The morning after: four papers land on the desk, one after another, and then they are added up. */
export function Papers({ product, design, model, onHome, onPage }: PapersProps) {
  useRoom('newsroom');
  const pieces = usePieces(design.id);
  const cure = useCure(product);
  /** Which one lies open, and how many have come in. Whoever looks back does not lose the later ones. */
  const [at, setAt] = useState(0);
  const [known, setKnown] = useState(0);
  const open = (to: number) => {
    setAt(to);
    setKnown(Math.max(known, to));
  };
  const read = at >= pieces.length;
  const piece = pieces[at];

  const subject = useMemo<Subject | null>(
    () => model && { group: model.group, tick: (dt) => model.tick(dt) },
    [model],
  );
  useSubject(subject);
  const { turnTo } = useCamera(model, design, 'whole');
  usePlace();
  // In the hall it was dark, and stood at an angle.
  useEffect(() => {
    if (!model) return;
    model.screenOn = true;
    model.group.rotation.set(0, 0, 0);
  }, [model]);
  // The phone turns to what is written about.
  useEffect(() => {
    turnTo(piece ? focusFor(piece, product, design) : 'whole');
  }, [turnTo, piece, product, design]);

  useEffect(() => {
    if (!piece) return undefined;
    sound('paper');
    const timer = setTimeout(() => sound('stamp'), 620);
    return () => clearTimeout(timer);
  }, [piece]);
  useBack(at > 0 ? () => setAt(at - 1) : null);

  const desk = useRef<HTMLElement>(null);
  useFit(desk, piece);
  const next = pieces[at + 1];
  const again = known === pieces.length;
  return (
    <div className="papers" data-read={read || undefined}>
      <Marks pieces={pieces} at={at} known={known} onOpen={open} />
      {read ? (
        <Total product={product} pieces={pieces} onHome={onHome} onPage={onPage} />
      ) : (
        <section ref={desk} className="papers-desk" aria-label="Reviews" data-clear>
          {pieces.slice(0, at + 1).map((p, i) => (
            <div key={p.paper.id} className="papers-piece" data-lies={i} inert={i !== at}>
              <Cutting piece={p} cure={p.paper.part === 'fit' ? cure : null} />
            </div>
          ))}
          <Button
            kind="primary"
            className="papers-next"
            iconEnd={ChevronRight}
            onClick={() => {
              if (!next || again) sound('pick');
              open(again ? pieces.length : at + 1);
            }}
          >
            {again ? 'The total' : (next?.paper.name ?? 'Add it up')}
          </Button>
        </section>
      )}
    </div>
  );
}

/** The phone stands between the marks and the paper, under the lamp. */
function usePlace() {
  const { studio } = useStudio();
  const { width } = useAppSize();
  useEffect(() => {
    studio?.setPadding(10, 14, width * RAIL, width * PAPER);
  }, [studio, width]);
  useEffect(() => () => studio?.setPadding(0, 0), [studio]);
}
