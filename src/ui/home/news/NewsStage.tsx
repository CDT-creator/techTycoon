import { type ReactNode, useEffect, useMemo, useRef } from 'react';
import { useStudio, useSubject } from '../../../app/studio';
import type { Arrival } from '../../../business';
import { rivals } from '../../../design/presets';
import type { PhoneDesign } from '../../../design/types';
import { useGame } from '../../../state/store';
import type { Focus } from '../../../three/phone/model';
import { useBoxModel } from '../../box/useBoxModel';
import { usePhoneModel } from '../../usePhone';
import { blankPhone } from '../blank';
import { useAir } from '../useAir';
import { fitted } from './fitted';

interface Shot {
  design: PhoneDesign;
  look: Focus;
}
/** The phone that shows something new best: an ordinary one of its day that has it, or the rival itself. */
function shotOf({ key, year, on, rival }: Arrival): Shot {
  const other = rivals.find((r) => r.design.id === rival);
  if (other) return { design: other.design, look: 'whole' };
  const phone = blankPhone(year, on);
  const { design, look } = fitted(phone, key) ?? { design: phone, look: 'whole' as const };
  return { design: { ...design, id: `news ${key}` }, look };
}

/** Something new in the light on the left, seen from where it shows. Drag to turn it. */
export function NewsStage({ arrival }: { arrival: Arrival }) {
  const shot = useMemo(() => shotOf(arrival), [arrival]);
  const Show = arrival.kind.startsWith('box') ? BoxShow : PhoneShow;
  return (
    <Light>
      <Show {...shot} />
    </Light>
  );
}

/** An ordinary phone in the same place. */
export const NewsPhone = ({ design }: { design: PhoneDesign }) => (
  <Light>
    <PhoneShow design={design} look="whole" />
  </Light>
);

function Light({ children }: { children: ReactNode }) {
  const air = useRef<HTMLDivElement>(null);
  useAir(air);
  return (
    <>
      <div ref={air} className="news-air" />
      {children}
    </>
  );
}

function PhoneShow({ design, look }: Shot) {
  const { studio } = useStudio();
  const model = usePhoneModel(design);
  useSubject(model);
  useEffect(() => {
    if (!model) return;
    model.show(look);
    studio?.look(model.viewOf(look));
  }, [studio, model, look]);
  return null;
}

function BoxShow({ design }: Shot) {
  const { studio } = useStudio();
  const company = useGame((s) => s.company);
  const model = useBoxModel(design, company);
  useSubject(model);
  useEffect(() => {
    if (model) studio?.look(model.viewOf('whole'));
  }, [studio, model]);
  return null;
}
