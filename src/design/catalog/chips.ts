import { arriving, type When } from '../days';
import type { Chip } from './types';

type Row = [
  id: string,
  name: string,
  tier: NonNullable<Chip['tier']>,
  arrives: When,
  cost: number,
  node: number,
  cores: number,
  clock: number,
  single: number,
  multi: number,
  graphics: number,
  power: number,
  maxRam: number,
  blurb: string,
];

function line(maker: string, rows: Row[]): Chip[] {
  return rows.map(
    ([
      id,
      name,
      tier,
      arrives,
      cost,
      node,
      cores,
      clock,
      single,
      multi,
      graphics,
      power,
      maxRam,
      blurb,
    ]) => ({
      id,
      name,
      maker,
      tier,
      ...arriving(arrives),
      cost,
      node,
      cores,
      clock,
      single,
      multi,
      graphics,
      power,
      maxRam,
      blurb,
    }),
  );
}

// Columns: id, name, tier, the year or the day it arrives, cost, nm, cores, GHz, single, multi, graphics, watts, max GB of RAM.

/** Small, cheap and simple. Never fast, never hot. */
// prettier-ignore
const shorewell = line('Shorewell', [
  ['minnow1', 'Minnow 1', 'budget', 2007, 12, 65, 1, 0.3, 0.3, 0.3, 0.3, 0.4, 0.125, 'Makes calls, shows photos and little more. Next to nothing to buy.'],
  ['minnow2', 'Minnow 2', 'budget', '2009-03-16', 13, 65, 1, 0.5, 0.4, 0.35, 0.35, 0.5, 0.25, 'Runs simple apps. Web pages take their time.'],
  ['minnow3', 'Minnow 3', 'budget', 2012, 14, 40, 1, 1.0, 1.2, 0.8, 0.9, 1.0, 1, 'Fine for messages and music. One core means one thing at a time.'],
  ['minnow4', 'Minnow 4', 'budget', '2014-03-10', 15, 28, 4, 1.2, 2.4, 2.6, 2.0, 1.7, 2, 'Four small cores for very little money. Games run at low settings.'],
  ['minnow5', 'Minnow 5', 'budget', '2017-02-27', 16, 28, 4, 1.4, 3.4, 4.0, 3.0, 2.1, 3, 'Keeps a phone under budget. Heavy apps open slowly.'],
  ['minnow6', 'Minnow 6', 'budget', '2019-03-25', 17, 12, 8, 2.0, 4.9, 8.5, 5.0, 2.5, 4, 'A big step up from the Minnow 5. Still made to be cheap, and you can tell.'],
  ['minnow7', 'Minnow 7', 'budget', '2021-01-04', 19, 12, 8, 2.3, 9.0, 12, 8.0, 2.9, 6, 'Scrolls smoothly and is easy on the battery. Large photos take a moment.'],
  ['minnow8', 'Minnow 8', 'budget', '2023-03-06', 22, 6, 8, 2.2, 17, 17, 13, 3.3, 8, 'Does what most people ask of a phone. Demanding games are out of reach.'],
  ['minnow9', 'Minnow 9', 'budget', '2025-03-17', 25, 6, 8, 2.5, 23, 25, 19, 3.5, 12, 'A fifth of the price of the best chips of its day, and under a third of the speed.'],
]);

/** Low power first, speed second. */
// prettier-ignore
const eastmere = line('Eastmere', [
  ['lark1', 'Lark 1', 'budget', '2008-04-14', 19, 65, 1, 0.4, 0.4, 0.35, 0.3, 0.4, 0.25, 'Sips power, so a small battery goes far. Slow with pictures.'],
  ['lark2', 'Lark 2', 'budget', '2011-03-07', 21, 45, 1, 0.8, 0.85, 0.6, 0.6, 0.7, 0.5, 'Runs cool all day. Too slow for video in high definition.'],
  ['lark3', 'Lark 3', 'mid', '2013-03-11', 27, 28, 4, 1.2, 1.6, 2.2, 1.6, 1.3, 2, 'Four gentle cores. Long battery life, modest speed.'],
  ['lark4', 'Lark 4', 'mid', '2016-04-11', 30, 14, 8, 2.0, 3.8, 6.2, 4.0, 2.0, 4, 'Made for phones that last two days. Graphics are the weak spot.'],
  ['lark5', 'Lark 5', 'mid', '2018-03-05', 33, 12, 8, 2.2, 8.5, 11.5, 7.5, 2.5, 6, 'Quick with messages and maps, and hard to heat up. Not made for games.'],
  ['lark6', 'Lark 6', 'mid', '2020-04-06', 36, 7, 8, 2.4, 12.5, 16, 12, 3.0, 8, 'Smooth without a cooling system. Large apps keep you waiting.'],
  ['lark7', 'Lark 7', 'mid', '2022-01-31', 40, 6, 8, 2.5, 19, 24, 18, 3.2, 12, 'Holds full speed for hours, because full speed is modest.'],
  ['lark8', 'Lark 8', 'mid', '2024-05-13', 46, 4, 8, 2.7, 32, 34, 30, 3.8, 16, 'Cool to the touch whatever you do. Others draw faster graphics for the money.'],
  ['lark9', 'Lark 9', 'mid', '2026-05-11', 56, 3, 8, 3.2, 52, 52, 44, 4.3, 16, 'Half the speed of the best chips of its day, for less than half the power.'],
]);

