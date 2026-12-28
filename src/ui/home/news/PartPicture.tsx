import { memo, type ReactNode } from 'react';
import type { Arrival, ArrivalKind } from '../../../business';
import { catalog } from '../../../design/catalog';
import { rivals } from '../../../design/presets';
import type { PhoneDesign } from '../../../design/types';
import { ShelfSample } from '../../design/pictures/Photo';
import {
  GlassPicture,
  HapticPicture,
  LensPicture,
  PanelPicture,
  SelfiePicture,
  SpeakerPicture,
  WaterPicture,
} from '../../design/pictures/parts';
import { type ObjectId, objects } from '../../lab/objects';
import { ChipLid } from '../../lab/pictures/coreLid';
import { MastPicture } from '../../lab/pictures/coreMast';
import { blankPhone } from '../blank';
import { Photo, standing } from '../Photo';
import { newsShot } from '../start/News';
import { arrivals, onShow } from '../years';

const COLOUR = '#4f7fae';
const RING = '#c9ccd0';
const byId = <T extends { id: string }>(list: readonly T[], id: string) =>
  list.find((o) => o.id === id);

/** What stands for a kind of thing that has no picture of its own: the bench it belongs to. */
const BENCH: Partial<Record<ArrivalKind, ObjectId>> = {
  selwick: 'software',
  resolutions: 'display',
  refresh: 'speed',
  ram: 'core',
  storage: 'core',
  coolings: 'heat',
  charge: 'power',
  wireless: 'power',
  unlock: 'features',
  grille: 'features',
  flash: 'optics',
  wallpaper: 'brand',
  pattern: 'brand',
  logoFinish: 'brand',
};

type Draw = (id: string, phone: PhoneDesign) => ReactNode;
/** The drawings of the lab, for the shelves that have one. */
const DRAWN: Partial<Record<ArrivalKind, Draw>> = {
  chips: (id) => some(byId(catalog.chips, id), (chip) => <ChipLid chip={chip} />),
  modems: (id) => some(byId(catalog.modems, id), (modem) => <MastPicture modem={modem} />),
  panels: (id) => some(byId(catalog.panels, id), (p) => <PanelPicture panel={p} colour={COLOUR} />),
  glasses: (id) =>
    some(byId(catalog.glasses, id), (g) => <GlassPicture glass={g} colour={COLOUR} />),
  selfies: (id) => some(byId(catalog.selfies, id), (s) => <SelfiePicture camera={s} />),
  lenses: (id) =>
    some(byId(catalog.lenses, id), (l) => <LensPicture type={l.type} size={0.92} ring={RING} />),
  backs: (id) =>
    some(byId(catalog.backs, id), (m) => (
      <ShelfSample part="back" material={m.id} colour={m.colours[0]!} />
    )),
  frames: (id) =>
    some(byId(catalog.frames, id), (m) => (
      <ShelfSample part="frame" material={m.id} colour={m.colours[0]!} />
    )),
  haptics: (id) => <HapticPicture kind={id as PhoneDesign['inside']['haptics']} />,
  water: (id, { body, back }) => (
    <WaterPicture kind={id as PhoneDesign['inside']['water']} body={body} back={back.colour} />
  ),
  speakers: (id, { back, body, details, inside }) => (
    <SpeakerPicture
      {...{ body, details, inside }}
      back={back.colour}
      speakers={id as PhoneDesign['inside']['speakers']}
    />
  ),
};
const some = <T,>(it: T | undefined, draw: (it: T) => ReactNode) => (it ? draw(it) : null);

/** A small picture of something new, drawn from the thing itself wherever there is a drawing of it. */
export const PartPicture = memo(function PartPicture({ arrival }: { arrival: Arrival }) {
  const { kind, key, year, on } = arrival;
  const id = key.slice(key.indexOf('/') + 1);
  const drawn = DRAWN[kind]?.(id, blankPhone(year, on));
  if (drawn) return <span className="part-picture">{drawn}</span>;
  if (kind === 'rivals') {
    const rival = byId(
      rivals.map((r) => ({ ...r, id: r.design.id })),
      id,
    );
    return (
      <span className="part-picture" data-whole>
        {rival && (
          <Photo design={rival.design} company={rival.company} {...standing(rival.design)} />
        )}
      </span>
    );
  }
  const seen = onShow(key) && arrivals({ year, day: on }).find((a) => a.id.endsWith(`-${id}`));
  if (seen)
    return (
      <span className="part-picture" data-photo>
        <Photo {...newsShot(seen)} />
      </span>
    );
  const picture = objects[BENCH[kind] ?? 'carton'];
  return (
    <span className="part-picture">
      <img src={picture} alt="" />
    </span>
  );
});
