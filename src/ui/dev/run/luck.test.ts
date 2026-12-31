import { describe, expect, it } from 'vitest';
import {
  type TroubleId,
  doubtSheet,
  jobOf,
  opened,
  printed,
  prototypeOf,
  repairBusiness,
  sampleOf,
} from '../../../business';
import { parts } from '../../../design/shelves';
import { stopsOf } from '../../../design/worked';
import type { World } from '../../../state/dev';
import { atFactory, caughtLying, hiddenBugs, labWith, prototypeWith, sampleWith } from './luck';
import { launchWith } from './score';
import { stocked } from './stock';
import { freshPhone, type Jump, jump } from './stops';

const company = (year = 2007): World => ({ business: opened(year, 11), designs: [] });
const jobIn = ({ world }: Jump) => jobOf(world.business, world.designs)!;
const expectSound = ({ world: { business, designs } }: Jump) =>
  expect(business).toMatchObject(repairBusiness(JSON.parse(JSON.stringify(business)), designs)!);

describe('luck of one’s own', () => {
  it('gives every number of hidden bugs that the rules allow, and no other', () => {
    const { low, high } = hiddenBugs(company())!;
    expect(high).toBeGreaterThan(low);
    for (let n = low; n <= high; n++) {
      const at = labWith(company(), n);
      expect(at.held).toBeNull();
      const { project, business } = jobIn(at);
      expect(project.bugs.hidden).toHaveLength(n);
      expect(business.seed).toBe(11);
      expectSound(at);
    }
    const from = company();
    const none = labWith(from, high + 1);
    expect(none.world).toBe(from);
    expect(none.held).toMatch(/cannot/);
  });

  it('gives a phone each fault it may have, with three answers, and none on request', () => {
    const phones = atFactory(jump(company(), 'prototype').world);
    expect(phones[0]!.klass).toBeNull();
    for (const phone of phones) {
      for (const { id } of phone.faults) {
        const at = sampleWith(phone, id);
        expect(sampleOf(jobIn(at))).toMatchObject({ fault: { id } });
        expect(sampleOf(jobIn(at)).answers).toHaveLength(3);
        expectSound(at);
      }
      expect(sampleOf(jobIn(sampleWith(phone, null))).fault).toBeNull();
    }
  });

  it.each([2007, 2014, 2026])(
    'draws a phone of %i for a trouble, or says that none has it',
    (year) => {
      const kinds: TroubleId[] = [
        'thickness',
        'heat',
        'weight',
        'lens',
        'light',
        'sound',
        'buttons',
      ];
      const reached = kinds.filter((kind) => {
        const from = company(year);
        const at = prototypeWith(from, kind);
        if (at.held) {
          expect(at.world).toBe(from);
          return false;
        }
        expect(prototypeOf(jobIn(at)).budget).toBe(kind);
        expect(prototypeOf(jobIn(at)).ways.length).toBeGreaterThan(0);
        expectSound(at);
        return true;
      });
      expect(reached.length).toBeGreaterThan(2);
    },
  );

  it('brings the letter about a lie on the box', () => {
    const { world, held } = caughtLying(company());
    expect(held).toBeNull();
    const [showing] = world.business.showing;
    expect(showing?.kind).toBe('claim');
    const design = world.designs.find((d) => 'design' in showing! && d.id === showing.design)!;
    const { claim, says } = doubtSheet(world.business, design)!;
    expect(claim.value).toBeGreaterThan(says);
  });

  it('brings a score, or the nearest one with a word about it', () => {
    const scoreOf = ({ world }: Jump) => printed(world.business.products.at(-1)!.score);
    for (const wanted of [3, 5.5, 7]) {
      const at = launchWith(company(), wanted);
      expect(at.held).toBeNull();
      expect(scoreOf(at)).toBe(wanted);
      expectSound(at);
    }
    const top = launchWith(company(), 10);
    expect(scoreOf(top)).toBeLessThan(10);
    expect(top.held).toContain(scoreOf(top).toFixed(1));
  });
});

describe('every part', () => {
  it('lies on the shelves of a phone that is still drawn, and goes again', () => {
    const { business } = company();
    const phone = { ...freshPhone(company()), stage: 'draft' as const };
    const world = { business, designs: [phone] };
    const [all] = stocked(world, true);
    expect(all!.own).toHaveLength(parts.size);
    expect(stopsOf(all!)).toEqual([]);
    expect(stocked({ business, designs: [all!] }, false)).toEqual([phone]);
  });

  it('does not reach a phone on the bench', () => {
    const { world } = jump(company(), 'lab');
    expect(stocked(world, true)).toBe(world.designs);
  });
});
