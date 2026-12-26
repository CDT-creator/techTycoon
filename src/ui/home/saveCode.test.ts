import { describe, expect, it } from 'vitest';
import { newPhone } from '../../design/defaults';
import { defaultSettings, type SaveData } from '../../state/store';
import { cleanSettings, readCode, saveCode } from './saveCode';

const save: SaveData = {
  version: 1,
  company: { founder: 'Zoë', name: 'Moth & Lamp', logo: 'orbit', colour: '#f2663c' },
  designs: [newPhone({ id: 'a', name: 'Nightjar' }), newPhone({ id: 'b', name: 'Café' })],
  diary: [{ at: 5, key: 'x', text: 'Founded Moth & Lamp' }],
  settings: { ...defaultSettings, theme: 'dark' },
  lastSeen: 9,
};

describe('save code', () => {
  it('brings the whole game back', async () => {
    const code = await saveCode(save);
    expect(code).toMatch(/^TECH1-[\w-]+$/);
    expect(await readCode(code)).toEqual(save);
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

  it('ignores settings that make no sense', () => {
    const odd = { theme: 'pink', musicVolume: 'loud', units: 'imperial', extra: 1 } as object;
    expect(cleanSettings(odd)).toEqual({ ...defaultSettings, units: 'imperial' });
  });
});
