import { memo, type ReactNode, type RefObject, useEffect, useRef, useState } from 'react';
import type { Material } from '../../../design/catalog/types';
import type { Company, Finish, Hex, PhoneDesign } from '../../../design/types';
import { FlatBack } from '../../lab/pictures/bodyBack';
import { LogoSketch } from '../../lab/pictures/bodyLogo';
import { type Part, showColour } from '../paint';
import './Photo.css';
import { backKey, logoPhoto, patternPhoto, samplePhoto } from './samples';
import { shelfPhoto } from './samplesShelf';

interface PhotoProps {
  /** Everything the picture depends on. A new one is taken when this changes. */
  id: string;
  take(): Promise<string>;
  /** Stands in until the picture is ready. */
  colour: Hex;
  /** A quick drawing to stand in, where one colour would say too little. */
  sketch?: ReactNode;
}

/** How long a colour has to stay put before pictures in it are taken again. */
const SETTLE = 220;

/**
 * A picture that is taken once its card is near the screen. When something
 * changes, the old one stays up until the new one is ready.
 */
const Photo = memo(
  function Photo({ id, take, colour, sketch }: PhotoProps) {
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
      <span ref={spot} className="photo" style={url ? undefined : { background: colour }}>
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
      { rootMargin: '240px' },
    );
    watch.observe(spot.current!);
    return () => watch.disconnect();
  }, [spot]);
  return near;
}

interface SampleProps {
  part: Part;
  material: string;
  finish: Finish;
  colour: Hex;
}

/** A material as it lies on the shelf. Its picture was taken beforehand, so it is there at once. */
export function ShelfSample({ part, material }: { part: Part; material: Material }) {
  const url = shelfPhoto(part, material.id);
  if (url)
    return (
      <span className="photo">
        <img src={url} alt="" decoding="async" />
      </span>
    );
  return (
    <Sample
      part={part}
      material={material.id}
      finish={material.finishes[0]!}
      colour={showColour(material)}
    />
  );
}

/** A piece of a material, photographed. */
export const Sample = ({ part, material, finish, colour }: SampleProps) => (
  <Photo
    id={`${part} ${material} ${finish} ${colour}`}
    colour={colour}
    take={() => samplePhoto(part, material, finish, colour)}
  />
);

/** The design's own back with a pattern on it. */
export const PatternSample = ({ design }: { design: PhoneDesign }) => (
  <Photo
    id={JSON.stringify([design.body.width, design.body.height, design.back])}
    colour={design.back.colour}
    sketch={<FlatBack design={design} />}
    take={() => patternPhoto(design)}
  />
);

interface LogoShotProps {
  design: PhoneDesign;
  company: Company | null;
  /** Only the logo, rather than the whole back. */
  close?: boolean;
}

/** The finished back, for seeing where the logo sits and how it is made. */
export const LogoShot = ({ design, company, close = false }: LogoShotProps) => (
  <Photo
    id={`${close} ${backKey(design, company)}`}
    colour={design.back.colour}
    sketch={<LogoSketch design={design} company={company} />}
    take={() => logoPhoto(design, company, close)}
  />
);