/** Balanced, sensibly priced, no surprises. */
// prettier-ignore
const quillon = line('Quillon', [
  ['tern20', 'Tern 20', 'mid', 2007, 30, 65, 1, 0.4, 0.45, 0.35, 0.4, 0.6, 0.25, 'A fair balance of speed and price for a first touchscreen.'],
  ['tern30', 'Tern 30', 'mid', '2010-09-13', 31, 45, 1, 0.8, 0.9, 0.55, 0.8, 0.9, 0.5, 'Handles email, maps and music. Struggles with busy web pages.'],
  ['tern40', 'Tern 40', 'mid', '2012-03-30', 32, 28, 2, 1.2, 2.0, 1.9, 1.9, 1.4, 1, 'Two cores keep the screen moving while apps load. Average graphics.'],
  ['tern50', 'Tern 50', 'mid', '2015-02-09', 34, 28, 8, 1.5, 4.0, 6.8, 4.5, 2.8, 4, 'Eight small cores share the work well. No single one is quick.'],
  ['tern60', 'Tern 60', 'mid', '2017-03-20', 36, 14, 8, 2.2, 9.0, 12, 9.0, 3.1, 6, 'Quick enough for nearly everything, until you open a large game.'],
  ['tern70', 'Tern 70', 'mid', '2019-04-22', 38, 8, 8, 2.3, 14.5, 17, 14, 3.6, 8, 'Quick and cheap to cool. Photo processing is a step behind.'],
  ['tern80', 'Tern 80', 'mid', '2021-02-22', 42, 6, 8, 2.4, 20.5, 26, 22, 4.3, 12, 'Plenty for a good mid-price phone. Shows its age sooner than a top chip.'],
  ['tern90', 'Tern 90', 'mid', '2023-04-03', 48, 4, 8, 2.9, 38, 38, 38, 5.8, 16, 'As quick as the best of two years before it, at half the price. Warm in long games.'],
  ['tern100', 'Tern 100', 'mid', '2025-04-07', 55, 4, 8, 3.3, 50, 56, 55, 6.6, 16, 'Never the fastest, never far behind. Cooling and price stay reasonable.'],
]);

/** More cores and more watts than anyone else. */
// prettier-ignore
const tolvane = line('Tolvane', [
  ['anvil1', 'Anvil 1', 'flagship', 2007, 61, 65, 1, 0.6, 0.6, 0.5, 0.5, 1.1, 0.25, 'Built for speed, and dear. Drains a small battery quickly.'],
  ['anvil2', 'Anvil 2', 'flagship', '2009-07-01', 62, 65, 1, 1.0, 1.0, 0.6, 0.7, 1.4, 0.5, 'The first to reach one gigahertz. Runs warm to get there.'],
  ['anvilduo', 'Anvil Duo', 'flagship', '2011-05-02', 62.5, 45, 2, 1.4, 1.5, 2.1, 2.0, 2.1, 1, 'Two cores, so apps update while you browse. Needs a bigger battery.'],
  ['anvilquad', 'Anvil Quad', 'flagship', '2012-04-02', 63, 28, 4, 1.5, 2.6, 4.3, 2.8, 3.3, 2, 'Four cores for heavy multitasking. Most apps only use two.'],
  ['anvilocta', 'Anvil Octa', 'flagship', '2014-09-12', 64, 20, 8, 1.9, 6.5, 10.5, 8.0, 5.6, 3, 'Eight cores and huge scores. Slows down when hot, and it gets hot.'],
  ['anvil6', 'Anvil 6', 'flagship', '2016-01-18', 70, 14, 8, 2.3, 12.5, 19, 14, 5.0, 6, 'Strong at everything at once. Cooler than the Octa, still thirsty.'],
  ['anvil7', 'Anvil 7', 'flagship', '2018-01-15', 76, 10, 8, 2.8, 20, 29, 24, 5.8, 8, 'Best when many apps are busy together. Wants good cooling.'],
  ['anvil8', 'Anvil 8', 'flagship', '2020-02-10', 86, 7, 8, 2.9, 30, 40, 36, 6.8, 16, 'Edits long videos quickly. Costs battery life to do it.'],
  ['anvil9', 'Anvil 9', 'flagship', '2022-01-17', 102, 4, 8, 3.2, 44, 56, 56, 9.6, 16, 'Very fast for a minute or two. Needs a vapour chamber to keep going.'],
  ['anvil10', 'Anvil 10', 'flagship', '2024-01-22', 122, 3, 8, 4.1, 71, 83, 78, 13.2, 24, 'The speed of a small laptop. The heat of one, too.'],
  ['anvil11', 'Anvil 11', 'flagship', '2026-03-11', 138, 2, 10, 4.4, 88, 100, 90, 14.2, 24, 'Ten cores for the heaviest work. A hard one to keep cool.'],
]);

