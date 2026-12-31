import { useCallback, useState } from 'react';
import { useBack } from '../../app/back';
import { sound } from '../../audio';
import type { Product } from '../../business';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { usePhoneModel } from '../usePhone';
import { Papers } from './papers/Papers';
import { Reveal } from './film/Reveal';

/** The company has seen what became of its phone, and its days go on. */
function putAway(id: string) {
  const { business, seen } = useGame.getState();
  const now = business?.showing[0];
  if (now?.kind === 'launch' && now.design === id) seen(now);
}

/** The day a phone comes out: the evening in the hall, and then the papers and what they come to. */
export function LaunchDay({ product, design }: { product: Product; design: PhoneDesign }) {
  const { id } = design;
  const [act, setAct] = useState<'film' | 'papers'>('film');
  // Judged once: while this lasts nothing else can come out.
  const [again] = useState(() => useGame.getState().business!.products[0]?.design !== id);
  const model = usePhoneModel(design);
  const toPapers = useCallback(() => setAct('papers'), []);
  useBack(act === 'papers' ? () => setAct('film') : null);
  if (act === 'film') return <Reveal {...{ product, design, model, again }} onDone={toPapers} />;
  return (
    <Papers
      {...{ product, design, model }}
      onHome={() => {
        sound('close');
        putAway(id);
        useGame.getState().back();
      }}
      onPage={() => {
        sound('open');
        putAway(id);
        useGame.getState().replace({ name: 'product', id });
      }}
    />
  );
}
