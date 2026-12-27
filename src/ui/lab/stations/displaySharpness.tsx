import { catalog, pick } from '../../../design/catalog';
import { factsOf } from '../../design/figures';
import { patch } from '../../design/panel';
import { LoupePicture, MotionLane, SLOWER } from '../../design/pictures/parts';
import { inline } from '../../design/words';
import { measure, NotYet } from '../../kit';
import { Dial } from '../Dial';
import type { StationProps } from '../station';
import { fastest } from './displayRules';
import { testCard, useShow } from './displayShow';

const resolutions = catalog.resolutions.toSorted((a, b) => a.across - b.across);
const speeds = catalog.refresh.toSorted((a, b) => a.value - b.value);
const lines = (n: number) => `${measure(n)} lines`;

/** How many dots there are, and how often they change. */
export function SharpnessPage({ design, edit }: StationProps) {
  const { display, name, year } = design;
  const { screen, usual, hours } = factsOf(design);
  const panel = pick(catalog.panels, display.panel);
  const chosen = pick(catalog.resolutions, display.resolution);
  const speed = catalog.refresh.find((r) => r.value === display.refresh);
  const ppi = Math.round(screen.ppi);
  const rates = speeds.filter((r) => r.year <= year || r === speed);
  const calm = factsOf(patch('display', { refresh: 60 })(design)).hours - hours;
  useShow(testCard);
  return (
    <>
      <figure className="display-loupe">
        <LoupePicture ppi={ppi} kind={panel.kind} colour={display.wallpaperColour} />
        <figcaption>
          <b className="figure">{ppi}</b> pixels per inch on {screen.diagonal.toFixed(1)} inches.
          The usual phone of {year} has {Math.round(usual.ppi)}.
        </figcaption>
      </figure>
      <Dial
        label="Resolution"
        dial="resolution"
        design={design}
        edit={edit}
        note={`Changed how sharp the screen of ${name} is`}
        value={chosen.across}
        stops={resolutions
          .filter((r) => r.year <= year || r === chosen)
          .map((r) => ({ value: r.across, label: r.name }))}
        format={lines}
      />
      <p className="display-note">
        {!chosen.name.endsWith('lines') && `${chosen.name}. `}
        {chosen.blurb.replace(/^\d+ lines\. /, '')}
      </p>
      {/* For ten years there was only one speed, and nothing to choose. */}
      {rates.length > 1 && (
        <>
          <Dial
            label="Refresh rate"
            dial="refresh"
            design={design}
            edit={edit}
            note={`Changed how smooth the screen of ${name} is`}
            value={display.refresh}
            stops={rates.map((r) => ({ value: r.value, label: `${r.value} Hz` }))}
            most={{
              value: fastest(panel, year),
              why: `The ${inline(panel.name)} stops at ${panel.maxRefresh} Hz.`,
            }}
            format={(n) => `${n} Hz`}
          />
          <div className="display-lanes">
            {display.refresh > 60 && (
              <>
                <span className="figure">60 Hz</span>
                <MotionLane hertz={60} colour={display.wallpaperColour} />
              </>
            )}
            <span className="figure">{display.refresh} Hz</span>
            <MotionLane hertz={display.refresh} colour={display.wallpaperColour} />
          </div>
          <p className="display-note">
            {display.refresh} Hz is {display.refresh} pictures a second. {speed?.blurb}{' '}
            {calm > 0.05 && `It costs ${calm.toFixed(1)} hours of use. `}
            Shown {SLOWER} times slower.
          </p>
        </>
      )}
      <NotYet
        items={[
          ...resolutions
            .filter((r) => r.year > year)
            .map((r) => ({ ...r, name: `${lines(r.across)}` })),
          ...speeds
            .filter((r) => r.year > year)
            .map((r) => ({ ...r, id: `hz${r.value}`, name: `${r.value} Hz` })),
        ]}
      />
    </>
  );
}
