import { describe, expect, it } from 'vitest';
import { arrivalOf } from '../../../business';
import { headlineKeys } from '../../../business/news';
import { parts } from '../../../design/shelves';
import { stopsOf } from '../../../design/worked';
import { blankPhone } from '../blank';
import { fitted } from './fitted';

describe('something new in a phone', () => {
  it.each(headlineKeys)('%s is really in it, and it could be built', (key) => {
    const { year, on } = parts.get(key)!;
    if (key.startsWith('boxStyle/')) return;
    const phone = fitted(blankPhone(year, on), key)!;
    expect(phone, key).not.toBeNull();
    expect(JSON.stringify(phone.design)).toContain(key.split('/')[1]);
    expect(stopsOf(phone.design)).toEqual([]);
  });

  it('knows what is no part of a phone', () => {
    const phone = blankPhone(2012);
    expect(fitted(phone, 'selwick/6')).toBeNull();
    expect(fitted(phone, 'rivals/anything')).toBeNull();
    expect(arrivalOf('selwick/6', 2012)?.kind).toBe('selwick');
  });
});
