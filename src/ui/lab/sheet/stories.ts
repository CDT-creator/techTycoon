import { type Facts, typical } from '../../../design/engineering';
import { BATTERY_WEIGHT } from '../../../design/engineering/measure';
import { REST } from '../../../design/engineering/typical';
import type { PhoneDesign } from '../../../design/types';
import { factsOf, figuresOf } from '../../design/figures';
import { whyThickness } from '../../design/thinness';
import type { unitsFor } from '../../design/units';
import { inline } from '../../design/words';
import { measure, money } from '../../kit';
import type { ReadoutId } from '../Readouts';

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

function longest(lines: StoryLine[], text: (n: number) => string): StoryLine[] {
  const sorted = [...lines].sort((a, b) => b.amount - a.amount);
  if (sorted.length <= MOST + 1) return sorted;
  const rest = sorted.slice(MOST).reduce((sum, l) => sum + l.amount, 0);
  return [
    ...sorted.slice(0, MOST),
    { label: 'Everything else', amount: rest, text: text(rest), kind: 'rest' },
  ];
}

/** "3 g more than", "about as much as" the usual phone. */
function beside(ours: number, usual: number, step: number, say: (n: number) => string): string {
  const by = ours - usual;
  return Math.abs(by) < step
    ? 'about the same as'
    : `${say(Math.abs(by))} ${by > 0 ? 'more' : 'less'} than`;
}

function heatLines({ chip, load, carry }: Facts): StoryLine[] {
  return [
    { label: `The ${chip.name} at full speed`, amount: chip.power, text: watts(chip.power) },
    { label: 'The radio', amount: load - chip.power, text: watts(load - chip.power) },
    { label: 'What the phone can shed', amount: carry, text: watts(carry), kind: 'limit' },
  ];
}

export function storyOf(id: ReadoutId, d: PhoneDesign, u: Units): Story {
  const f = figuresOf(d);
  const facts = factsOf(d);
  const usual = typical(d.year);
  switch (id) {
    case 'hours': {
      const { screen, chip, radio } = facts.drains;
      const all = screen + chip + radio + REST;
      const line = (label: string, amount: number) => ({
        label,
        amount,
        text: `${Math.round((amount / all) * 100)}%`,
      });
      return {
        figure: measure(facts.hours, 0.1, 'hours'),
        about: 'of mixed use',
        says: `That is ${beside(facts.hours, usual.hours, 0.3, (n) => measure(n, 0.1, 'hours'))} the usual phone of ${d.year}.`,
        heading: `What drinks its ${measure(facts.battery, 1, 'mAh')}`,
        lines: [
          line('Screen', screen),
          line('Chip', chip),
          line('Radio', radio),
          line('Touch, sound and sensors', REST),
        ].sort((a, b) => b.amount - a.amount),
      };
    }
    case 'weight': {
      const battery =
        (facts.space.lines.find((l) => l.id === 'battery')?.volume ?? 0) * BATTERY_WEIGHT;
      const cooler = facts.cooling.weight;
      const line = (label: string, grams: number) => ({
        label,
        amount: grams,
        text: u.weight(grams),
      });
      return {
        figure: u.weight(facts.weight),
        about: 'in the hand',
        says: `That is ${beside(facts.weight, usual.weight, 2, u.weight)} the usual phone of ${d.year}.`,
        heading: 'What weighs',
        lines: [
          line(
            `Frame, ${inline(facts.back.name)} back, screen and board`,
            facts.weight - battery - cooler,
          ),
          line('Battery', battery),
          line(`Cooling: ${inline(facts.cooling.name)}`, cooler),
        ].filter((l) => l.amount > 0.4),
      };
    }
    case 'thickness': {
      const { needs, body } = facts;
      const line = (label: string, amount: number) => ({ label, amount, text: u.thick(amount) });
      const spare = body.thickness - f.thinnest;
      return {
        figure: u.thick(body.thickness),
        about: 'thick',
        says:
          spare < -0.04
            ? `That is ${u.thick(-spare)} too thin. ${whyThickness(facts)}`
            : spare > 0.14
              ? `The insides only need ${u.thick(f.thinnest)}. ${whyThickness(facts)}`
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
    case 'heat':
      return {
        figure: measure(f.heat.skin, 1, '°C'),
        about: 'at the back',
        says:
          facts.load > facts.carry
            ? `After half an hour of a hard game. It makes ${watts(facts.load - facts.carry)} more than it can shed, so the chip slows down to save itself.`
            : `After half an hour of a hard game. It could shed ${watts(facts.carry - facts.load)} more, so the chip never has to slow down.`,
        heading: 'Heat made, and heat shed',
        lines: heatLines(facts),
      };
    case 'speed':
      return {
        figure: `${Math.round(f.heat.held * 100)}%`,
        about: 'of its speed held',
        says:
          f.heat.held > 0.995
            ? `The ${facts.chip.name} runs flat out for as long as the battery lasts.`
            : `Cold, the ${facts.chip.name} gives all it has. Warm, it has to settle for ${Math.round(f.heat.held * 100)}% of that.`,
        heading: 'Heat made, and heat shed',
        lines: heatLines(facts),
      };
    case 'space': {
      const { used, total, lines } = f.space;
      return {
        figure: `${measure(used, 0.1)} of ${cm(total)}`,
        about: 'filled',
        says:
          used > total + 0.01
            ? `The parts need ${cm(used - total)} more than there is.`
            : `${cm(total - used)} is empty. A larger or thicker body holds more.`,
        heading: 'What takes the space',
        lines: longest(
          lines.map((l) => ({ label: l.label, amount: l.volume, text: cm(l.volume) })),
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
        lines: longest(
          f.cost.lines.map((l) => ({ label: l.label, amount: l.amount, text: money(l.amount) })),
          money,
        ),
      };
  }
}
