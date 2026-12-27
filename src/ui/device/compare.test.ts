import { describe, expect, it } from 'vitest';
import { newPhone } from '../../design/defaults';
import { rivals, starters } from '../../design/presets';
import { differences, list, rawRounds, scoreRounds, tally } from './compare';
import { figuresOf, findPhones } from './phones';
import { pointsOf } from './pointsOf';
import { fairness, sizeWords, verdict } from './verdict';

const mine = [newPhone({ id: 'one', name: 'Model One' }), newPhone({ id: 'two', name: 'Two' })];
const pick = (...ids: string[]) => findPhones(ids, mine, null);
const said = (...ids: string[]) =>
  Object.values(verdict(pick(...ids)))
    .filter(Boolean)
    .join(' ');
const round = (rounds: ReturnType<typeof scoreRounds>, id: string) =>
  rounds.find((r) => r.id === id)!;

describe('rounds', () => {
  it('names the winner in words', () => {
    const rounds = scoreRounds(pick('rival-spire', 'rival-barbican'));
    expect(round(rounds, 'battery').result).toMatch(/^Spire, by \d+$/);
    expect(round(rounds, 'battery').entries.map((e) => e.wins)).toEqual([true, false]);
  });

  it('calls close scores level, and gives nobody a win for them', () => {
    const rounds = scoreRounds(pick('one', 'two'));
    expect(rounds.every((r) => r.result === 'Nothing in it')).toBe(true);
    expect(rounds.flatMap((r) => r.entries).some((e) => e.wins)).toBe(false);
    expect(tally(pick('one', 'two'), rounds)).toBe('Nothing separates them on any count.');
  });

  it('lets an old camera win for its year and lose on raw figures', () => {
    const phones = pick('rival-spire', 'rival-barbican');
    expect(round(scoreRounds(phones), 'camera').result).toMatch(/^Barbican, by /);
    expect(round(rawRounds(phones, 'metric'), 'camera').result).toMatch(
      /^Spire, \d+ times as good/,
    );
  });

  it('knows that less weight, depth and cost is better', () => {
    const raw = rawRounds(pick('rival-spire', 'rival-barbican'), 'metric');
    expect(round(raw, 'weight').result).toMatch(/^Barbican, \d+\u00a0g lighter$/);
    expect(round(raw, 'thickness').result).toBe('Spire, 1.1\u00a0mm thinner');
  });

  it('writes sound sentences for every pair of rivals', () => {
    const ids = rivals.map((r) => r.design.id);
    for (const a of ids)
      for (const b of ids) {
        if (a === b) continue;
        const phones = pick(a, b, 'one');
        const text = [
          ...Object.values(verdict(phones)),
          fairness(phones) ?? '',
          ...sizeWords(phones, 'metric'),
          ...differences(phones).flatMap((d) => [d.title, ...d.reasons.map((r) => r.text)]),
          ...[...scoreRounds(phones), ...rawRounds(phones, 'imperial')].map((r) => r.result),
        ]
          .filter(Boolean)
          .join(' ');
        expect(text).not.toMatch(/undefined|NaN|Infinity| {2}|\$-/);
      }
  });
});

describe('differences', () => {
  it('sets reasons about the same thing against each other', () => {
    const [first] = differences(pick('one', 'rival-spire'));
    expect(first!.title).toMatch(/^Spire is \d+ points ahead of Model One for its camera\.$/);
    expect(first!.reasons.map((r) => r.name)).toEqual(['Spire', 'Model One']);
    for (const r of first!.reasons) expect(r.text).toContain('distant');
  });
  it('says nothing about phones that are alike', () => {
    expect(differences(pick('one', 'two'))).toEqual([]);
  });
});

describe('the verdict', () => {
  it('does not recommend an old phone for something newer ones do better', () => {
    const text = said('rival-spire', 'rival-barbican');
    expect(text).toContain('Barbican suits small hands');
    expect(text).toContain('Its camera was the bigger achievement for 2011');
  });
  it('gives a newer phone credit for beating older ones outright', () => {
    expect(said('one', 'rival-thirtyfive')).toMatch(
      /Model One suits .* On raw figures its .* well ahead\./,
    );
  });
  it('names who wins which score, and never a total', () => {
    const phones = pick('rival-spire', 'rival-barbican');
    const { opening } = verdict(phones);
    expect(opening).toMatch(/^Spire is ahead on .*battery.*\. Barbican is ahead on .*camera/);
    expect(opening).not.toMatch(/\d|overall/);
    expect(scoreRounds(phones)).toHaveLength(7);
  });
  it('mentions years only when they differ', () => {
    expect(said('one', 'rival-spire')).not.toContain('its own year');
    expect(fairness(pick('one', 'rival-spire'))).toBeNull();
    expect(fairness(pick('rival-spire', 'rival-barbican'))).toContain('15 years apart');
  });
  it('says so when two phones are the same', () => {
    expect(said('one', 'two')).toContain('almost nothing between');
    expect(sizeWords(pick('one', 'two'), 'metric')).toEqual([
      'Model One and Two are the same size and weight.',
    ]);
  });
});

describe('a phone that cannot be built', () => {
  const base = mine[0]!;
  const full = { ...base, id: 'full', name: 'Full', inside: { ...base.inside, battery: 9900 } };
  it('says so wherever it is judged', () => {
    expect(pointsOf(figuresOf(full)).line).toMatch(/, so it cannot be built yet\.$/);
    const { caution } = verdict(findPhones(['full', 'one'], [full, ...mine], null));
    expect(caution).toBe('Full cannot be built yet, so its scores are a promise and not a fact.');
    expect(verdict(pick('one', 'two')).caution).toBe('');
  });
});

describe('strong and weak points', () => {
  const all = [...starters, ...rivals.map((r) => r.design)];
  it('finds something good and something bad in every phone, and never says it twice', () => {
    for (const d of all) {
      const { strong, weak } = pointsOf(figuresOf(d));
      expect(strong.length).toBeGreaterThan(0);
      expect(weak.length).toBeGreaterThan(0);
      const lines = [...strong, ...weak].map((r) => r.title);
      expect(new Set(lines).size).toBe(lines.length);
    }
  });
  it('only complains about things that are wrong', () => {
    const bunker = pointsOf(figuresOf(rivals.find((r) => r.design.id === 'rival-bunker')!.design));
    expect(bunker.strong[0]!.title).toMatch(/^The battery lasts/);
    expect(bunker.weak.map((w) => w.detail).join(' ')).toMatch(/small hands|\d{3}\u00a0g/);
    for (const d of all)
      for (const { title, detail = '' } of pointsOf(figuresOf(d)).weak)
        expect(`${title} ${detail}`).not.toMatch(
          /easy on the battery|uses little power|cover music/,
        );
  });
});

it('joins names the way people do', () => {
  expect(list(['A'])).toBe('A');
  expect(list(['A', 'B'])).toBe('A and B');
  expect(list(['A', 'B', 'C'])).toBe('A, B and C');
});
