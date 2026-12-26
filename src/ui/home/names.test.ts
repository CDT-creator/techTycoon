import { expect, it } from 'vitest';
import { companies, founders, shuffler } from './names';

it('has names that fit the fields and the phone', () => {
  for (const list of [founders, companies]) {
    expect(new Set(list).size).toBe(list.length);
    for (const name of list) expect(name.length).toBeLessThanOrEqual(18);
  }
});

it('shuffles without repeating itself or the name in use', () => {
  const names = shuffler(companies);
  const seen = Array.from({ length: 7 }, () => names.next(3)).flat();
  expect(new Set(seen).size).toBe(21);
  for (let i = 0; i < 40; i++) {
    const three = names.next(3, 'Odd Socks');
    expect(three).not.toContain('Odd Socks');
    expect(new Set(three).size).toBe(3);
  }
});
