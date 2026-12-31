import { describe, expect, it } from 'vitest';
import { template } from '../../design/templates';
import type { PhoneDesign } from '../../design/types';
import { factsOf, stopsOf } from '../../design/worked';
import { YEARS } from '../../design/years';
import { bugsIn } from '../bugs';
import { opened } from '../open';
import { outlookOf, wordKnown, wordOf } from '../outlook';
import { anyPhone, dice, middle, signed } from '../testing/phones';
import { benchOf, startGame } from '../testing/play';
import type { Job } from '../types';
import { firstRound, nextRound, tangleOf } from './bugCount';
import { factoryRisk, faultName, wayRound } from './faults';
import { labSheetOf } from './lab';
import { prototypeOf } from './prototype';
import { sampleOf } from './sample';
import { daysFor, delayed, hurried, scheduleFrom } from './schedule';
import { foundIn, kinds, type TroubleId, troubleOf } from './troubles';

const roll = dice(20_070_101);
const phones = Array.from({ length: 240 }, () => anyPhone(roll));
const jobFor = (design: PhoneDesign, seed = 5): Job => benchOf(startGame(design, seed));

describe('the prototype', () => {
  it('asks about what is wrong, and every way out really cures it', () => {
    let asked = 0;
    const met = new Set<TroubleId>();
    for (const drawn of phones) {
      const job = jobFor(drawn);
      const { design, business } = job;
      const { ways, budget, says, amiss, real } = prototypeOf(job);
      expect(says).toMatch(/\.$/);
      if (!ways.length) continue;
      asked++;
      met.add(budget);
      expect(real.need, says).toBeGreaterThan(real.have);
      expect(amiss).toBeGreaterThan(0);
      expect(
        ways.map((w) => w.id),
        says,
      ).toEqual(['first', 'second', 'pay']);
      const [first, second, pay] = ways;
      expect(new Set(ways.map((w) => w.what)).size).toBe(3);
      expect(pay).toMatchObject({ design, days: 5 });
      expect(pay!.money).toBeGreaterThan(0);
      const before = foundIn(design, business.seed);
      const usedIn = (list: typeof before, id: TroubleId) =>
        list.find((t) => t.kind.id === id)?.used ?? 0;
      const paper = before.find((t) => t.kind.id === budget)!.drawn;
      for (const way of [first!, second!]) {
        const after = foundIn(way.design, business.seed);
        // Where the player chose a hot chip or a heavy body, it only has to be as drawn.
        const most = Math.max(1, paper.need / paper.have);
        expect(usedIn(after, budget), way.what).toBeLessThanOrEqual(most + 1e-6);
        // And it does not hand the same question on.
        for (const { kind, used } of after)
          if (kind.id !== budget)
            expect(used, `${way.what}: ${kind.id}`).toBeLessThanOrEqual(
              Math.max(1, usedIn(before, kind.id)) + 1e-6,
            );
        expect(factsOf(way.design).fits).toBe(true);
        expect(stopsOf(way.design).length).toBeLessThanOrEqual(stopsOf(design).length);
        // Parts are changed overnight, and a shell takes a new mould.
        const sameShell = (['body', 'frame', 'back'] as const).every(
          (p) => way.design[p] === design[p],
        );
        expect(way).toMatchObject({ days: sameShell ? 0 : 6, money: 0 });
      }
    }
    expect(asked).toBeGreaterThan(phones.length * 0.4);
    expect(asked).toBeLessThan(phones.length * 0.9);
    expect(met.size).toBeGreaterThanOrEqual(8);
  }, 40_000);

  it('is wrong in many ways, by the phone and its year, and no way is the usual one', () => {
    const census = YEARS.flatMap((year) =>
      (['entry', 'middle', 'top'] as const).flatMap((klass) =>
        [1, 2, 3, 4].map((n) => {
          const design = signed(template(year, klass, '06-01'), `${klass}${n}`);
          return { klass, id: troubleOf(design, n * 97)?.found.kind.id ?? 'passes' };
        }),
      ),
    );
    const share = (id: string, of = census) => of.filter((c) => c.id === id).length / of.length;
    for (const { id } of kinds) expect(share(id), id).toBeLessThan(0.25);
    expect(new Set(census.map((c) => c.id)).size).toBeGreaterThanOrEqual(10);
    // A plain phone passes more often than a daring one.
    const passing = (klass: string) =>
      share(
        'passes',
        census.filter((c) => c.klass === klass),
      );
    expect(passing('entry')).toBeGreaterThan(passing('top'));
    expect(passing('top')).toBeGreaterThan(0.1);
  }, 40_000);

  it('is not wrong in the same way twice running while another is nearly as bad', () => {
    let changed = 0;
    for (const design of phones.slice(0, 80)) {
      const one = troubleOf(design, 5);
      const next = one && troubleOf(design, 5, one.found.kind.id);
      if (!one || !next) continue;
      if (next.found.kind.id !== one.found.kind.id) changed++;
    }
    expect(changed).toBeGreaterThan(8);
  }, 40_000);

  it('does not tell its story again in the lab or at the factory', () => {
    for (const design of phones) {
      const bugs = bugsIn(firstRound(design, 5, 'signal').hidden, design).map((b) => b.id);
      expect(bugs).not.toContain('handSignal');
      expect(factoryRisk(design, 'keys').risks.map((r) => r.id)).not.toContain('key');
    }
  });

  it('lets a phone with room to spare pass', () => {
    const phone = middle(2007);
    const roomy = {
      ...phone,
      body: { ...phone.body, thickness: phone.body.thickness + 1 },
      front: { ...phone.front, button: 'round' as const },
    };
    for (const seed of [1, 2, 3, 4, 5]) expect(prototypeOf(jobFor(roomy, seed)).ways).toEqual([]);
  });
});

