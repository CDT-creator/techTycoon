import { describe, expect, it } from 'vitest';
import { isOut } from '../design/days';
import { rivalsOn } from '../design/shops';
import { template } from '../design/templates';
import type { PhoneDesign } from '../design/types';
import { partsIn, stopsOf } from '../design/worked';
import { YEARS } from '../design/years';
import { advance, waitingFor } from './advance';
import { shelvesIn, shelvesToday, shopsOn, today } from './calendar';
import { answerPrototype, answerSample, develop } from './decide';
import { totalOf } from './money';
import { opened } from './open';
import { unpacked } from './pack';
import { neighboursFor } from './price/rivals';
import { repairBusiness } from './repair';
import { reviewOf } from './review';
import { drawnToday, mayBringUp, mayDevelop, modernised, standingOf, waitsFor } from './standing';
import { anyPhone, dice, middle, signed } from './testing/phones';
import { benched, benchOf, playThrough, untilStop, seenNow } from './testing/play';
import type { Business, Happening } from './types';
import { firstLines } from './verdict/first';
import { prototypeOf } from './work/prototype';
import { sampleOf } from './work/sample';

/** A company of a year, on a day of it. */
function on(year: number, day: string): Business {
  let business = opened(year, 5);
  while (shelvesToday(business).day !== day) business = { ...business, day: business.day + 1 };
  return business;
}
const stillToCome = (d: PhoneDesign) => partsIn(d).filter(({ part }) => !isOut(part, d));
const withChip = (d: PhoneDesign, chip: string): PhoneDesign => ({
  ...d,
  inside: { ...d.inside, chip },
});

describe('today', () => {
  it('is what a phone of this year is drawn from, and other years are open', () => {
    const july = on(2009, '07-14');
    expect(shelvesIn(2009, july)).toEqual({ year: 2009, day: '07-14' });
    expect(shelvesIn(2012, july)).toEqual({ year: 2012 });
    expect(shelvesIn(2009, undefined)).toEqual({ year: 2009 });
  });
  it('is the last day of the catalogue for ever after it', () => {
    expect(shelvesToday({ opened: 2026, day: 500 })).toEqual({ year: 2026, day: '12-31' });
  });
  it('is the last day of its own year for a phone that comes out after New Year', () => {
    expect(shopsOn(2009, { opened: 2009, day: 400 })).toEqual({ year: 2009, day: '12-31' });
    expect(shopsOn(2009, { opened: 2009, day: 31 })).toEqual({ year: 2009, day: '02-01' });
  });
});

describe('a concept', () => {
  // A gigahertz in the spring of 2009, when there was none until the summer.
  const early = signed(withChip({ ...template(2009, 'top', '03-01'), day: undefined }, 'anvil2'));

  it('waits for the last of its parts and says which', () => {
    const spring = on(2009, '03-01');
    expect(standingOf(early, spring)).toBe('concept');
    expect(waitsFor(early, spring)).toEqual(['Anvil 2']);
    expect(mayDevelop(early, spring)).toEqual({
      ok: false,
      why: `${early.name} waits for “Anvil 2”. Nobody sells it yet.`,
    });
    expect(develop(spring, early)).toBeNull();
  });

  it('is ready on the day that part comes, and is told so once', () => {
    let business = on(2009, '06-20');
    const told: [day: string, Happening][] = [];
    for (let i = 0; i < 60; i++) {
      while (waitingFor(business)?.for === 'eyes') business = seenNow(business);
      const day = advance(business, [early]);
      business = day.business;
      for (const h of day.happenings)
        if (h.kind === 'ready') told.push([shelvesToday(business).day!, h]);
    }
    expect(told).toEqual([['07-01', { kind: 'ready', design: early.id, stops: false }]]);
    expect(standingOf(early, business)).toBe('signed');
    const { design } = develop(business, early)!;
    expect(design).toMatchObject({ year: 2009, day: shelvesToday(business).day });
  });

  it('of a later year is brought to this one first, once everything in it is out', () => {
    const later = signed({ ...middle(2010), year: 2012 });
    const now = on(2010, '10-01');
    expect(standingOf(later, now)).toBe('ready');
    expect(mayDevelop(later, now)).toMatchObject({ ok: false, cure: 'bringUp' });
    expect(mayBringUp(later, now)).toBe(true);
    const { design, changed } = modernised(later, shelvesToday(now));
    expect(changed).toBe(false);
    expect(standingOf(design, now)).toBe('signed');
    expect(mayDevelop(design, now)).toEqual({ ok: true });
  });

  it('does not wait for what the company has of its own', () => {
    const own = { ...early, own: ['chips/anvil2'] };
    const spring = on(2009, '03-01');
    expect(standingOf(own, spring)).toBe('signed');
    expect(stopsOf(develop(spring, own)!.design!)).toEqual([]);
  });
});

describe('a phone that was begun earlier', () => {
  const march = { ...template(2010, 'middle', '03-01'), day: '03-01' };

  it('may be brought up to today once something new has come, and never by itself', () => {
    expect(mayBringUp(march, on(2010, '03-05'))).toBe(false);
    const june = on(2010, '06-30');
    expect(mayBringUp(march, june)).toBe(true);
    expect(march.day).toBe('03-01');
    expect(modernised(march, shelvesToday(june))).toMatchObject({
      changed: false,
      design: { year: 2010, day: '06-30' },
    });
    expect(mayBringUp({ ...march, day: undefined }, june)).toBe(false);
  });

  it('goes on the bench with today’s shelves', () => {
    const june = on(2010, '06-30');
    const { business, design } = develop(june, signed(march))!;
    expect(design!.day).toBe('06-30');
    expect(business.project!.design).toBe(march.id);
  });

  it('keeps the system of its day where the new one asks for more than it has', () => {
    // Selwick 4 came in September 2010 and does not start with 128 MB.
    const small = signed({ ...template(2010, 'entry', '01-02'), day: '01-02' });
    small.inside = { ...small.inside, chip: 'minnow1', ram: 0.125 };
    const autumn = on(2010, '10-01');
    expect(stopsOf(small)).toEqual([]);
    expect(drawnToday(small, autumn)).toBe(small);
    expect(develop(autumn, small)!.design).toBeUndefined();
    const { design, changed } = modernised(small, shelvesToday(autumn));
    expect(changed).toBe(true);
    expect(design.inside.ram).toBeGreaterThan(0.125);
    expect(stopsOf(design)).toEqual([]);
  });
});

