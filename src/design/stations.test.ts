import { expect, it } from 'vitest';
import { choices } from './catalog';
import { figures, type ProblemGroup } from './engineering';
import { type StationId, stationOf } from './stations';
import { template } from './templates';

it.each<[StationId, ProblemGroup, string[]]>([
  [
    'power',
    'inside',
    [
      'It runs flat early',
      'There is room for a larger battery',
      'Charging this fast ages the battery',
      'The charging electronics do nothing',
      '45 W charging',
    ],
  ],
  [
    'features',
    'inside',
    [
      'A fan lets water in',
      'It cannot pay in shops',
      'It only opens with a code',
      'The reader cannot see through this screen',
      'The reader has no home button',
      'There is only one speaker',
    ],
  ],
  [
    'core',
    'inside',
    [
      'The chip overheats',
      'Better cooling would pay off',
      'It is short of memory',
      'Storage fills up quickly',
      'The network is out of date',
      'Too much memory for the chip',
    ],
  ],
  ['power', 'details', ['The charging port is too tall', 'The plug cannot carry that much']],
  ['features', 'details', ['The headphone socket is too tall', 'The stylus does not fit']],
])('sends to the %s bench what is solved there (%s)', (station, group, titles) => {
  for (const title of titles) expect(stationOf(group, title), title).toBe(station);
});

it('finds the bench of every part that has a name of its own', () => {
  const names = (group: 'unlock' | 'speakers' | 'haptics' | 'water' | 'port') =>
    choices[group].filter((o) => !['none', 'basic'].includes(o.id)).map((o) => o.name);
  for (const group of ['unlock', 'speakers', 'haptics', 'water'] as const)
    for (const name of names(group)) expect(stationOf('inside', name), name).toBe('features');
  for (const name of names('port')) expect(stationOf('details', name), name).toBe('power');
});

it('sends a phone with too small a battery to the power bench, with one remedy', () => {
  const usual = template(2024, 'middle');
  const { problems } = figures({ ...usual, inside: { ...usual.inside, battery: 3400 } });
  const about = problems.filter((p) => stationOf(p.group, p.title) === 'power' && p.fix);
  expect(about.map((p) => [p.level, p.title])).toEqual([['warn', 'It runs flat early']]);
});
