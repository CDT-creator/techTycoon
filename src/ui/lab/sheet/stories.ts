import { drinkersOf, type Facts, typical } from '../../../design/engineering';
import { up } from '../../../design/engineering/maths';
import { BATTERY_WEIGHT } from '../../../design/engineering/measure';
import { addUp, inSteps, sidesOf } from '../../../design/engineering/rounding';
import type { PhoneDesign } from '../../../design/types';
import { factsOf, figuresOf } from '../../design/figures';
import { whyThickness } from '../../design/thinness';
import type { unitsFor } from '../../design/units';
import { inline } from '../../design/words';
import { measure, money } from '../../kit';
import type { ReadoutId } from '../Readouts';
import { finest } from './budgets';

type Units = ReturnType<typeof unitsFor>;

export interface StoryLine {
  label: string;
  /** For the length of its bar. */
  amount: number;
  text: string;
  /** The small things added up, or a limit rather than a share. */
  kind?: 'rest' | 'limit';
}
/** Where one figure comes from. */
export interface Story {
  /** The figure itself, large: "14.3 hours". */
  figure: string;
  /** What it is about, after the figure: "of mixed use". */
  about: string;
  /** One or two sentences on what it means for this phone. */
  says: string;
  /** What the lines add up to, or what they are. */
  heading: string;
  lines: StoryLine[];
}

const cm = (n: number) => measure(n, 0.1, 'cm³');
const watts = (n: number) => measure(n, 0.1, 'W');
/** How many lines are worth reading. The rest is added up. */
const MOST = 5;

type Part = Omit<StoryLine, 'text'>;

function longest(parts: Part[]): Part[] {
  const sorted = [...parts].sort((a, b) => b.amount - a.amount);
  if (sorted.length <= MOST + 1) return sorted;
  const rest = sorted.slice(MOST).reduce((sum, l) => sum + l.amount, 0);
  return [...sorted.slice(0, MOST), { label: 'Everything else', amount: rest, kind: 'rest' }];
}

/** Parts of the figure above them, which they add up to as written. */
function written(parts: Part[], step: number, text: (n: number) => string): StoryLine[] {
  const amounts = addUp(
    parts.map((p) => p.amount),
    step,
  );
  return parts.map((p, i) => ({ ...p, text: text(amounts[i]!) })).filter((_, i) => amounts[i]! > 0);
}

/** "3 g more than", "about as much as" the usual phone. */
function beside(ours: number, usual: number, step: number, say: (n: number) => string): string {
  const by = ours - usual;
  return Math.abs(by) < step
    ? 'about the same as'
    : `${say(Math.abs(by))} ${by > 0 ? 'more' : 'less'} than`;
}

function heatLines({ chip, load, carry }: Facts): StoryLine[] {
  const made = [
    { label: `The ${chip.name} at full speed`, amount: chip.power },
    { label: 'The radio', amount: load - chip.power },
  ];
  return [
    ...written(made, 0.1, watts),
    { label: 'What the phone can shed', amount: carry, text: watts(carry), kind: 'limit' },
  ];
}

