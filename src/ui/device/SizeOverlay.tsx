import { bodyPath } from '../../design/layout';
import { SectionHeading } from '../kit';
import { edgePath } from './outlines';
import { figuresOf, type Phone } from './phones';
import { dimensions, grams, mm, type Units } from './spec';
import { sizeWords } from './verdict';

/** Millimetres between the drawings, and above them for the figures. */
const GAP = 16;
const TOP = 13;

/** The outlines on top of each other and the edges in a row, all to one scale. */
export function SizeOverlay({ phones, units }: { phones: Phone[]; units: Units }) {
  const bodies = phones.map((p) => p.design.body);
  const wide = Math.max(...bodies.map((b) => b.width));
  const tall = Math.max(...bodies.map((b) => b.height));
  let at = wide;
  const edges = phones.map(({ design }) => {
    const x = at + GAP + design.camera.bump;
    at = x + design.body.thickness;
    return x;
  });
  const box = [-1, -TOP, at + 5, tall + TOP + 1];
  return (
    <section className="compare-section">
      <SectionHeading title="Size" hint="Front and edge, all to the same scale." />
      <svg
        className="compare-overlay"
        viewBox={box.join(' ')}
        role="img"
        aria-label={sizeWords(phones, units).join(' ')}
        style={{ aspectRatio: `${box[2]} / ${box[3]}` }}
      >
        {phones.map(({ id, design }, i) => {
          const { height, thickness } = design.body;
          return (
            <g key={id} data-line={i}>
              <path
                d={bodyPath(design)}
                transform={`translate(${wide / 2} ${tall - height / 2})`}
              />
              <path d={edgePath(design)} transform={`translate(${edges[i]} ${tall - height})`} />
              <text x={edges[i]! + thickness / 2} y={tall - height - 4} textAnchor="middle">
                {mm(thickness, units).split('\u00a0')[0]}
              </text>
            </g>
          );
        })}
      </svg>
      <ul className="compare-key">
        {phones.map((p, i) => (
          <li key={p.id}>
            <svg viewBox="0 0 28 12" width="28" height="12" aria-hidden data-line={i}>
              <path d="M1 6H27" />
            </svg>
            <span>
              <strong>{p.name}</strong>
              {dimensions(p.design, units)}, {grams(figuresOf(p.design).weight, units)}
            </span>
          </li>
        ))}
      </ul>
      {sizeWords(phones, units).map((text) => (
        <p key={text} className="compare-text">
          {text}
        </p>
      ))}
    </section>
  );
}
