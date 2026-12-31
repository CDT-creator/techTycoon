import { describe, expect, it } from 'vitest';
import { newPhone } from '../../design/defaults';
import { pack } from '../../state/pack';
import { FakeDrawer } from '../../state/fakes';
import { defaultSettings, openGame, type SaveData } from '../../state/store';
import { openCompany } from '../../state/testing';
import { readCode, saveCode } from './saveCode';

const save: SaveData = {
  version: 1,
  company: { founder: 'Zoë', name: 'Moth & Lamp', logo: 'orbit', colour: '#f2663c' },
  designs: [newPhone({ id: 'a', name: 'Nightjar' }), newPhone({ id: 'b', name: 'Café' })],
  diary: [{ at: 5, key: 'x', text: 'Founded Moth & Lamp' }],
  settings: { ...defaultSettings, units: 'imperial' },
  lastSeen: 9,
};

describe('save code', () => {
  it('brings the whole game back', async () => {
    const code = await saveCode(save);
    expect(code).toMatch(/^TECH1-[\w-]+$/);
    expect(await readCode(code)).toEqual(save);
  });

  it('carries the calendar, the money, the sales and an order that is on its way', async () => {
    const { get, id, until, look, business } = openCompany(13);
    until('plan');
    get().order(5000, 'medium');
    until('launch');
    look();
    for (let i = 0; i < 14; i++) get().tick();
    expect(get().reorder(id, 2000)).toBe(true);
    const next = get().duplicate(id)!;
    get().lock(next);
    expect(get().develop(next)).toBe(true);
    const read = await readCode(await saveCode(get().saveOf()!));

    const elsewhere = openGame(new FakeDrawer()).useGame.getState;
    expect(elsewhere().addGame(read!)).toBe(1);
    expect(elsewhere().business).toEqual(business());
    expect(elsewhere().business!.products[0]!.coming!.units).toBe(2000);
    expect(elsewhere().designs).toEqual(get().designs);

    // And once more when the sale is over, which is written in fewer letters.
    get().clearStock(id);
    const later = await readCode(await saveCode(get().saveOf()!));
    expect(later!.business).toEqual(business());
  });

  it('survives line breaks added by a message app', async () => {
    const code = await saveCode(save);
    const broken = ` ${code.match(/.{1,60}/g)!.join('\n')}\n`;
    expect(await readCode(broken)).toEqual(save);
  });

  it('turns down anything else', async () => {
    const code = await saveCode(save);
    for (const text of ['', 'hello', 'TECH1-', 'TECH1-hello', code.slice(0, -40), '{"version":1}'])
      expect(await readCode(text), text.slice(0, 20)).toBeNull();
  });

  it('still reads codes made before designs had an aim and settings lost their theme', async () => {
    const { aim: _aim, stage: _stage, software: _software, ...before } = save.designs[0]!;
    const old = {
      ...save,
      designs: [before],
      settings: { theme: 'dark', units: 'imperial', musicVolume: 'loud' },
    };
    const code = `TECH${await pack(JSON.stringify(old))}`;
    expect(await readCode(code)).toEqual({ ...save, designs: [save.designs[0]] });
  });
});
