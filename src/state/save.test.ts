import { describe, expect, it } from 'vitest';
import { newPhone } from '../design/defaults';
import { cleanSettings, defaultSettings, parseSave, repairDesign, repairGame } from './save';

describe('settings', () => {
  it('keeps what makes sense and fills in the rest', () => {
    const odd = { musicVolume: 'loud', units: 'imperial', extra: 1, sounds: 'yes', quality: 'low' };
    expect(cleanSettings(odd)).toEqual({ ...defaultSettings, units: 'imperial', quality: 'low' });
    for (const nothing of [undefined, null, 'x', []])
      expect(cleanSettings(nothing)).toEqual(defaultSettings);
  });

  it('keeps the volume between silent and full', () => {
    expect(cleanSettings({ musicVolume: -3 }).musicVolume).toBe(0);
    expect(cleanSettings({ musicVolume: 1e9 }).musicVolume).toBe(1);
    expect(cleanSettings({ musicVolume: NaN }).musicVolume).toBe(0.6);
  });

  it('puts up with the theme that old saves have, and drops it', () => {
    expect(cleanSettings({ theme: 'light', units: 'imperial' })).toEqual({
      ...defaultSettings,
      units: 'imperial',
    });
  });
});

describe('designs', () => {
  it('leaves a whole design as it is', () => {
    const phone = { ...newPhone(), aim: 'power', stage: 'locked', software: { support: 4 } };
    expect(repairDesign(structuredClone(phone))).toEqual(phone);
  });

  it('gives new fields their usual values when they are missing or odd', () => {
    const { aim: _aim, stage: _stage, software: _software, ...old } = newPhone();
    const usual = { aim: 'everyday', stage: 'draft', software: { support: 2 } };
    expect(repairDesign(old)).toMatchObject(usual);
    expect(repairDesign({ ...old, aim: 'pirates', stage: 'lost', software: 3 })).toMatchObject(
      usual,
    );
    expect(repairDesign({ ...old, software: { support: 99 } })!.software.support).toBe(4);
    expect(repairDesign({ ...old, software: { support: -1 } })!.software.support).toBe(1);
  });

  it('only takes real colours', () => {
    const phone = newPhone();
    const back = { ...phone.back, colour: 'red; background: url(x)' };
    expect(repairDesign({ ...phone, back })!.back.colour).toBe('#f2663c');
  });

  it('turns down what is not a phone', () => {
    for (const raw of [null, 3, [], {}, { kind: 'phone' }, { ...newPhone(), kind: 'kettle' }])
      expect(repairDesign(raw)).toBeNull();
  });
});

describe('a whole save', () => {
  it('keeps phones whose company cannot be read', () => {
    const game = repairGame({ company: 'gone', designs: [newPhone({ id: 'a' })] })!;
    expect(game.company.name).toBe('My company');
    expect(game.designs).toHaveLength(1);
    expect(repairGame({ company: null, designs: [] })).toBeNull();
  });

  it('leaves odd lines out of the diary', () => {
    const company = { name: 'Moth' };
    const diary = [
      { at: 1, key: 'k', text: 'Fine' },
      { at: 'x', text: 'No' },
      7,
      { at: 2, text: 'Ok' },
    ];
    expect(repairGame({ company, diary })!.diary).toEqual([
      { at: 1, key: 'k', text: 'Fine' },
      { at: 2, key: '2', text: 'Ok' },
    ]);
  });

  it('is nothing when it is not one of ours', () => {
    for (const text of [null, '', '{', '[]', '{"version":2}']) expect(parseSave(text)).toBeNull();
  });
});
