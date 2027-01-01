import { Gauge } from 'lucide-react';
import { useMemo } from 'react';
import { useGame } from '../../../state/store';
import { Copyable } from '../../home/settings/Copyable';
import { version } from '../../home/settings/version';
import { Button } from '../../kit';
import { Row } from '../Row';
import { asText, type Facts, lookInside } from '../run/look';
import { useFrames } from '../useFrames';

/** What the game knows and does not tell, to read here or to send with a report. */
export function Look() {
  const { count, counting, result, ready } = useFrames();
  const state = useGame();
  const { business } = state;
  const facts = useMemo(
    () => (business ? lookInside({ ...state, business }) : []),
    [state, business],
  );
  const speed = result
    ? `${result.fps} frames a second, slowest ${result.slowest}, ${result.triangles.toLocaleString('en-GB')} triangles in ${result.calls} draws`
    : 'not counted';
  const report: Facts[] = [
    { title: `Tech Dynasty ${version}`, lines: [['Speed', speed]] },
    ...facts,
  ];
  return (
    <>
      <Row name="Speed" hint={counting ? 'Counting for three seconds.' : speed}>
        <Button icon={Gauge} disabled={!ready || counting} onClick={count}>
          Count the frames of this screen
        </Button>
      </Row>
      {facts.map(({ title, lines }) => (
        <section key={title} className="dev-facts" aria-label={title}>
          <h3>{title}</h3>
          <dl>
            {lines.map(([name, value]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
      <Copyable
        label="All of it, for a report"
        text={asText(report)}
        rows={4}
        action="Copy as text"
      />
    </>
  );
}
