import { ChevronRight } from 'lucide-react';
import { type CSSProperties, useMemo } from 'react';
import { bestOf, dateText, type Product, today } from '../../../business';
import { catalog, pick } from '../../../design/catalog';
import { imperial } from '../../../design/engineering';
import { inline } from '../../../design/engineering/words';
import type { BoxDesign, PhoneDesign } from '../../../design/types';
import { useGame } from '../../../state/store';
import type { PhoneModel } from '../../../three/phone/model';
import { Mark } from '../../box/Mark';
import { posterLines } from '../../box/unbox/captions';
import { Button } from '../../kit';
import { useRoom } from '../../lab/Backroom';
import { Flashes } from './Flashes';
import { Haze } from './Haze';
import './reveal.css';
import { type Beat, closeUp } from './takes';
import { useHold } from './useHold';
import { useReveal } from './useReveal';

const LIDS: Record<BoxDesign['style'], string> = {
  lid: 'A lift-off lid',
  sleeve: 'A sleeve',
  drawer: 'A drawer',
  magnetic: 'A magnetic flap',
  tube: 'A tube',
  slim: 'A slim box',
};
/** What the hall is like, for the first launch of a company and for those after it. */
const HALLS = [
  'The hall is nearly full.',
  'They came back, and brought others.',
  'Every seat is taken.',
  'People are standing at the back.',
];

/** The words change sides from one picture to the next. The box stands in the middle, as the price will. */
const LEFT: readonly Beat[] = ['second', 'box'];

interface RevealProps {
  product: Product;
  design: PhoneDesign;
  model: PhoneModel | null;
  /** Whether the company has done this before. Then a long press skips the evening. */
  again: boolean;
  onDone(): void;
}

/** The evening on which a phone is shown: one beat for each tap, and then its name. */
export function Reveal({ product, design, model, again, onDone }: RevealProps) {
  const company = useGame((s) => s.company);
  const metric = useGame((s) => s.settings.units === 'metric');
  const business = useGame((s) => s.business!);
  useRoom('stage');
  const best = useMemo(() => bestOf(product, design), [product, design]);
  const { beat, ready, last, next } = useReveal(model, design, company, best);
  const { holding, ...hold } = useHold(last ? null : next, again ? onDone : null);

  const words = (text: string) => (metric ? text : imperial(text));
  const line = best[closeUp(beat)];
  const nth = business.products.indexOf(product);
  const date = today({ opened: business.opened, day: product.launched });
  return (
    <div className="reveal" data-beat={beat} data-side={LEFT.includes(beat) ? 'left' : undefined}>
      <Haze beat={beat} />
      <Flashes when={beat === 'dawn' ? 'some' : beat === 'name' ? 'many' : null} />
      {!last && (
        <button
          type="button"
          className="reveal-tap"
          aria-label={beat === 'hall' ? 'Turn down the lights' : 'Go on'}
          disabled={!ready}
          autoFocus
          {...hold}
        />
      )}
      <div className="reveal-words" role="status" key={beat}>
        {beat === 'hall' && (
          <div className="reveal-hall">
            <small>
              {date.weekday}, {dateText(date)}
            </small>
            <h1>{HALLS[Math.min(nth, HALLS.length - 1)]}</h1>
            <p>Nobody here has seen {design.name} yet.</p>
          </div>
        )}
        {beat === 'dawn' && <p className="reveal-presents">{company?.name} presents</p>}
        {line && (
          <div className="reveal-best">
            <Big text={words(line.big)} />
            <p>{words(line.line)}</p>
          </div>
        )}
        {beat === 'box' && (
          <div className="reveal-best">
            <Big text="Its box" />
            <p>
              {LIDS[design.box.style]}, in {inline(pick(catalog.stocks, design.box.stock).name)}.
            </p>
          </div>
        )}
      </div>
      {last && (
        <>
          <div className="reveal-name">
            <span>
              <Mark company={company} />
              {company?.name}
            </span>
            <Name text={design.name} />
          </div>
          <div className="reveal-price">
            <b className="figure">${product.price.toLocaleString('en-GB')}</b>
            <p>
              Designed by <strong>{company?.founder}</strong>
            </p>
          </div>
        </>
      )}
      <footer className="reveal-foot">
        {last ? (
          <Button kind="primary" autoFocus iconEnd={ChevronRight} onClick={onDone}>
            Read what they write
          </Button>
        ) : (
          <span className="reveal-hint" key={beat}>
            {beat === 'hall' ? 'Tap to turn down the lights' : 'Tap to go on'}
            {again && (
              <i data-on={holding || undefined}>
                <u /> Hold to skip
              </i>
            )}
          </span>
        )}
      </footer>
    </div>
  );
}

/** The name in up to three lines, as large as its side of the stage allows. */
function Name({ text }: { text: string }) {
  const lines = posterLines(text);
  const longest = Math.max(3, ...lines.map((l) => l.length));
  return (
    <h1 style={{ '--longest': longest, '--lines': lines.length } as CSSProperties}>
      {lines.map((line) => (
        <span key={line}>{line} </span>
      ))}
    </h1>
  );
}

/** As large as it goes on its side of the picture: long words in smaller letters. */
function Big({ text }: { text: string }) {
  const longest = Math.max(...text.split(/ /).map((w) => w.length));
  const lines = Math.max(1, Math.ceil(text.length / 16));
  const size = Math.min(1, 9 / longest, lines > 2 ? 0.5 : lines > 1 ? 0.66 : 13 / text.length);
  return (
    <b className="figure" style={{ '--size': size } as CSSProperties}>
      {text}
    </b>
  );
}
