import { type Figures, typical } from '../../../../design/engineering';
import type { PhoneDesign } from '../../../../design/types';
import { measure, SectionHeading } from '../../../kit';
import { factsOf } from '../../figures';
import { useUnits } from '../../units';

const memory = (gb: number) =>
  gb < 1
    ? measure(Math.round(gb * 1024), 1, 'MB')
    : measure(gb, Number.isInteger(gb) ? 1 : 0.1, 'GB');

/** This phone beside what buyers are used to in its year. */
export function Usual({ design, figures }: { design: PhoneDesign; figures: Figures }) {
  const { thick, weight } = useUnits();
  const usual = typical(design.year);
  const { screen } = factsOf(design);
  const inches = (n: number) => measure(n, 0.1, 'in');
  const hours = (n: number) => measure(n, 0.1, 'h');
  const dots = (n: number) => measure(Math.round(n), 1, 'ppi');
  const rows: [string, string, string][] = [
    ['Screen', inches(screen.diagonal), inches(usual.diagonal)],
    ['Sharpness', dots(screen.ppi), dots(usual.ppi)],
    ['Battery life', hours(figures.battery.hours), hours(usual.hours)],
    ['Memory', memory(design.inside.ram), memory(usual.ram)],
    ['Thickness', thick(design.body.thickness), thick(usual.thickness)],
    ['Weight', weight(figures.weight), weight(usual.weight)],
  ];
  return (
    <section className="design-stack">
      <SectionHeading title={`Next to the usual phone of ${design.year}`} />
      <table className="design-usual">
        <thead>
          <tr>
            <th scope="col">
              <span className="visually-hidden">Figure</span>
            </th>
            <th scope="col">{design.name}</th>
            <th scope="col">Usual</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, mine, theirs]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td className="figure">{mine}</td>
              <td className="figure">{theirs}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="design-lead">
        In a long game it keeps {Math.round(figures.heat.held * 100)}% of its speed, and the back
        reaches {Math.round(figures.heat.skin)} °C.
      </p>
    </section>
  );
}