/** Tolvane's cheap line: many small cores that share the work. */
// prettier-ignore
const tolvaneBudget = line('Tolvane', [
  ['rivet1', 'Rivet 1', 'budget', '2010-02-22', 16, 65, 1, 0.7, 0.75, 0.5, 0.5, 0.8, 0.25, 'Quick for the money. Warm for something so small.'],
  ['rivet2', 'Rivet 2', 'budget', '2013-05-13', 16.5, 28, 2, 1.3, 1.7, 1.8, 1.4, 1.5, 1, 'Two cores at a one-core price. Empties a battery sooner than a Lark.'],
  ['rivet3', 'Rivet 3', 'budget', '2016-05-16', 17.5, 28, 8, 1.5, 3.2, 6.2, 2.6, 2.7, 3, 'Eight cores look good on the box. One at a time, they are slow.'],
  ['rivet4', 'Rivet 4', 'budget', '2018-05-28', 18, 16, 8, 1.8, 4.2, 7.8, 4.0, 3.0, 4, 'Copes with many apps at once. Games stay on the lowest settings.'],
  ['rivet5', 'Rivet 5', 'budget', '2020-03-30', 19, 12, 8, 2.0, 7.0, 12.5, 6.5, 3.3, 6, 'Good for downloads and music while you browse. Takes more from the battery than a Minnow.'],
  ['rivet6', 'Rivet 6', 'budget', '2022-05-16', 21.5, 7, 8, 2.2, 12.5, 18, 10, 3.6, 8, 'Strong when busy, average when opening a single app.'],
  ['rivet7', 'Rivet 7', 'budget', '2024-06-10', 25, 6, 8, 2.4, 19.5, 25, 16, 3.9, 12, 'Close to a mid-range chip in heavy use. Weak graphics.'],
  ['rivet8', 'Rivet 8', 'budget', '2026-06-08', 30, 4, 8, 2.7, 29, 35, 25, 4.2, 16, 'Quick for a budget chip. Costs a third more than a Minnow.'],
]);

/** Graphics first: made for games. */
// prettier-ignore
const lucerna = line('Lucerna', [
  ['flare1', 'Bonfire 1', 'flagship', '2008-03-10', 43, 65, 1, 0.5, 0.55, 0.4, 0.9, 1.0, 0.25, 'The first phone chip to draw proper 3D games. Ordinary at everything else.'],
  ['flare2', 'Bonfire 2', 'flagship', '2011-01-25', 52, 40, 2, 1.0, 1.3, 1.5, 2.4, 2.2, 1, 'Console-style graphics in your hand. Noticeably hungry.'],
  ['flare3', 'Bonfire 3', 'flagship', '2013-04-15', 57, 28, 4, 2.0, 4.7, 5.9, 6.4, 4.2, 3, 'Smooth 3D on a sharp screen. Gets warm within ten minutes.'],
  ['flare4', 'Bonfire 4', 'flagship', '2015-04-10', 64.5, 16, 4, 2.1, 9.8, 11.5, 15, 4.8, 4, 'Made for games, and it shows. Only four cores for other work.'],
  ['flare5', 'Bonfire 5', 'flagship', '2017-04-21', 71, 10, 8, 2.4, 14.5, 21, 25, 5.4, 8, 'High settings without stutter. Other chips open apps sooner.'],
  ['flare6', 'Bonfire 6', 'flagship', '2019-01-29', 78, 7, 8, 2.8, 23, 31, 38, 6.4, 12, 'Fills a fast screen with frames. Plan for a larger battery.'],
  ['flare7', 'Bonfire 7', 'flagship', 2021, 88, 5, 8, 2.9, 34, 41, 53, 8.4, 16, 'Realistic lighting in games. Hot unless you cool it well.'],
  ['flare8', 'Bonfire 8', 'flagship', '2023-02-06', 106, 4, 8, 3.3, 51, 59, 76, 10.8, 24, 'Graphics come first by a long way. Others open apps faster.'],
  ['flare9', 'Bonfire 9', 'flagship', '2025-09-29', 124, 3, 8, 4.3, 79, 87, 94, 13.0, 24, 'Plays the largest games at full detail. Big, hot and expensive.'],
  ['flare10', 'Bonfire 10', 'flagship', '2026-09-28', 136, 2, 8, 4.5, 91, 95, 100, 13.8, 24, 'Every game, every setting. It needs strong cooling and a large battery.'],
]);

