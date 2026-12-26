import {
  createContext,
  type ReactNode,
  use,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useStudio } from '../../../app/studio';
import type {
  BoxArt,
  BoxDesign,
  BoxPattern,
  BoxStyle,
  Company,
  PhoneDesign,
} from '../../../design/types';
import type { Dress } from '../looks';
import { Booth, holdPictures } from './booth';
import { type Portraits, portraits, proof } from './proofs';
import { lookShot, printShot, ribbonShot, sealShot, styleShot, trayShot } from './shots';

interface Pictures {
  booth: Booth | null;
  /** The design a moment after the last change, so a slider does not ask for a hundred pictures. */
  design: PhoneDesign;
  company: Company | null;
}
const Context = createContext<Pictures | null>(null);
const usePictures = () => use(Context)!;

/** Milliseconds without a change before pictures are taken again. */
const SETTLED = 260;

function useSettled<T>(value: T): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), SETTLED);
    return () => clearTimeout(timer);
  }, [value]);
  return settled;
}

export function PictureProvider(p: {
  design: PhoneDesign;
  company: Company | null;
  children: ReactNode;
}) {
  const { studio } = useStudio();
  const { company } = p;
  const [booth, setBooth] = useState<Booth | null>(null);
  useEffect(() => {
    if (!studio) return undefined;
    const b = new Booth(studio, company, p.design);
    // The box itself comes first.
    holdPictures(700);
    setBooth(b);
    return () => b.dispose();
    // Nothing on this screen changes the phone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studio, company, p.design.id]);
  useEffect(() => holdPictures(500), [p.design]);
  useEffect(() => {
    const touches = ['pointerdown', 'pointermove', 'touchmove', 'wheel', 'scroll'] as const;
    const hold = () => holdPictures(260);
    const options = { capture: true, passive: true };
    for (const type of touches) addEventListener(type, hold, options);
    return () => {
      for (const type of touches) removeEventListener(type, hold, options);
    };
  }, []);
  const design = useSettled(p.design);
  const value = useMemo(() => ({ booth, design, company }), [booth, design, company]);
  return <Context value={value}>{p.children}</Context>;
}

/** Shows the last picture until the next one is ready, and fades the first one in. */
function Photo({ take, stamp }: { take(booth: Booth): Promise<string>; stamp: string }) {
  const { booth } = usePictures();
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!booth) return undefined;
    let wanted = true;
    take(booth)
      .then((next) => wanted && next && setUrl(next))
      // A picture that fails leaves its card with a name and words.
      .catch(() => undefined);
    return () => {
      wanted = false;
    };
    // The stamp stands for everything `take` uses.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [booth, stamp]);
  return url ? <img className="box-photo" src={url} alt="" draggable={false} /> : <i />;
}

type BoxPhotoProps =
  | { kind: 'style'; id: BoxStyle }
  | { kind: 'tray'; id: BoxDesign['tray'] }
  | { kind: 'seal'; id: BoxDesign['seal'] }
  | { kind: 'print'; id: BoxDesign['print'] }
  | { kind: 'ribbon'; id: 'with' | 'without' };

/** The player's own box with one thing changed. */
export function BoxPhoto(p: BoxPhotoProps) {
  const { design } = usePictures();
  const shot = useMemo(() => {
    switch (p.kind) {
      case 'style':
        return styleShot(design, p.id);
      case 'tray':
        return trayShot(design, p.id);
      case 'seal':
        return sealShot(design, p.id);
      case 'print':
        return printShot(design, p.id);
      case 'ribbon':
        return ribbonShot(design, p.id === 'with');
    }
  }, [design, p.kind, p.id]);
  return <Photo stamp={shot.key} take={(booth) => booth.boxShot(shot)} />;
}

export function LookPhoto({ dress }: { dress: Dress }) {
  const { design } = usePictures();
  // The box as it is now makes no difference to a whole look.
  const shot = lookShot(design, dress);
  return <Photo stamp={shot.key} take={(booth) => booth.boxShot(shot)} />;
}

export function ThingPhoto({ id }: { id: string }) {
  const { design } = usePictures();
  const { frame, box } = design;
  return (
    <Photo
      stamp={`${id} ${frame.colour} ${box.colour}`}
      take={(booth) => booth.thingShot(id, design)}
    />
  );
}

export function PaperPhoto({ stock }: { stock: string }) {
  const { colour } = usePictures().design.box;
  return <Photo stamp={`${stock} ${colour}`} take={(booth) => booth.paperShot(stock, colour)} />;
}

const NONE: Portraits = { front: null, back: null };

/** The phone's own pictures for the flat prints. */
export function usePortraits(): Portraits {
  const { design, company } = usePictures();
  const [taken, setTaken] = useState(NONE);
  useEffect(() => {
    let wanted = true;
    portraits(design, company)
      .then((p) => wanted && setTaken(p))
      .catch(() => undefined);
    return () => {
      wanted = false;
    };
    // Nothing on this screen changes the phone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [design.id, company]);
  return taken;
}

type ProofProps = { from: Portraits } & (
  { art: BoxArt; pattern?: undefined } | { pattern: BoxPattern; art?: undefined }
);

/** A flat print of the front with other artwork, or a sample of a pattern by itself. */
export function Proof({ art, pattern, from }: ProofProps) {
  const { design, company } = usePictures();
  const now = useDeferredValue(design);
  const { colour, accent, stock, print, room, style, art: main, pattern: behind } = now.box;
  const src = useMemo(
    () => {
      if (art) return proof(now, company, from, { art, pattern: behind });
      return proof(now, company, from, { art: main === 'pattern' ? 'pattern' : 'blank', pattern });
    },
    // Only what the print shows. Everything else on the design may change freely.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      colour,
      accent,
      stock,
      print,
      room,
      style,
      main,
      behind,
      now.name,
      company,
      from,
      art,
      pattern,
    ],
  );
  return <img className={art && 'box-proof'} src={src} alt="" draggable={false} />;
}