describe('on the bench', () => {
  it('no way out and no change at the factory takes what is still to come', () => {
    const roll = dice(31);
    for (let i = 0; i < 120; i++) {
      let game = benched(on(YEARS[i % 20]!, '01-02'), anyPhone(roll, YEARS[i % 20]));
      expect(game.designs[0]!.day).toBeTruthy();
      game = untilStop(game);
      const job = benchOf(game);
      for (const way of prototypeOf(job).ways)
        expect(stillToCome(way.design), way.what).toEqual([]);
      const through = answerPrototype(job, 'ok') ?? answerPrototype(job, 'first')!;
      const faulty = {
        ...job,
        business: through.business,
        project: {
          ...job.project,
          waits: 'sample' as const,
          fault: { id: 'reader', answer: 'open' as const },
        },
      };
      for (const { design } of sampleOf(faulty).answers) expect(stillToCome(design)).toEqual([]);
      expect(answerSample(faulty, 'fix')).not.toBeNull();
    }
  });
});

describe('being first', () => {
  const quick = withChip(template(2009, 'top', '07-02'), 'anvil2');
  const firsts = (day: string, year = 2009) =>
    firstLines(quick, { year, day })
      .map((l) => l.text)
      .join(' ');

  it('counts by the day: before a rival has it, and not after', () => {
    expect(firsts('07-10')).toMatch(/Nobody else sells .*Anvil 2/);
    // Lenswright's phone with the same chip comes on 15 July.
    expect(firsts('07-20')).not.toMatch(/Anvil 2/);
  });
  it('lasts beyond New Year, for as long as the part is new and nobody has it', () => {
    const satin = { ...template(2010, 'middle', '12-01') };
    satin.inside = { ...satin.inside, water: 'splash' };
    const says = (year: number, day: string) =>
      firstLines(satin, { year, day }).some((l) => l.text.includes('does not mind rain'));
    expect(says(2010, '12-20')).toBe(true);
    expect(says(2011, '03-01')).toBe(true);
    expect(says(2011, '11-04')).toBe(false);
  });
  it('is judged on launch day, and the page can be read again years later', () => {
    const game = playThrough(signed({ ...quick, aim: 'power' }), 13);
    const [product] = game.business.products;
    expect(product).toMatchObject({ year: 2009, day: expect.stringMatching(/^09-/) });
    const review = reviewOf(product!, game.designs[0]!);
    expect(review.parts.design.value).toBeCloseTo(product!.parts.design, 6);
  });
});

describe('what was forecast', () => {
  it('holds, whichever rival comes between the order and the launch', () => {
    const roll = dice(2024);
    for (let i = 0; i < 40; i++) {
      const year = YEARS[i % 20]!;
      const from = on(year, ['01-02', '03-15', '07-01', '08-20', '10-30'][i % 5]!);
      const game = playThrough(anyPhone(roll, year), i + 1, {}, from);
      const [product] = game.business.products;
      if (!product) continue;
      const { score, order } = product;
      expect(score, `${year}`).toBeGreaterThanOrEqual(order.score.low - 1e-9);
      expect(score, `${year}`).toBeLessThanOrEqual(order.score.high + 1e-9);
    }
  }, 30_000);
});

describe('rivals', () => {
  it('stand beside a phone on their days', () => {
    const names = (day: string) =>
      neighboursFor('everyday', { year: 2007, day }).map((n) => n.design.name);
    expect(names('01-01').toSorted()).toEqual(['Postern', 'Prelude']);
    expect(names('02-10').toSorted()).toEqual(['Holme', 'Postern', 'Prelude', 'Zest']);
    // Three years later the oldest have gone.
    const left = rivalsOn({ year: 2010, day: '02-01' }).map((r) => r.design.name);
    expect(left).not.toContain('Zest');
    expect(left).toContain('Keep');
  });
});

describe('a company that opens', () => {
  it('can earn with a plain phone of the opening day, in any year', () => {
    for (const year of YEARS) {
      const design = signed({ ...template(year, 'middle', '01-01'), aim: 'everyday' });
      const { business } = playThrough(design, 13);
      const [product] = business.products;
      expect(today({ ...business, day: product!.launched }).month, `${year}`).toBeLessThan(5);
      expect(totalOf(product!.sums), `${year}`).toBeGreaterThan(0);
    }
  });
});

describe('saves', () => {
  it('of the ground open: a sold phone without a day is judged by its whole year', () => {
    const { business, designs } = playThrough(middle(2009), 13);
    const row = JSON.parse(JSON.stringify(business)) as Business;
    const old = { ...row, products: row.products.map(({ day: _day, ...p }) => p) };
    const [product] = repairBusiness(old, designs)!.products;
    expect(product!.day).toBeUndefined();
    expect(reviewOf(product!, designs[0]!).score).toBe(product!.score);
    // The short form of the ground had one value less at its end.
    expect(unpacked([1, 'x', 2009])).toMatchObject({ design: 'x', year: 2009, day: undefined });
  });
});