/** Lucerna's mid-price line: good graphics, ordinary cores. */
// prettier-ignore
const lucernaMid = line('Lucerna', [
  ['glint1', 'Glint 1', 'mid', '2014-06-16', 33, 28, 4, 1.6, 2.9, 4.2, 4.4, 2.6, 2, 'Plays popular games smoothly for a fair price. Not much else stands out.'],
  ['glint2', 'Glint 2', 'mid', '2016-06-13', 38, 14, 6, 1.9, 6.6, 9.2, 10.5, 3.6, 4, 'Twice the graphics of a Tern. Shorter battery life.'],
  ['glint3', 'Glint 3', 'mid', '2019-06-10', 43, 8, 8, 2.4, 14, 17.5, 21, 4.6, 8, 'A gaming phone on a budget. Needs better cooling than a Tern.'],
  ['glint4', 'Glint 4', 'mid', '2021-05-24', 48, 6, 8, 2.5, 20, 27, 31, 5.3, 12, 'High frame rates at medium settings. Apps open no faster than on a Tern.'],
  ['glint5', 'Glint 5', 'mid', '2023-05-08', 56, 4, 8, 3.0, 37, 40, 52, 7.0, 16, 'The best graphics of the year before it, for half the money. Runs warm.'],
  ['glint6', 'Glint 6', 'mid', '2025-05-19', 64, 4, 8, 3.4, 51, 58, 71, 8.2, 16, 'Handles any game well. The dearest and hungriest of the mid-price chips.'],
]);

/** Fewer, faster cores that hold their speed. The premium choice. */
// prettier-ignore
const halden = line('Halden', [
  ['vela1', 'Petrel 1', 'flagship', '2010-05-28', 62.5, 45, 1, 1.0, 1.3, 0.7, 1.0, 1.1, 0.5, 'Makes touch feel instant. Expensive for a single core.'],
  ['vela2', 'Petrel 2', 'flagship', '2012-09-21', 64, 28, 2, 1.3, 4.4, 3.6, 3.7, 1.9, 1, 'Two very fast cores feel quicker than four slow ones. Limited to 1 GB of memory.'],
  ['vela3', 'Petrel 3', 'flagship', '2014-09-19', 68, 20, 2, 1.4, 11, 8.0, 9.0, 2.4, 2, 'Apps open the moment you touch them. Less memory than its rivals.'],
  ['vela4', 'Petrel 4', 'flagship', '2016-09-16', 75, 16, 4, 2.3, 22, 16, 19, 3.8, 4, 'One core does the work of two. Priced to match.'],
  ['vela5', 'Petrel 5', 'flagship', '2018-09-21', 88, 7, 6, 2.5, 33, 28, 26, 4.6, 8, 'The first 7 nm chip. Very fast, holds its speed, and priced for both.'],
  ['vela6', 'Petrel 6', 'flagship', '2020-10-23', 102, 5, 6, 3.1, 50, 34, 37, 5.6, 12, 'Quick at every task, and it stays quick. A large share of the parts bill.'],
  ['vela7', 'Petrel 7', 'flagship', '2022-09-16', 119, 4, 6, 3.5, 63, 45, 52, 7.2, 16, 'Will feel fast for many years. Buyers pay for that up front.'],
  ['vela8', 'Petrel 8', 'flagship', '2024-09-20', 138, 3, 6, 4.0, 83, 62, 70, 8.8, 16, 'Instant at almost everything. Costs more than a good screen and camera together.'],
  ['vela9', 'Petrel 9', 'flagship', '2026-09-18', 156, 2, 8, 4.6, 100, 82, 86, 9.2, 24, 'A single core like no other, and it holds its speed. You pay for every hertz.'],
]);

export const chips: Chip[] = [
  ...shorewell,
  ...eastmere,
  ...quillon,
  ...tolvaneBudget,
  ...tolvane,
  ...lucernaMid,
  ...lucerna,
  ...halden,
];