describe('the test lab', () => {
  it('leaves eight bugs in a rush, four on plan, two after a second round and one after a third', () => {
    const job = jobFor(middle(2007));
    const bugs = firstRound(job.design, 5);
    const at = (rounds: number, pile = bugs) =>
      Object.fromEntries(
        labSheetOf({ ...job, project: { ...job.project, rounds, bugs: pile } }).choices.map((c) => [
          c.id,
          c.bugs.middle,
        ]),
      );
    expect(at(1)).toEqual({ rush: 8, plan: 4, round: 2 });
    const second = nextRound(bugs, 2);
    expect(at(2, second)).toEqual({ plan: 2, round: 1 });
    expect(at(3, nextRound(second, 3))).toEqual({ plan: 1 });
  });

  it('is never wrong about how many hide, and names bugs this phone can have', () => {
    for (const [i, design] of phones.entries()) {
      let pile = firstRound(design, i);
      const all = [...pile.open, ...pile.hidden];
      expect(new Set(all).size).toBe(all.length);
      expect(bugsIn(all, design)).toHaveLength(all.length);
      for (let round = 1; round <= 3; round++) {
        if (round > 1) {
          const before = pile;
          pile = nextRound(pile, round);
          expect(pile.mended).toBe(before.mended + before.open.length);
          expect(pile.open.length + pile.hidden.length).toBe(before.hidden.length);
        }
        expect(pile.hidden.length).toBeGreaterThanOrEqual(pile.guess.low);
        expect(pile.hidden.length).toBeLessThanOrEqual(pile.guess.high);
      }
    }
  });

  it('finds more in a phone full of features than in a plain one, in every year', () => {
    for (const year of YEARS) {
      const [entry, , top] = (['entry', 'middle', 'top'] as const).map((k) =>
        tangleOf(template(year, k)),
      );
      expect(top!, `${year}`).toBeGreaterThan(entry!);
      expect(tangleOf(template(year, 'middle'))).toBeGreaterThanOrEqual(1);
      expect(tangleOf(template(year, 'middle'))).toBeLessThan(1.4);
    }
  });

  it('measures what was drawn, give or take what nobody can feel', () => {
    for (const design of phones.slice(0, 40)) {
      const { lines, worst } = labSheetOf({
        ...jobFor(design),
        project: { ...jobFor(design).project, rounds: 1, bugs: firstRound(design, 5) },
      });
      expect(lines.map((l) => l.id)).toEqual(['hours', 'warm', 'held', 'weight', 'drop']);
      expect(lines).toContain(worst);
      for (const line of lines) {
        const [drawn, measured] = [line.drawn, line.measured].map(parseFloat) as [number, number];
        // One step of the last digit, or a few in a hundred.
        expect(Math.abs(measured - drawn), line.name).toBeLessThanOrEqual(
          Math.max(0.1, drawn * 0.04) + 1e-6,
        );
      }
    }
  });
});