export function storyOf(id: ReadoutId, d: PhoneDesign, u: Units): Story {
  const f = figuresOf(d);
  const facts = factsOf(d);
  const usual = typical(d.year);
  const held = Math.round(f.heat.held * 100);
  switch (id) {
    case 'hours': {
      const drinkers = drinkersOf(facts).map((d) => ({ label: d.label, amount: d.share * 100 }));
      return {
        figure: measure(facts.hours, 0.1, 'hours'),
        about: 'of mixed use',
        says: `That is ${beside(facts.hours, usual.hours, 0.3, (n) => measure(n, 0.1, 'hours'))} the usual phone of ${d.year}.`,
        heading: `What drinks its ${measure(facts.battery, 1, 'mAh')}`,
        lines: written(drinkers, 1, (n) => `${n}%`),
      };
    }
    case 'weight': {
      const battery =
        (facts.space.lines.find((l) => l.id === 'battery')?.volume ?? 0) * BATTERY_WEIGHT;
      const cooler = facts.cooling.weight;
      const parts = [
        {
          label: `Frame, ${inline(facts.back.name)} back, screen and board`,
          amount: facts.weight - battery - cooler,
        },
        { label: 'Battery', amount: battery },
        { label: `Cooling: ${inline(facts.cooling.name)}`, amount: cooler },
      ];
      return {
        figure: u.weight(facts.weight),
        about: 'in the hand',
        says: `That is ${beside(facts.weight, usual.weight, 2, u.weight)} the usual phone of ${d.year}.`,
        heading: 'What weighs',
        lines: written(parts, finest(u).weight, u.weight),
      };
    }
    case 'thickness': {
      const { needs, body } = facts;
      const line = (label: string, amount: number) => ({
        label,
        amount,
        text: u.thick(up(amount)),
      });
      const [need, have] = sidesOf(f.thinnest, body.thickness, finest(u).thick);
      return {
        figure: u.thick(body.thickness),
        about: 'thick',
        says:
          need > have
            ? `That is ${u.thick(need - have)} too thin. ${whyThickness(facts)}`
            : need < have
              ? `The insides only need ${u.thick(need)}. ${whyThickness(facts)}`
              : `It cannot be thinner. ${whyThickness(facts)}`,
        heading: 'What each thing needs',
        lines: [
          line('Room for the parts', needs.space),
          line('Screen, board and back', needs.layers),
          line('Deepest lens', needs.camera),
          line('Charging port', needs.port),
          line('Headphone socket', needs.socket),
          line('Stylus', needs.stylus),
        ]
          .filter((l) => l.amount > 0)
          .sort((a, b) => b.amount - a.amount),
      };
    }
    case 'heat': {
      const spare = inSteps(facts.carry, 0.1) - inSteps(facts.load, 0.1);
      // The two can look alike as they are written, and only one of them slows the chip down.
      const much = Math.abs(spare) < 0.05 ? 'a little' : watts(Math.abs(spare));
      return {
        figure: measure(f.heat.skin, 1, '°C'),
        about: 'at the back',
        says:
          held < 100
            ? `After half an hour of a hard game. It makes ${much} more than it can shed, so the chip slows down to ${held}% of its speed.`
            : spare > 0.05
              ? `After half an hour of a hard game. It could shed ${much} more, so the chip never has to slow down.`
              : 'After half an hour of a hard game. It sheds just as much as it makes, so the chip never has to slow down.',
        heading: 'Heat made, and heat shed',
        lines: heatLines(facts),
      };
    }
    case 'speed':
      return {
        figure: `${held}%`,
        about: 'of its speed held',
        says:
          held === 100
            ? `The ${facts.chip.name} runs flat out for as long as the battery lasts.`
            : `Cold, the ${facts.chip.name} gives all it has. Warm, it has to settle for ${held}% of that.`,
        heading: 'Heat made, and heat shed',
        lines: heatLines(facts),
      };
    case 'space': {
      const [used, total] = sidesOf(f.space.used, f.space.total, 0.1);
      return {
        figure: `${measure(used, 0.1)} of ${cm(total)}`,
        about: 'filled',
        says:
          used > total
            ? `The parts need ${cm(used - total)} more than there is.`
            : `${cm(total - used)} is empty. A larger or thicker body holds more.`,
        heading: 'What takes the space',
        lines: written(
          longest(f.space.lines.map((l) => ({ label: l.label, amount: l.volume }))),
          0.1,
          cm,
        ),
      };
    }
    case 'cost':
      return {
        figure: money(f.cost.total),
        about: 'to make one',
        says: 'With every part, the box and the work of putting it together.',
        heading: 'Where the money goes',
        lines: written(longest(f.cost.lines), 0.01, money),
      };
  }
}
