import { useMemo, useRef } from 'react';
import { sound } from '../../../audio';
import { catalog, choices, pick, pricedIn } from '../../../design/catalog';
import type { Selfie } from '../../../design/catalog/types';
import { newestFirst } from '../../../design/days';
import type { PhoneDesign } from '../../../design/types';
import type { Show } from '../../../three/phone/screen';
import { patch } from '../../design/panel';
import { BackPicture, SelfiePicture, useVerdicts } from '../../design/pictures/parts';
import { inline, withArticle } from '../../design/words';
import { Family } from '../Family';
import type { StationProps } from '../station';
import { useShow } from './displayShow';
import { useFollow } from './opticsFollow';
import { bestSelfie, inTenths, marksOf } from './opticsRules';
import { paintViewfinder } from './opticsViewfinder';

/** Nothing first, then the newest. */
const inOrder = (a: Selfie, b: Selfie) =>
  Number(!a.quality) - Number(!b.quality) || newestFirst(a, b);
const swap = (id: string) => patch('front', { selfie: id });
/** You, on the screen of the phone, as its front camera sees you. */
const mirror: Show = {
  name: 'mirror',
  by: (d) => d.front.selfie,
  paint: (c, w, h, d) =>
    paintViewfinder(c, w, h, { selfie: pick(catalog.selfies, d.front.selfie), year: d.year }),
};

/** The camera on the front, and the light on the back. */
export function FrontPage({ design, edit, look }: StationProps) {
  const { body, back, camera, front, name, year } = design;
  const selfies = useMemo(() => pricedIn(catalog.selfies, year).toSorted(inOrder), [year]);
  useShow(mirror);
  const flash = useRef<HTMLHeadingElement>(null);
  useFollow(flash, look, 'screen', 'camera');
  const rules = useVerdicts(design, selfies, swap, (d) => d.front.selfie);
  return (
    <div className="optics-plain">
      <Family
        label="Selfie camera"
        options={selfies}
        value={front.selfie}
        shelves={design}
        disabled={(s) => rules(s).blocked}
        trouble={(s) => rules(s).tag}
        facts={(s) => {
          if (!s.quality) return [];
          const { day, night } = marksOf(s.quality, bestSelfie(design));
          return [
            `By day ${inTenths(day)}`,
            `At night ${inTenths(night)}`,
            '10 is the best on sale',
          ];
        }}
        onPick={(s) => {
          sound('pick');
          edit(
            swap(s.id),
            'front.selfie',
            s.quality
              ? `Gave ${name} ${withArticle(s.name)} front camera`
              : `Left the front camera out of ${name}`,
          );
          look('screen');
        }}
        fill
        picture={(s) => <SelfiePicture camera={s} />}
      />
      <h3 ref={flash}>Light on the back</h3>
      <Family
        label="Flash"
        options={pricedIn(choices.flash, year)}
        value={camera.flash}
        shelves={design}
        onPick={(o) => {
          sound('pick');
          edit(
            patch('camera', { flash: o.id as PhoneDesign['camera']['flash'] }),
            'camera.flash',
            `Chose a flash for ${name}: ${inline(o.name)}`,
          );
          look('camera');
        }}
        fill
        picture={(o) => (
          <BackPicture
            body={body}
            back={back}
            camera={camera}
            flash={o.id as PhoneDesign['camera']['flash']}
            aspect={1.32}
            view="close"
          />
        )}
      />
    </div>
  );
}
