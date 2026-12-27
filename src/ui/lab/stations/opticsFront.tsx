import { useMemo } from 'react';
import { sound } from '../../../audio';
import { catalog, choices, pick, pricedIn } from '../../../design/catalog';
import type { Selfie } from '../../../design/catalog/types';
import type { PhoneDesign } from '../../../design/types';
import type { Show } from '../../../three/phone/screen';
import { patch } from '../../design/panel';
import {
  BackPicture,
  levelOf,
  SelfiePicture,
  verdict,
  verdicts,
} from '../../design/pictures/parts';
import { inline } from '../../design/words';
import { Family } from '../Family';
import type { StationProps } from '../station';
import { useShow } from './displayShow';
import { paintViewfinder } from './opticsViewfinder';

/** Nothing first, then the newest. */
const inOrder = (a: Selfie, b: Selfie) =>
  Number(!a.quality) - Number(!b.quality) || b.year - a.year;
const tenths = (share: number) => (share * 10).toFixed(1);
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
  const swap = (id: string) => patch('front', { selfie: id });
  const rules = useMemo(
    () => verdicts(selfies, (s) => verdict(design, swap(s.id), (d) => d.front.selfie)),
    [design, selfies],
  );
  return (
    <div className="optics-plain">
      <Family
        label="Selfie camera"
        options={selfies}
        value={front.selfie}
        year={year}
        disabled={(s) => rules.get(s.id)!.blocked}
        trouble={(s) => rules.get(s.id)!.tag}
        facts={(s) =>
          s.quality
            ? [
                `By day ${tenths(levelOf(s.quality))}`,
                `At night ${tenths(levelOf(s.quality) ** 2)}`,
              ]
            : []
        }
        onPick={(s) => {
          sound('pick');
          edit(
            swap(s.id),
            'front.selfie',
            s.quality
              ? `Gave ${name} a ${s.name} selfie camera`
              : `Left the front camera out of ${name}`,
          );
          look('screen');
        }}
        fill
        picture={(s) => <SelfiePicture camera={s} />}
      />
      <h3>Light on the back</h3>
      <Family
        label="Flash"
        options={pricedIn(choices.flash, year)}
        value={camera.flash}
        year={year}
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
