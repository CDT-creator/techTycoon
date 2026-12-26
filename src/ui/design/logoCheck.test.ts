import { describe, expect, it } from 'vitest';
import { catalog } from '../../design/catalog';
import { newPhone } from '../../design/defaults';
import type { PhoneDesign } from '../../design/types';
import { logoTrouble } from './logoCheck';

const phone = newPhone();
const withLogo = (brand: Partial<PhoneDesign['brand']>, colour = phone.back.colour) => ({
  ...phone,
  back: { ...phone.back, colour },
  brand: { ...phone.brand, ...brand },
});

describe('logoTrouble', () => {
  it('is quiet about a logo that shows, and about none at all', () => {
    expect(logoTrouble(phone)).toBeNull();
    expect(logoTrouble(withLogo({ place: 'none', colour: phone.back.colour }))).toBeNull();
  });
  it('speaks up about dark on dark', () => {
    expect(logoTrouble(withLogo({ finish: 'print', colour: '#2b2c30' }, '#17181a'))).not.toBeNull();
    expect(logoTrouble(withLogo({ finish: 'engraved' }, '#2b2c30'))?.fix.label).toBe('Use foil');
    expect(logoTrouble(withLogo({ finish: 'engraved' }, '#d5dade'))).toBeNull();
  });
  it('has a remedy that works for every colour of back', () => {
    for (const { hex } of catalog.colours)
      for (const finish of ['print', 'foil', 'mirror', 'engraved', 'glow'] as const) {
        const d = withLogo({ finish, colour: hex }, hex);
        const trouble = logoTrouble(d);
        if (trouble) expect(logoTrouble(trouble.fix.apply(d)), `${finish} ${hex}`).toBeNull();
        else expect(['engraved', 'mirror']).toContain(finish);
      }
  });
});
