import { expect, it } from 'vitest';
import { freeName, modelName, NAME_ROOM, sequelName } from './naming';

const named = (...names: string[]) => names.map((name) => ({ name }));

it('finds the next name that is free', () => {
  expect(freeName('Nightjar', named('Pip'))).toBe('Nightjar');
  expect(freeName('Nightjar', named('Nightjar', 'Nightjar 2'))).toBe('Nightjar 3');
  expect(modelName(named('Model One', 'Model Three'))).toBe('Model Two');
  expect(sequelName('Nightjar 2', named('Nightjar', 'Nightjar 2'))).toBe('Nightjar 3');
  expect(sequelName('Model One', named('Model One'))).toBe('Model Two');
});

it('never makes a name longer than the field it is changed in', () => {
  const designs = named('Twenty four letters long');
  for (let i = 0; i < 12; i++) designs.push({ name: sequelName(designs.at(-1)!.name, designs) });
  expect(new Set(designs.map((d) => d.name)).size).toBe(13);
  for (const { name } of designs) expect(name.length).toBeLessThanOrEqual(NAME_ROOM);
  expect(designs[1]!.name).toBe('Twenty four letters lo 2');
  expect(freeName('A name that came with a save code', [])).toBe('A name that came with a');
});

it('does not cut an emoji in half', () => {
  const name = `${'x'.repeat(21)}📱📱`;
  const next = freeName(name, named(freeName(name, [])));
  expect(next).toBe(`${'x'.repeat(21)} 2`);
});