describe('what buyers say', () => {
  it('is known to a tenth once they were asked, and only by those who were asked', () => {
    for (let seed = 0; seed < 300; seed++) {
      const job = jobFor(middle(2007), seed);
      const word = wordOf(job.business, job.design, 'everyday');
      expect(wordKnown(job)).toEqual({ low: -0.3, middle: 0, high: 0.3 });
      const asked = wordKnown({ ...job, project: { ...job.project, asked: 'everyday' } });
      expect(asked.high - asked.low).toBeCloseTo(0.2, 6);
      expect(word).toBeGreaterThanOrEqual(asked.low - 1e-9);
      expect(word).toBeLessThanOrEqual(asked.high + 1e-9);
      expect(wordKnown({ ...job, project: { ...job.project, asked: 'students' } }).high).toBe(0.3);
    }
  });

  it('narrows the forecast, and so does every round of tests', () => {
    const job = jobFor(middle(2007));
    const wide = (over: Partial<Job['project']>) => {
      const { low, high } = outlookOf({ ...job, project: { ...job.project, ...over } }).phones(
        240,
        'medium',
      );
      return high - low;
    };
    const first = { ...firstRound(job.design, 5), open: [] };
    const second = { ...nextRound(first, 2), open: [] };
    const plan = wide({ rounds: 1, bugs: first });
    expect(wide({ rounds: 1, bugs: first, asked: 'everyday' })).toBeLessThan(plan * 0.7);
    expect(wide({ rounds: 2, bugs: second })).toBeLessThan(plan);
  });
});

describe('the factory', () => {
  it('names a fault that this phone can have, with three answers that work', () => {
    let faults = 0;
    for (const drawn of phones) {
      const job = jobFor(drawn);
      const { design } = job;
      const { chance, risks } = factoryRisk(design);
      expect(chance).toBeGreaterThanOrEqual(0);
      expect(chance).toBeLessThanOrEqual(0.7);
      for (const { id } of risks) {
        faults++;
        const sample = sampleOf({
          ...job,
          project: { ...job.project, fault: { id, answer: 'open' } },
        });
        expect(sample.fault!.says).toContain(faultName(id));
        expect(sample.answers.map((a) => a.id)).toEqual(['fix', 'ship', 'change']);
        const { design: changed } = sample.answers[2]!;
        expect(changed).not.toBe(design);
        expect(stopsOf(changed).length).toBeLessThanOrEqual(stopsOf(design).length);
      }
    }
    expect(faults).toBeGreaterThan(300);
  }, 30_000);

  it('has more to fear from daring phones', () => {
    const usual = middle(2020);
    const flat = { ...usual.display, panel: 'oledCurved' };
    const plain = signed({ ...usual, display: flat });
    const daring = signed({ ...usual, display: { ...flat, curve: 0.8 } });
    expect(factoryRisk(daring).chance).toBeGreaterThan(factoryRisk(plain).chance + 0.1);
    expect(factoryRisk(daring).risks[0]).toMatchObject({ id: 'lift' });
    expect(wayRound('lift', daring)!.change(daring).display.curve).toBe(0);
    expect(factoryRisk(template(2007, 'middle')).chance).toBeLessThan(0.2);
  });
});

describe('the calendar of a project', () => {
  it('takes 60 days for the first phone, and 45 to 75 for later ones', () => {
    for (const design of phones.slice(0, 60)) {
      expect(daysFor(design, true)).toBe(60);
      expect(daysFor(design, false)).toBeGreaterThanOrEqual(45);
      expect(daysFor(design, false)).toBeLessThanOrEqual(75);
    }
    expect(scheduleFrom(0, 60)).toEqual({
      prototype: 10,
      lab: 20,
      sample: 30,
      price: 40,
      plan: 45,
      campaign: 55,
      launch: 60,
    });
  });

  it('moves only what is still to come, and never puts two things on one day', () => {
    for (let days = 45; days <= 75; days++) {
      const stops = scheduleFrom(100, days);
      expect(delayed(stops, stops.lab, 8)).toMatchObject({
        prototype: stops.prototype,
        lab: stops.lab,
        sample: stops.sample + 8,
        launch: stops.launch + 8,
      });
      const sooner = hurried(stops, stops.lab, 10);
      expect(sooner.launch).toBe(stops.launch - 10);
      const left = [
        sooner.lab,
        sooner.sample,
        sooner.price,
        sooner.plan,
        sooner.campaign,
        sooner.launch,
      ];
      expect(left.every((day, i) => !i || day > left[i - 1]!)).toBe(true);
    }
  });

  it('meets the same luck when it is played again', () => {
    const design = middle(2012);
    expect(firstRound(design, 77)).toEqual(firstRound(design, 77));
    expect(opened(2012, 77)).toEqual(opened(2012, 77));
  });
});
