import type { StoreApi } from 'zustand';
import { advance, seen, waitingFor } from '../business/advance';
import { shelvesToday, shortDate, today, yearToday } from '../business/calendar';
import * as decide from '../business/decide';
import { owed, totalOf } from '../business/money';
import { opened } from '../business/open';
import { printed } from '../business/points';
import { mayBringUp, modernised, ontoShelves } from '../business/standing';
import { called } from '../business/words';
import type { Business, Cents, Happening, Job } from '../business/types';
import { faultName } from '../business/work/faults';
import { replyTo } from '../business/trials/claims';
import { tryOut } from '../business/trials/own';
import { rigOpen, runRig, withShown } from '../business/trials/rig';
import { prototypeOf } from '../business/work/prototype';
import { sampleOf } from '../business/work/sample';
import type { Decisions } from './decisions';
import type { Keeper } from './keeper';
import { asDraft } from './steps';
import type { GameState } from './types';

const count = (n: number) => n.toLocaleString('en-GB');
const dollars = (cents: Cents) => `$${count(Math.round(Math.abs(cents) / 100))}`;

/** The actions of a company with a calendar. */
export function decisionsOf(
  set: StoreApi<GameState>['setState'],
  get: StoreApi<GameState>['getState'],
  keeper: Keeper,
): Decisions {
  const named = (id: string) => get().designs.find((d) => d.id === id)?.name ?? 'A phone';

  /** Writes a decision down, or does nothing where the rules did not allow it. */
  const settle = (decided: decide.Decided | null, line?: [key: string, text: string]): boolean => {
    if (!decided) return false;
    const { business, design } = decided;
    const before = get().business;
    // Nothing has changed, so there is nothing to write down.
    if (business === before && !design) return true;
    const borrows = !!before && !owed(before) && owed(business) > 0;
    const about = design?.id ?? business.project?.design ?? get().business?.project?.design;
    set((s) => ({
      business,
      designs: design ? s.designs.map((d) => (d.id === design.id ? design : d)) : s.designs,
      past: [],
      future: [],
      // The bank has stepped in. The clock stands until the player lets it go again.
      ...(borrows && { running: false }),
    }));
    if (line) get().note(line[0], line[1], about);
    return true;
  };

  /** An order the rules allow, once the game as it stood before it is safe. Else none. */
  const withWayBack = (decided: decide.Decided | null, order: string) =>
    decided && keeper.secureWayBack(order) ? decided : null;

  /** Asks the rules about the phone on the bench. */
  const onBench = (
    ask: (job: Job) => { decided: decide.Decided | null; line?: [key: string, text: string] },
  ): boolean => {
    const job = decide.jobOf(get().business, get().designs);
    if (!job) return false;
    const { decided, line } = ask(job);
    return settle(decided, line);
  };

  /** What a day brought that belongs in the diary, and in a copy. */
  const remember = (business: Business, { kind, ...what }: Happening) => {
    const id = 'design' in what ? what.design : '';
    const product = business.products.find((p) => p.design === id);
    if (!product) return;
    if (kind === 'launch') {
      const score = printed(product.score).toFixed(1);
      get().note(`launch:${id}`, `Launched ${named(id)}: ${score} from the reviewers`, id);
      keeper.keepAuto(`Launched ${named(id)}`, true);
    }
    if (kind === 'closed') closing(business, id);
  };
  const closing = (business: Business, id: string) => {
    const product = business.products.find((p) => p.design === id)!;
    const profit = totalOf(product.sums);
    const result = `${dollars(profit)} of ${profit < 0 ? 'loss' : 'profit'}`;
    get().note(`closed:${id}`, `Finished the sale of ${named(id)}: ${result}`, id);
  };

  return {
    running: false,

    openBusiness: (year) => {
      if (get().business || !get().company) return false;
      const business = opened(year);
      const designs = get().designs.map((d) => ontoShelves(d, business, true));
      set({ business, designs, past: [], future: [] });
      get().note('open', `Opened for business on 1 January ${business.opened}`);
      keeper.saveNow();
      return true;
    },
    setRunning: (running) => {
      if (running === get().running) return;
      set({ running });
      if (!running) keeper.saveNow();
    },
    setSpeed: (speed) => {
      const { business } = get();
      if (business && business.speed !== speed) set({ business: { ...business, speed } });
    },
    tick: () => {
      const { business, designs } = get();
      if (!business || waitingFor(business)) return [];
      const day = advance(business, designs);
      keeper.drift({ business: day.business });
      for (const happening of day.happenings) remember(day.business, happening);
      if (day.happenings.some((h) => h.stops || h.kind === 'month')) keeper.saveNow();
      return day.happenings;
    },
    seen: (shown) => {
      const { business } = get();
      const next = business && seen(business, shown);
      if (next !== business) set({ business: next });
    },

    bringUp: (id) => {
      const { business, designs } = get();
      const design = designs.find((d) => d.id === id);
      if (!business || !design || !mayBringUp(design, business)) return false;
      const modern = modernised(design, shelvesToday(business));
      const next = { ...modern.design, updatedAt: Date.now() };
      return settle({ business, design: modern.changed ? asDraft(next) : next }, [
        `year:${id}`,
        `Brought ${design.name} up to ${shortDate(today(business))} ${yearToday(business)}`,
      ]);
    },
    develop: (id) => {
      const { business, designs } = get();
      const design = designs.find((d) => d.id === id);
      if (!business || !design) return false;
      return settle(decide.develop(business, design), [
        `develop:${id}`,
        `Put ${design.name} into development`,
      ]);
    },
    shelve: () =>
      onBench(({ business, design }) => ({
        decided: decide.shelve(business),
        line: [`develop:${design.id}`, `Shelved ${design.name}`],
      })),

    answerPrototype: (id) =>
      onBench((job) => {
        const way = prototypeOf(job).ways.find((w) => w.id === id);
        return {
          decided: decide.answerPrototype(job, id),
          ...(way && {
            line: [
              `prototype:${job.design.id}`,
              `Settled the prototype of ${job.design.name}: ${lower(way.what)}`,
            ],
          }),
        };
      }),
    answerLab: (id) =>
      onBench((job) => {
        const { name } = job.design;
        const text = {
          rush: `Rushed ${name} out of the test lab`,
          plan: `Took ${name} out of the test lab on plan`,
          round: `Gave ${name} another round in the test lab`,
        }[id];
        return { decided: decide.answerLab(job, id), line: [`lab:${job.design.id}`, text] };
      }),
    answerSample: (id) =>
      onBench((job) => {
        const { name } = job.design;
        const { fault, answers } = sampleOf(job);
        const change = answers.find((a) => a.id === 'change')?.what ?? '';
        const found = fault ? faultName(fault.id) : '';
        const text = {
          ok: '',
          fix: `Had the line set up again for ${name}`,
          ship: `Decided to ship ${name} with ${found}`,
          change: `Changed ${name} at the factory: ${lower(change)}`,
        }[id];
        return {
          decided: decide.answerSample(job, id),
          ...(text && { line: [`sample:${job.design.id}`, text] }),
        };
      }),
    tryOut: (id) => {
      const job = decide.jobOf(get().business, get().designs);
      const tried = job && tryOut(job, id);
      if (!tried) return null;
      const { project, found } = tried;
      settle(
        { business: { ...job.business, project } },
        found.bug
          ? [`found:${job.design.id}`, `Found “${found.bug.name}” in ${job.design.name}`]
          : undefined,
      );
      return found;
    },
    runRig: (setting) => {
      const job = decide.jobOf(get().business, get().designs);
      const run = job && runRig(job, setting);
      if (!run) return null;
      const { business, result, found } = run;
      const { id, name } = job.design;
      settle({ business }, [`rig:${id}`, `Put a prototype of ${name} on the rig`]);
      if (found?.bug) get().note(`found:${id}`, `Found “${found.bug.name}” in ${name}`, id);
      return { result, found };
    },
    sawIt: (kind, value) => {
      const { business } = get();
      if (!business || !rigOpen(business.project)) return;
      set({ business: { ...business, project: withShown(business.project, kind, value, true) } });
    },
    answerDoubt: (id, reply) => {
      const { business, designs } = get();
      const design = designs.find((d) => d.id === id);
      const answered = business && design && replyTo(business, design, reply);
      if (!answered) return false;
      const line = {
        own: `Owned up to the box of ${design.name}`,
        silent: `Said nothing about the box of ${design.name}`,
        insist: `Stood by the box of ${design.name}`,
      }[reply];
      return settle({ business: answered.business }, [`doubt:${id}`, line]);
    },
    aimAt: (group) =>
      onBench((job) => ({
        decided: decide.aimAt(job, group),
        line: [`aim:${job.design.id}`, `Aimed ${job.design.name} at ${called(group)}`],
      })),
    setPrice: (price) =>
      onBench((job) => ({
        decided: decide.setPrice(job, price),
        line: [`price:${job.design.id}`, `Set a price of $${count(price)} for ${job.design.name}`],
      })),
    askMarket: () =>
      onBench((job) => ({
        decided: decide.askMarket(job),
        line: [
          `market:${job.design.id}`,
          `Asked ${called(job.design.aim)} about ${job.design.name}`,
        ],
      })),
    settlePrice: () => onBench((job) => ({ decided: decide.settlePrice(job) })),
    order: (units, campaign) =>
      onBench((job) => {
        const { name, id } = job.design;
        const decided = decide.order(job, units, campaign);
        return {
          decided: withWayBack(decided, `${count(units)} of ${name}`),
          line: [`order:${id}`, `Ordered ${count(units)} of ${name}`],
        };
      }),

    reorder: (id, units) => {
      const { business } = get();
      if (!business) return false;
      const what = `${count(units)} more of ${named(id)}`;
      return settle(withWayBack(decide.reorder(business, id, units), what), [
        `reorder:${id}`,
        `Ordered ${what}`,
      ]);
    },
    clearStock: (id) => {
      const { business } = get();
      const decided = business ? decide.clear(business, id) : null;
      if (!settle(decided)) return false;
      closing(decided!.business, id);
      return true;
    },
  };
}

/** The start of a sentence in the middle of one, unless it is a name. */
const lower = (text: string) =>
  /^(The|A|An|No|Flat|One|Smaller|Parts|Two)\b/.test(text)
    ? text[0]!.toLowerCase() + text.slice(1)
    : text;
