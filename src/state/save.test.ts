import { describe, expect, it } from 'vitest';
import { newPhone } from '../design/defaults';
import { figures } from '../design/engineering';
import {
  cleanSettings,
  defaultSettings,
  isObject,
  parseSave,
  repairDesign,
  repairGame,
} from './save';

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
    const phone = {
      ...newPhone(),
      aim: 'power',
      stage: 'locked',
      signedAt: 7,
      signature: '(z P',
      software: { support: 4 },
    };
    expect(repairDesign(structuredClone(phone))).toEqual(phone);
  });

  it('takes a signature only where one belongs, and dates the old ones', () => {
    const signed = newPhone({ stage: 'locked', signature: '(z P', updatedAt: 99 });
    expect(repairDesign(signed)).toMatchObject({ signature: '(z P', signedAt: 99 });
    for (const signature of ['~~{}', '', 7, 'P'.repeat(1201)])
      expect(repairDesign({ ...signed, signature })).not.toHaveProperty('signature');
    const draft = repairDesign({ ...signed, stage: 'draft', signedAt: 7 });
    expect(draft).not.toHaveProperty('signature');
    expect(draft).not.toHaveProperty('signedAt');
  });

  it('gives new fields their usual values when they are missing or odd', () => {
    const { aim: _aim, stage: _stage, software: _software, ...old } = newPhone();
    const usual = { aim: 'everyday', stage: 'draft', software: { support: 4 } };
    expect(repairDesign(old)).toMatchObject(usual);
    expect(repairDesign({ ...old, aim: 'pirates', stage: 'lost', software: 3 })).toMatchObject(
      usual,
    );
    const promised = (year: number) =>
      repairDesign({ ...old, year, software: { support: 99 } })!.software.support;
    expect([2010, 2021, 2026].map(promised)).toEqual([4, 5, 7]);
    expect(repairDesign({ ...old, software: { support: -1 } })!.software.support).toBe(1);
  });

  it('puts the usual word back wherever a save says something nobody knows', () => {
    const phone = newPhone({ id: 'odd' });
    const parts = Object.entries(phone).filter(([, part]) => isObject(part));
    let words = 0;
    for (const [part, values] of parts)
      for (const [key, value] of Object.entries(values)) {
        if (typeof value !== 'string') continue;
        words++;
        const raw = { ...phone, [part]: { ...values, [key]: 'usbz' } };
        const mended = repairDesign(structuredClone(raw))!;
        // A part that is not in the catalogue falls back to the first one there. Free text stays.
        const list = /^(material|panel|resolution|glass|selfie|chip|cooling|modem|stock)$/.test(
          key,
        );
        const free = /^(smallPrint|message|sideText)$/.test(key);
        if (!list && !free) expect(mended, `${part}.${key}`).toEqual(phone);
        expect(() => figures(mended), `${part}.${key}`).not.toThrow();
      }
    expect(words).toBeGreaterThan(40);
  });

  it('keeps every amount between the ends of its slider, and at least one lens', () => {
    const phone = newPhone({ id: 'odd' });
    const wild = {
      ...phone,
      body: { ...phone.body, width: 1e9, height: -4, thickness: Infinity },
      inside: { ...phone.inside, battery: 1e7 },
      camera: { ...phone.camera, lenses: [] },
    };
    const mended = repairDesign(wild)!;
    expect(mended.body).toMatchObject({ width: 90, height: 90, thickness: phone.body.thickness });
    expect(mended.inside.battery).toBe(10_000);
    expect(mended.camera.lenses).toEqual(phone.camera.lenses);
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

it('keeps the lines on a box, and leaves out what no box could say', () => {
  const phone = newPhone();
  const claims = [
    { kind: 'fall', value: 1.4 },
    { kind: 'fall', value: 2 },
    { kind: 'wishes', value: 3 },
    { kind: 'water', value: 1e9 },
  ];
  const saved = repairDesign({ ...phone, box: { ...phone.box, claims } })!;
  const [fall, water, ...rest] = saved.box.claims!;
  expect(fall).toEqual({ kind: 'fall', value: 1.4 });
  expect(water!.kind).toBe('water');
  expect(water!.value).toBeLessThan(1000);
  expect(rest).toEqual([]);
  expect(repairDesign(phone)!.box).not.toHaveProperty('claims');
});
