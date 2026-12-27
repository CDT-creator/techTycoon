import { describe, expect, it } from 'vitest';
import { starters } from '../../design/presets';
import { template } from '../../design/templates';
import type { PhoneDesign, SideKey, Unlock } from '../../design/types';
import { YEARS } from '../../design/years';
import { chipsOf, plan } from './inside';
import { keysShown } from './keys';
import { bodyShape } from './shape';
import { type Focus, isEdgeOn, viewOf } from './views';

const phone = template(2024, 'middle');
const look = (part: Focus, design: PhoneDesign) =>
  viewOf(part, { design, shape: bodyShape(design), ahead: 30, behind: 92, lit: null });

describe('the stage', () => {
  it('stands still while a phone grows, so that growing is seen', () => {
    const sized = (width: number, height: number) => ({
      ...phone,
      body: { ...phone.body, width, height },
    });
    expect(look('size', sized(60, 120))).toEqual(look('size', sized(78, 160)));
    // The usual view always fills the stage, and one beyond every other needs more room.
    expect(look('whole', sized(60, 120)).distance).toBeLessThan(look('whole', phone).distance);
    expect(look('size', sized(90, 200)).distance).toBeGreaterThan(look('size', phone).distance);
  });

  it('shows five choices of keys in five ways, and rings what is special', () => {
    const keyed = (sideKey: SideKey) => ({ ...phone, details: { ...phone.details, sideKey } });
    const ways = (['none', 'mute', 'action', 'camera', 'both'] as const).map(keyed);
    expect(ways.map((d) => keysShown(d).chosen.map((k) => k.kind))).toEqual([
      [],
      ['mute'],
      ['action'],
      ['camera'],
      ['camera', 'action'],
    ]);
    // A different key, or a different place to stand.
    const seen = ways.map((d) => JSON.stringify([look('keys', d), keysShown(d).keys]));
    expect(new Set(seen).size).toBe(5);
    expect(look('keys', keyed('camera')).yaw).toBe(-look('keys', keyed('mute')).yaw);
  });

  it('looks at the reader that is in use, on the side where it is', () => {
    const opened = (unlock: Unlock) => ({ ...phone, inside: { ...phone.inside, unlock } });
    expect(look('reader', opened('rear'))).toEqual(look('back', opened('rear')));
    expect(look('reader', opened('face'))).toEqual(look('front', opened('face')));
    expect(isEdgeOn(look('reader', opened('side')))).toBe(true);
    expect(isEdgeOn(look('reader', opened('rear')))).toBe(false);
  });
});

describe('the board', () => {
  it('has the chip, the memory and the radio on one side or the other, in every phone', () => {
    const usual = YEARS.flatMap((y) =>
      (['entry', 'middle', 'top'] as const).map((k) => template(y, k)),
    );
    for (const design of [...usual, ...starters]) {
      const { chip, memory, radio } = chipsOf(plan(design, bodyShape(design)));
      const found = [chip.places.length, memory.places.length > 0, radio.places.length > 1];
      expect(found, `${design.year} ${design.name}`).toEqual([1, true, true]);
    }
  });
});
