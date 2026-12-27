import { memo, type ReactNode, type RefObject, useEffect, useRef, useState } from 'react';
import type { Company, Finish, Hex, PhoneDesign } from '../../../design/types';
import { FlatBack } from '../../lab/pictures/bodyBack';
import { LogoSketch } from '../../lab/pictures/bodyLogo';
import type { Part } from '../paint';
import { BackFace } from './phone';
import './Photo.css';
import { backKey, logoPhoto, patternPhoto, samplePhoto } from './samples';
import { shelfPhoto } from './samplesShelf';

interface PhotoProps {
  /** Everything the picture depends on. A new one is taken when this changes. */
  id: string;
  take(): Promise<string>;
  /** A quick drawing that stands in until the picture is ready. */
  sketch: ReactNode;
  /** What the drawing lies on. */
  ground?: Hex;
}

/** How long a colour has to stay put before pictures in it are taken again. */
const SETTLE = 220;

/**
 * A picture that is taken once its card is near the screen. When something
 * changes, the old one stays up until the new one is ready.
 */
const Photo = memo(
  function Photo({ id, take, sketch, ground }: PhotoProps) {
    const spot = useRef<HTMLSpanElement>(null);
    const [url, setUrl] = useState('');
    const near = useNear(spot);
    const first = !url;
    useEffect(() => {
      if (!near) return undefined;
      let gone = false;
      const timer = setTimeout(
        () =>
          take().then(
            (u) => gone || setUrl(u),
            () => {},
          ),
        first ? 0 : SETTLE,
      );
      return () => {
        gone = true;
        clearTimeout(timer);
      };
      // The id says when the picture would come out differently.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [near, id]);
    return (
      <span ref={spot} className="photo" style={url ? undefined : { background: ground }}>
        {url ? <img src={url} alt="" /> : sketch}
      </span>
    );
  },
  (a, b) => a.id === b.id,
);

function useNear(spot: RefObject<HTMLElement | null>): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const watch = new IntersectionObserver(
      ([seen]) => {
        if (!seen?.isIntersecting) return;
        setNear(true);
        watch.disconnect();
      },
      // The panel is what cuts the cards off, so the margin has to be the panel's.
      { scrollMargin: '400px' },
    );
    watch.observe(spot.current!);
    return () => watch.disconnect();
  }, [spot]);
  return near;
}

interface ShelfProps {
  part: Part;
  material: string;
  colour: Hex;
}

/**
 * A material as it lies on the shelf, in any colour. Its picture was taken beforehand in
 * grey and lies over the colour like light and shade, so it is there at once.
 */
export function ShelfSample({ part, material, colour }: ShelfProps) {
  const url = shelfPhoto(part, material);
  return (
    <span className="photo photo-shelf" style={{ background: colour, maskImage: `url("${url}")` }}>
      <img src={url} alt="" decoding="async" />
    </span>
  );
}

/** The same with a finish of your choice, which takes a photograph of its own. */
export const Sample = ({ finish, ...shelf }: ShelfProps & { finish: Finish }) => (
  <Photo
    id={`${shelf.part} ${shelf.material} ${finish} ${shelf.colour}`}
    sketch={<ShelfSample {...shelf} />}
    take={() => samplePhoto(shelf.part, shelf.material, finish, shelf.colour)}
  />
);

/** The design's own back with a pattern on it. */
export const PatternSample = ({ design }: { design: PhoneDesign }) => (
  <Photo
    id={JSON.stringify([design.body.width, design.body.height, design.back])}
    ground={design.back.colour}
    sketch={<FlatBack design={design} />}
    take={() => patternPhoto(design)}
  />
);

interface BackShotProps {
  design: PhoneDesign;
  company: Company | null;
}

/** The logo from close by, for seeing how it is made. */
export const LogoShot = ({ design, company }: BackShotProps) => (
  <Photo
    id={`logo ${backKey(design, company)}`}
    ground={design.back.colour}
    sketch={<LogoSketch design={design} company={company} />}
    take={() => logoPhoto(design, company, true)}
  />
);

/** The whole finished back, cut out so that it can stand on anything. */
export const BackShot = ({ design, company }: BackShotProps) => (
  <Photo
    id={`rear ${backKey(design, company)}`}
    sketch={<BackFace design={design} />}
    take={() => logoPhoto(design, company, false)}
  />
);
