// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { catalog, choices } from '../../design/catalog';
import { type Arriving, byArrival, isOut, type Shelves } from '../../design/days';
import { stations } from '../../design/stations';
import { type Klass, klasses, template } from '../../design/templates';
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

/** The first of some parts to arrive. */
const first = (list: readonly Arriving[]) => list.toSorted(byArrival)[0]!;
const but = (group: keyof typeof choices, ...ids: string[]) =>
  choices[group].filter((o) => !ids.includes(o.id));
/** Names of things nobody has seen before their day. */
const FIRST: [word: RegExp, came: Arriving][] = [
  [/OLED/, first(catalog.panels.filter((p) => p.kind === 'oled'))],
  [/\bpads?\b|wireless|without a cable/i, first(catalog.wireless.filter((a) => a.value > 0))],
  [/\b4G/, first(catalog.modems.filter((m) => m.generation === 4))],
  [/\b5G/, first(catalog.modems.filter((m) => m.generation >= 5))],
  [/satellite/i, first(catalog.modems.filter((m) => /atellite/.test(m.name)))],
  [/fingerprint reader|reads? (your|a) fingerprint/i, first(but('unlock', 'pin'))],
  [/face scan/i, first(choices.unlock.filter((o) => /face/i.test(o.id)))],
  [/\bnotch\b|cutout/i, first(but('cutout', 'none'))],
  [/waterproof|splashproof|water seals?/i, first(but('water', 'none'))],
  [/ultrawide/i, first(catalog.lenses.filter((l) => l.type === 'ultrawide'))],
  [/second (lens|camera)|add a lens/i, first(but('arrangement', 'single'))],
  [/\b(75|90|120|144|165)\u00a0?Hz/, first(catalog.refresh.filter((a) => a.value > 60))],
];

/** Names long enough to be nothing else: "Bonfire 2", "5 MP bright sensor", but not "Dots". */
const NAMED = [
  ...catalog.chips,
  ...catalog.panels,
  ...catalog.lenses,
  ...catalog.selfies,
  ...catalog.coolings,
  ...catalog.backs,
  ...catalog.frames,
  ...catalog.glasses,
].filter(({ name }) => name.length > 5 && /\d|\w \w/.test(name));
/** The names of what is still to come, as far as nothing that is out has the same words in its own. */
function stillToCome(shelves: Shelves): string[] {
  const out = NAMED.filter((o) => isOut(o, shelves)).map((o) => o.name.toLowerCase());
  return NAMED.filter((o) => !isOut(o, shelves))
    .map((o) => o.name.toLowerCase())
    .filter((name) => !out.some((known) => known.includes(name)));
}
const spoken = (text: string, name: string) =>
  new RegExp(`(?<![\\w.])${name.replace(/[.+]/g, '\\$&')}(?![\\w.]*\\w)`, 'i').test(text);

/** More of something than anybody sells: 240 watts in 2016. */
const LADDERS: [unit: RegExp, steps: readonly (Arriving & { value: number })[]][] = [
  [/([\d.,]+)\s?W\b/g, [...catalog.charge, ...catalog.wireless]],
  [/([\d.,]+)\s?Hz\b/g, catalog.refresh],
  [/([\d.,]+)\s?GB\b/g, [...catalog.ram, ...catalog.storage]],
];
const tooMuch = (text: string, shelves: Shelves) =>
  LADDERS.some(([unit, steps]) => {
    const most = Math.max(...steps.filter((s) => isOut(s, shelves)).map((s) => s.value));
    return [...text.matchAll(unit)].some(([, n]) => Number(n!.replace(',', '')) > most);
  });

/** Speaks of what is not there: a year after the phone's own, words for waiting, or a name nobody knows. */
const speaksOfLater = (text: string, shelves: Shelves, coming: string[]) =>
  LATER.test(text) ||
  FIRST.some(([word, came]) => !isOut(came, shelves) && word.test(text)) ||
  tooMuch(text, shelves) ||
  coming.some((name) => spoken(text, name)) ||
  (!promised(text) &&
    [...text.matchAll(/(?<![\d,.$])20[0-4]\d(?![\d,]|\u00a0)/g)].some(
      ([n]) => Number(n) > shelves.year,
    ));

/** Whether a page has something to choose: a slider, a switch, or a question with several answers. */
function offersSomething(): boolean {
  // The switch for the depth and the tabs of the pages stand above every page.
  const own = (e: Element) => !e.closest('.lab-side-top, .lab-pages');
  const all = (what: string, within: ParentNode = document) => [...within.querySelectorAll(what)];
  return (
    all('.lab-side :is([role="slider"], [role="switch"], input)').some(own) ||
    all('.lab-side :is([role="radiogroup"], [role="tablist"])').some(
      (group) => own(group) && all('[role="radio"], [role="tab"]', group).length > 1,
    )
  );
}

/** Every bench, page and depth is opened, which takes a while on a busy machine. */
const SLOW = 60_000;
/** Whole years, and days within them, on which much is still to come. */
const phones: [year: number, day: string | undefined, klass: Klass][] = [
  ...klasses.map((klass): (typeof phones)[number] => [2007, undefined, klass]),
  ...[2008, 2010, 2012, 2016, 2020, 2026].map((year): (typeof phones)[number] => [
    year,
    undefined,
    'middle',
  ]),
  [2007, '01-01', 'middle'],
  [2008, '01-01', 'middle'],
  [2008, '06-30', 'middle'],
  [2010, '06-23', 'top'],
  [2013, '09-19', 'middle'],
  [2016, '01-01', 'middle'],
  [2016, '06-30', 'middle'],
  [2019, '03-07', 'top'],
];

describe('the lab', () => {
  it.each(phones)(
    'of %i, %s, says nothing of what is not on sale, and always asks something: %s class',
    (year, day, klass) => {
      const { id: _, createdAt: _c, updatedAt: _u, ...made } = template(year, klass, day);
      const phone = { ...made, day };
      const coming = stillToCome(phone);
      const id = useGame.getState().start(phone as PhoneDesign);
      const heard: string[] = [];
      const empty: string[] = [];
      const listen = (where: string) => {
        wait(700);
        for (const text of said())
          if (speaksOfLater(text, phone, coming)) heard.push(`${where}: ${text.slice(0, 160)}`);
      };
      for (const station of stations) {
        for (const depth of ['simple', 'expert'] satisfies Depth[]) {
          setDepth(station.id, depth);
          for (const page of depth === 'simple'
            ? [undefined]
            : pagesOf(station.id, phone as PhoneDesign)) {
            if (page) setPage(station.id, page.id);
            show(<Place key={`${station.id} ${depth} ${page?.id}`} id={id} place={station.id} />);
            for (const more of document.querySelectorAll<HTMLElement>('.dial-compare'))
              more.click();
            listen(`${station.name}, ${page?.label ?? depth}`);
            if (!offersSomething()) empty.push(`${station.name}, ${page?.label ?? depth}`);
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
      expect(empty, 'pages without a choice').toEqual([]);
    },
    SLOW,
  );
});
