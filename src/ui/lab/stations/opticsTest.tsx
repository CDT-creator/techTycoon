import { ChevronsLeftRight, Moon, Sun } from 'lucide-react';
import { type CSSProperties, useMemo, useRef, useState } from 'react';
import { sound } from '../../../audio';
import { catalog, pick } from '../../../design/catalog';
import type { Lens } from '../../../design/catalog/types';
import type { Show } from '../../../three/phone/screen';
import { levelOf, SamplePicture, type Seen } from '../../design/pictures/parts';
import { inline } from '../../design/words';
import { ChipRow, Icon } from '../../kit';
import { useSlide } from '../../kit/useSlide';
import { Meter } from '../Meter';
import type { StationProps } from '../station';
import { useShow } from './displayShow';
import { asSeenBy, type Rival, rivalLens, shortName, useOptics } from './opticsRules';
import { paintViewfinder } from './opticsViewfinder';

const zoomOf = (l: Lens, i: number) => (l.type === 'wide' ? '1' : shortName(l, i).replace('x', ''));

/** One picture of the harbour, taken with this phone and held up against another. */
export function TestPage({ design }: StationProps) {
  const { camera, year } = design;
  const { at: wanted, night } = useOptics();
  const lenses = useMemo(
    () => camera.lenses.map((id) => pick(catalog.lenses, id)),
    [camera.lenses],
  );
  const at = Math.min(wanted, lenses.length - 1);
  /** Places in the camera from the widest view to the longest, as on any phone. */
  const zooms = lenses.map((_, i) => i).toSorted((a, b) => lenses[a]!.zoom - lenses[b]!.zoom);
  const lens = lenses[at]!;
  const main = lenses.find((l) => l.type === 'wide');
  const sides = useMemo(() => {
    const list: { id: Rival | 'crop'; label: string; lens: Seen | null; says: string }[] = [
      {
        id: 'usual',
        label: `Usual in ${year}`,
        lens: rivalLens(lens, 'usual', year),
        says: 'What most people carry',
      },
      {
        id: 'best',
        label: 'The best',
        lens: rivalLens(lens, 'best', year),
        says: 'As good as it gets',
      },
      {
        id: 'past',
        label: 'Five years ago',
        lens: rivalLens(lens, 'past', year),
        says: `The best of ${year - 5}`,
      },
    ];
    // What a long lens is for: the alternative is to cut out the middle of the main picture.
    if (main && lens.zoom > 1)
      list.unshift({
        id: 'crop',
        label: 'Without it',
        lens: asSeenBy(main, lens),
        says: 'The main camera, cropped in',
      });
    return list.filter((s) => s.lens);
  }, [lens, main, year]);
  const [against, setAgainst] = useState<Rival | 'crop'>('usual');
  const other = sides.find((s) => s.id === against) ?? sides[0]!;
  const finder: Show = {
    name: `finder ${lens.id} ${at} ${night} ${camera.lenses.length}`,
    by: (d) => `${d.camera.lenses}`,
    paint: (c, w, h) =>
      paintViewfinder(c, w, h, {
        year,
        lens,
        night,
        zooms:
          lenses.length > 1
            ? zooms.map((i) => ({ label: zoomOf(lenses[i]!, i), on: i === at }))
            : [],
      }),
  };
  useShow(finder);
  return (
    <>
      <Compare mine={lens} other={other?.lens ?? lens} night={night} says={other?.says ?? ''}>
        <div className="optics-zooms" role="radiogroup" aria-label="Lens">
          {lenses.length > 1 &&
            zooms.map((i) => (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={i === at}
                aria-label={lenses[i]!.name}
                onClick={() => {
                  sound('tick');
                  useOptics.setState({ at: i });
                }}
              >
                {zoomOf(lenses[i]!, i)}
              </button>
            ))}
        </div>
        <button
          type="button"
          className="optics-time"
          aria-pressed={night}
          aria-label={night ? 'Take it by day' : 'Take it by night'}
          onClick={() => {
            sound('tap');
            useOptics.setState({ night: !night });
          }}
        >
          <Icon of={night ? Moon : Sun} size={18} />
        </button>
      </Compare>
      <div>
        <ChipRow
          label="Hold it up against"
          options={sides.map(({ id, label }) => ({ id, label }))}
          value={other?.id ?? 'usual'}
          onChange={(id) => {
            sound('tick');
            setAgainst(id);
          }}
        />
      </div>
      <Meter
        label={`The ${inline(lens.name)} by day`}
        value={levelOf(lens.quality)}
        max={1}
        text={`${(levelOf(lens.quality) * 10).toFixed(1)} of 10`}
      />
      <Meter
        label="After dark"
        value={levelOf(lens.quality) ** 2}
        max={1}
        text={`${(levelOf(lens.quality) ** 2 * 10).toFixed(1)} of 10`}
        note={lens.blurb}
      />
    </>
  );
}

interface CompareProps {
  mine: Seen;
  other: Seen;
  night: boolean;
  says: string;
  children: React.ReactNode;
}

/** Two pictures of the same thing with a line between them that can be dragged. */
function Compare({ mine, other, night, says, children }: CompareProps) {
  const track = useRef<HTMLDivElement>(null);
  const [split, setSplit] = useState(0.5);
  const { area, held, onKeyDown } = useSlide({
    track,
    value: split,
    min: 0,
    max: 1,
    step: 0.01,
    set: setSplit,
  });
  return (
    <figure className="optics-compare" data-held={held || undefined}>
      <div ref={track} style={{ '--split': split } as CSSProperties} {...area}>
        <SamplePicture lens={mine} night={night} width={320} />
        <span>
          <SamplePicture lens={other} night={night} width={320} />
        </span>
        <b
          role="slider"
          tabIndex={0}
          aria-label="Line between the two pictures"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(split * 100)}
          onKeyDown={onKeyDown}
        >
          <i>
            <Icon of={ChevronsLeftRight} size={18} />
          </i>
        </b>
      </div>
      {children}
      <figcaption>
        <span>{says}</span>
        <span>Yours</span>
      </figcaption>
    </figure>
  );
}
