import { describe, expect, it } from 'vitest';
import { newPhone } from '../../design/defaults';
import type { PhoneDesign } from '../../design/types';
import { factsOf } from './figures';
import { whyThickness } from './thinness';

const phone = newPhone();
const why = (d: PhoneDesign) => whyThickness(factsOf(d));

describe('whyThickness', () => {
  it('blames the part that is really in the way', () => {
    expect(why({ ...phone, inside: { ...phone.inside, battery: 9000 } })).toMatch(/battery/);
    expect(
      why({
        ...phone,
        inside: { ...phone.inside, battery: 2500 },
        camera: { ...phone.camera, bump: 4 },
        details: { ...phone.details, stylus: true },
      }),
    ).toMatch(/stylus/i);
    expect(
      why({
        ...phone,
        inside: { ...phone.inside, battery: 1500 },
        camera: { ...phone.camera, lenses: ['wide1inch'], bump: 0 },
      }),
    ).toMatch(/one-inch camera/);
  });
});
