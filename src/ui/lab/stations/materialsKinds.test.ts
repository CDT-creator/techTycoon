import { describe, expect, it } from 'vitest';
import { catalog } from '../../../design/catalog';
import { shelfPhoto } from '../../design/pictures/samplesShelf';
import { drawersOf, kindOf, touchOf } from './materialsKinds';

const both = [
  ['back', catalog.backs],
  ['frame', catalog.frames],
] as const;

describe('the sample cupboard', () => {
  it('keeps each material in one drawer, and none before its year', () => {
    for (const [, materials] of both)
      for (const year of [2007, 2014, 2026]) {
        const found = drawersOf(materials, { year }, materials[0]!.id).flatMap((d) => d.materials);
        const open = materials.filter((m) => m.year <= year);
        expect(found.length).toBe(open.length);
        expect(new Set(found)).toEqual(new Set(open));
      }
  });

  it('still holds the one in use when it is ahead of its time', () => {
    const late = catalog.backs.find((m) => m.year > 2007)!;
    const drawers = drawersOf(catalog.backs, { year: 2007 }, late.id);
    expect(drawers.find((d) => d.id === kindOf(late))!.materials).toContain(late);
  });

  it('has a photograph of every material (run samples/bake.mjs after adding one)', () => {
    for (const [part, materials] of both)
      for (const m of materials) expect(shelfPhoto(part, m.id), `${part} ${m.id}`).toBeTruthy();
  });

  it('calls metal colder than glass, and glass colder than wool', () => {
    const warmth = (id: string) => touchOf(catalog.backs.find((m) => m.id === id)!).warmth;
    expect(warmth('aluminium')).toBeLessThan(warmth('glass'));
    expect(warmth('glass')).toBeLessThan(warmth('polycarbonate'));
    expect(warmth('polycarbonate')).toBeLessThan(warmth('wool'));
  });
});
