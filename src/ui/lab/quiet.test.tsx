// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { catalog, choices } from '../../design/catalog';
import { stations } from '../../design/stations';
import { klasses, template } from '../../design/templates';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { PeekContext } from '../kit';
import { Breakdown } from './Breakdown';
import { setDepth, setPage } from './depths';
import { onAPage, show, wait } from './fakes';
import type { ReadoutId } from './Readouts';
import { SheetPanel } from './SheetPanel';
import type { Depth } from './station';
import { StationPanel } from './StationPanel';
import type { PlaceId } from './StationRail';
import { pagesOf } from './stations';
import { useLab } from './useLab';

onAPage();
const nowhere = () => {};

/** The controls of one place in the lab, without the stage beside them. */
function Place({ id, place }: { id: string; place: PlaceId }) {
  const design = useGame((s) => s.designs.find((d) => d.id === id))!;
  const { edit, peek } = useLab(design);
  const shared = { design, edit, goTo: nowhere };
  return (
    <PeekContext value={peek}>
      {place === 'sheet' ? (
        <SheetPanel {...shared} />
      ) : (
        <StationPanel id={place} {...shared} look={nowhere} />
      )}
    </PeekContext>
  );
}
const FIGURES: ReadoutId[] = ['hours', 'weight', 'thickness', 'heat', 'speed', 'space', 'cost'];

/** Every text on the page, each with a line of its own, and what only a screen reader says. */
function said(): string[] {
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const lines: string[] = [];
  while (walk.nextNode()) lines.push(walk.currentNode.parentElement!.textContent ?? '');
  for (const el of document.querySelectorAll('[aria-label], [title], [aria-valuetext]'))
    for (const name of ['aria-label', 'title', 'aria-valuetext'])
      lines.push(el.getAttribute(name) ?? '');
  return [...new Set(lines)].filter(Boolean);
}

/** The promise on the box runs into the years ahead. It is the player's own, so it may name them. */
const promised = (text: string) =>
  !!document.querySelector('.promise-label, .autumns, .lab-preset-until') &&
  /until 20\d\d|^20\d\d$|^\d+20\d\d$/.test(text);

const LATER =
  /\byet\b|not invented|\bto come\b(?! back)|\barrives? in\b|\bnext year\b|\bin future\b|\bcoming soon\b|later version|next step of|nobody expects more|nobody offers/i;

const firstYear = (list: readonly { year: number }[]) => Math.min(...list.map((o) => o.year));
const but = (group: keyof typeof choices, ...ids: string[]) =>
  choices[group].filter((o) => !ids.includes(o.id));
/** Names of things nobody has seen before their year. */
const FIRST: [word: RegExp, year: number][] = [
  [/OLED/, firstYear(catalog.panels.filter((p) => p.kind === 'oled'))],
  [/\bpads?\b|wireless|without a cable/i, firstYear(catalog.wireless.filter((a) => a.value > 0))],
  [/\b4G/, firstYear(catalog.modems.filter((m) => m.generation === 4))],
  [/\b5G/, firstYear(catalog.modems.filter((m) => m.generation >= 5))],
  [/satellite/i, firstYear(catalog.modems.filter((m) => /atellite/.test(m.name)))],
  [/fingerprint reader|reads? (your|a) fingerprint/i, firstYear(but('unlock', 'pin'))],
  [/face scan/i, firstYear(choices.unlock.filter((o) => /face/i.test(o.id)))],
  [/\bnotch\b|cutout/i, firstYear(but('cutout', 'none'))],
  [/waterproof|splashproof|water seals?/i, firstYear(but('water', 'none'))],
  [/ultrawide/i, firstYear(catalog.lenses.filter((l) => l.type === 'ultrawide'))],
  [/second (lens|camera)|add a lens/i, firstYear(but('arrangement', 'single'))],
  [/\b(75|90|120|144|165)\u00a0?Hz/, firstYear(catalog.refresh.filter((a) => a.value > 60))],
];

/** Speaks of what is not there: a year after the phone's own, words for waiting, or a name nobody knows. */
const speaksOfLater = (text: string, year: number) =>
  LATER.test(text) ||
  FIRST.some(([word, first]) => year < first && word.test(text)) ||
  (!promised(text) &&
    [...text.matchAll(/(?<![\d,.$])20[0-4]\d(?![\d,]|\u00a0)/g)].some(([n]) => Number(n) > year));

/** Every bench, page and depth is opened, which takes a while on a busy machine. */
const SLOW = 60_000;
const phones = [
  ...klasses.map((klass) => [2007, klass] as const),
  ...[2008, 2010, 2012, 2016, 2020, 2026].map((year) => [year, 'middle'] as const),
];

describe('the lab', () => {
  it.each(phones)(
    'of %i says nothing of what is not on sale: %s class',
    (year, klass) => {
      const { id: _, createdAt: _c, updatedAt: _u, ...phone } = template(year, klass);
      const id = useGame.getState().start(phone as PhoneDesign);
      const heard: string[] = [];
      const listen = (where: string) => {
        wait(700);
        for (const text of said())
          if (speaksOfLater(text, year)) heard.push(`${where}: ${text.slice(0, 160)}`);
      };
      for (const station of stations) {
        for (const depth of ['simple', 'expert'] satisfies Depth[]) {
          setDepth(station.id, depth);
          for (const page of depth === 'simple'
            ? [undefined]
            : pagesOf(station.id, template(year, klass))) {
            if (page) setPage(station.id, page.id);
            show(<Place key={`${station.id} ${depth} ${page?.id}`} id={id} place={station.id} />);
            for (const more of document.querySelectorAll<HTMLElement>('.dial-compare'))
              more.click();
            listen(`${station.name}, ${page?.label ?? depth}`);
          }
        }
      }
      show(<Place id={id} place="sheet" />);
      for (const more of document.querySelectorAll<HTMLElement>('.flight-score')) more.click();
      listen('the sheet');
      const design = useGame.getState().designs.find((d) => d.id === id)!;
      for (const figure of FIGURES) {
        show(
          <Breakdown id={figure} design={design} edit={nowhere} goTo={nowhere} onClose={nowhere} />,
        );
        listen(`what makes up ${figure}`);
      }
      expect([...new Set(heard)]).toEqual([]);
    },
    SLOW,
  );
});
