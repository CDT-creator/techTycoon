import { catalog, pick } from '../../design/catalog';
import type { StationId } from '../../design/stations';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import type { Focus } from '../../three/phone/model';
import { fit, type View } from '../../three/view';
import { PanelPicture, SpeakerPicture, WaterPicture } from '../design/pictures/parts';
import { Photo } from '../home/Photo';
import { measure } from '../kit';
import { ChipLid } from './pictures/coreLid';

interface PresetPictureProps {
  station: StationId;
  /** Which of its ready-made answers. */
  id: string;
  /** The phone as the answer would make it. */
  phone: PhoneDesign;
}

/** Centimetres that fit in the picture of a shape, so a small phone looks small. */
const TALL = 18.5;
const WHOLE: View = { yaw: -0.5, pitch: 0.1, distance: fit(0, TALL), x: 0, y: 0, aspect: 1 };
/** The upper part of the back, near enough to tell glass from leather. */
const NEAR: View = {
  yaw: Math.PI - 0.5,
  pitch: 0.14,
  distance: fit(0, 9.5),
  x: 0,
  y: 3.6,
  aspect: 1,
};

/** What a ready-made answer looks like: the phone it makes, or the part that matters. */
export function PresetPicture({ station, id, phone }: PresetPictureProps) {
  switch (station) {
    case 'drawing':
      return <Shot phone={phone} view={WHOLE} />;
    case 'materials':
      return <Shot phone={phone} view={NEAR} />;
    case 'brand':
      return <Shot phone={phone} view="back" />;
    case 'optics':
      return <Shot phone={phone} view="camera" />;
    case 'display':
      return (
        <PanelPicture
          panel={pick(catalog.panels, phone.display.panel)}
          colour={phone.display.wallpaperColour}
        />
      );
    case 'core':
      return <ChipLid chip={pick(catalog.chips, phone.inside.chip)} />;
    case 'power':
      return <Cell mAh={phone.inside.battery} watts={phone.inside.charge} />;
    case 'software':
      return <Until year={phone.year + phone.software.support} />;
    case 'features': {
      const { body, details, inside, back } = phone;
      if (id === 'concert')
        return (
          <SpeakerPicture
            {...{ body, details, inside }}
            back={back.colour}
            speakers={inside.speakers}
          />
        );
      if (inside.water !== 'none')
        return <WaterPicture kind={inside.water} body={body} back={back.colour} />;
      return <Shot phone={phone} view="bottom" />;
    }
  }
}

function Shot({ phone, view }: { phone: PhoneDesign; view: Focus | View }) {
  const company = useGame((s) => s.company);
  // The answers all grow from one phone, so each needs a name of its own in the album.
  const { id: _id, updatedAt: _at, createdAt: _made, name: _name, ...looks } = phone;
  const design = { ...phone, id: JSON.stringify(looks), updatedAt: 0 };
  return <Photo design={design} company={company} view={view} width={176} height={176} />;
}

/** A battery as large as it is, next to the largest there may be, and its bolt. */
function Cell({ mAh, watts }: { mAh: number; watts: number }) {
  const size = 0.55 + 0.45 * Math.sqrt(Math.min(1, mAh / 7000));
  const [w, h] = [44 * size, 62 * size];
  return (
    <svg viewBox="0 0 80 80" aria-hidden>
      <rect x={40 - w * 0.2} y={36 - h / 2} width={w * 0.4} height={6} rx={1.5} fill="#c9a45c" />
      <rect x={40 - w / 2} y={41 - h / 2} width={w} height={h} rx={4} fill="#26292e" />
      <rect x={40 - w / 2} y={41 - h / 2} width={w} height={h * 0.2} rx={4} fill="var(--glow)" />
      <text
        x="40"
        y={41 + h * 0.13}
        textAnchor="middle"
        fontSize={12.5 * size}
        fontWeight="700"
        fill="#fff"
      >
        {measure(mAh)}
      </text>
      <text x="40" y={41 + h * 0.34} textAnchor="middle" fontSize={9.5 * size} fill="#cfd3d8">
        {watts} W
      </text>
    </svg>
  );
}

/** The last September in which the phone is still looked after. */
function Until({ year }: { year: number }) {
  return (
    <svg viewBox="0 0 80 80" aria-hidden>
      <rect x="13" y="17" width="54" height="50" rx="6" fill="#f6f1e7" />
      <path d="M13 32V23a6 6 0 0 1 6-6H61a6 6 0 0 1 6 6V32Z" fill="var(--glow)" />
      <path d="M27 12V22M53 12V22" stroke="#d9d2c4" strokeWidth="4" strokeLinecap="round" />
      <text x="40" y="29" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#1d1f2b">
        September
      </text>
      <text x="40" y="55" textAnchor="middle" fontSize="19" fontWeight="700" fill="#1d1f2b">
        {year}
      </text>
    </svg>
  );
}
