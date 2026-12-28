import { describe, expect, it } from 'vitest';
import { catalog, choices, pick } from '../catalog';
import { leastFor } from '../selwick';
import { klasses, presetsFor, template } from '../templates';
import type { PhoneDesign } from '../types';
import { YEARS } from '../years';
import {
  drinkersOf,
  type Figures,
  figures,
  flatAt,
  gigabytes,
  imperial,
  measure,
  PORT_WATTS,
} from './index';
import { networkOf } from './network';

type Part = 'body' | 'back' | 'display' | 'front' | 'camera' | 'details' | 'inside';
const change =
  <K extends Part>(part: K, over: Partial<PhoneDesign[K]>) =>
  (d: PhoneDesign): PhoneDesign => ({ ...d, [part]: { ...d[part], ...over } });
const titles = (f: Figures) => f.problems.map((p) => p.title);
const textOf = (f: Figures, id: keyof Figures['scores']) =>
  f.scores[id].reasons.map((r) => r.text).join(' ');

describe('a day', () => {
  it('ends at a moment people can picture', () => {
    expect(flatAt(0.5).text).toBe('3pm on Monday');
    expect(flatAt(1).text).toBe('11pm on Monday');
    expect(flatAt(1.38).text).toBe('noon on Tuesday');
    expect(flatAt(2.2).text).toBe('8am on Wednesday');
    expect(flatAt(0.5).day).toBe(0);
    expect(flatAt(40).text).toBe('the week after');
  });

  it('is what an ordinary phone of any year gets through, but two are not', () => {
    for (const year of YEARS) {
      const { days } = figures(template(year, 'middle')).battery;
      expect(days, String(year)).toBeGreaterThan(1);
      expect(days, String(year)).toBeLessThan(2);
    }
  });

  it('is shared out among what drinks the battery, to the last per cent', () => {
    for (const year of YEARS) {
      const shares = drinkersOf(measure(template(year, 'middle'))).map((d) => d.share);
      expect(
        shares.reduce((a, b) => a + Math.round(b * 100), 0),
        String(year),
      ).toBe(100);
    }
  });

  it('is two days with the two-day battery, on every phone of every year', () => {
    for (const year of YEARS)
      for (const klass of klasses) {
        const phone = template(year, klass);
        const preset = presetsFor('power', phone).find((p) => p.id === 'twoDays')!;
        expect(figures(preset.apply(phone)).battery.days, `${klass} ${year}`).toBeGreaterThan(2);
      }
  });

  it('is never promised by the verdict when the battery cannot give it', () => {
    for (const year of YEARS)
      for (const mAh of [500, 900, 1500, 3000, 6000]) {
        const f = figures(change('inside', { battery: mAh })(template(year, 'middle')));
        const verdict = f.overall.reasons.map((r) => r.text).join(' ');
        const promised = /two days/.test(verdict)
          ? 2
          : /full day|gets through/.test(verdict)
            ? 1
            : 0;
        expect(f.battery.days, `${mAh} mAh in ${year}: ${verdict}`).toBeGreaterThanOrEqual(
          promised,
        );
      }
  });
});

describe('memory and storage', () => {
  it('stop a phone below what the system needs, and the way out works', () => {
    for (const year of [2010, 2014, 2018, 2023, 2026]) {
      const poor = change('inside', { chip: 'minnow1', ram: 0.125, storage: 0.5 })(
        template(year, 'middle'),
      );
      expect(titles(figures(poor))).toEqual(
        expect.arrayContaining(['Selwick needs more memory', 'Selwick needs more storage']),
      );
      let d = poor;
      for (let i = 0; i < 4; i++) {
        const stop = figures(d).problems.find((p) => p.level === 'stop');
        if (stop) d = stop.fix!.apply(d);
      }
      expect(d.inside.ram).toBe(leastFor({ year }).ram);
      expect(figures(d).problems.filter((p) => p.level === 'stop')).toEqual([]);
    }
  });

  it('make a starved phone clearly slower', () => {
    const phone = template(2026, 'middle');
    const starved = change('inside', { ram: 1 })(phone);
    const lost = figures(phone).scores.speed.value - figures(starved).scores.speed.value;
    expect(lost).toBeGreaterThanOrEqual(15);
  });
});

describe('the network', () => {
  it('is never what buyers expect when it needs a satellite', () => {
    const says = (modem: string, year: number) =>
      textOf(figures(change('inside', { modem })(template(year, 'top'))), 'extras');
    for (const year of [2023, 2024, 2025, 2026])
      expect(says('5gSatellite', year)).toContain(
        `5G with satellite is ahead of most phones of ${year}.`,
      );
    expect(says('5g', 2024)).toContain('5G is what buyers expect in 2024.');
    expect(networkOf(pick(catalog.modems, '3g'), 4)).toBe('behind');
    expect(networkOf(pick(catalog.modems, '2g'), 4)).toBe('slow');
  });
  it('goes dark for the oldest radios, and says when', () => {
    const old = change('inside', { modem: '2g' })(template(2020, 'entry'));
    const stop = figures(old).problems.find((p) => p.title === 'No network answers it')!;
    expect(stop.level).toBe('stop');
    expect(stop.detail).toContain('2019');
    expect(titles(figures(stop.fix!.apply(old)))).not.toContain(stop.title);
    expect(
      titles(figures(change('inside', { modem: '2g' })(template(2012, 'entry')))),
    ).not.toContain(stop.title);
  });
});

describe('the charging port', () => {
  const flagship = template(2026, 'top');
  const withPort = (port: PhoneDesign['details']['port'], charge: number) =>
    figures(change('details', { port })(change('inside', { charge })(flagship)));

  it('only carries what its plug can carry', () => {
    for (const { value } of catalog.charge)
      for (const [port, most] of Object.entries(PORT_WATTS)) {
        if (port === 'none') continue;
        const stops = titles(withPort(port as 'mini', value));
        expect(stops.includes('The plug cannot carry that much'), `${port} at ${value} W`).toBe(
          value > most,
        );
      }
  });

  it('is worth more when people have the cable', () => {
    const extras = (port: PhoneDesign['details']['port']) => withPort(port, 5).scores.extras.value;
    expect(extras('reversible')).toBeGreaterThan(extras('micro') + 5);
    expect(extras('micro')).toBeGreaterThanOrEqual(extras('barrel'));
  });
});

describe('a button on the front', () => {
  const extras = (year: number, button: PhoneDesign['front']['button']) =>
    figures(change('front', { button })(template(year, 'middle'))).scores.extras.value;
  it('matters, and not in the same way for ever', () => {
    expect(extras(2009, 'keys')).toBeGreaterThan(extras(2009, 'round'));
    expect(extras(2009, 'round')).toBeGreaterThan(extras(2009, 'none'));
    expect(extras(2016, 'keys')).toBeLessThan(extras(2016, 'none'));
  });
});

describe('the parts of the first years', () => {
  const middle = (year: number) => template(year, 'middle');
  const lettered = (d: PhoneDesign) =>
    change('display', { bezelBottom: 31 })(change('front', { button: 'letters' })(d));

  it('leave the first phone of the game as it was', () => {
    const { cost, heat } = figures(middle(2007));
    expect(cost.total).toBe(120.13);
    expect(Math.round(heat.skin)).toBe(39);
  });
  it('give the people who write a keyboard, and take the screen for it', () => {
    const [plain, letters] = [figures(middle(2008)), figures(lettered(middle(2008)))];
    const likes = (f: Figures) => f.tastes.business.map((t) => t.effect).reduce((a, b) => a + b, 0);
    expect(likes(letters)).toBeGreaterThan(likes(plain) + 0.1);
    expect(letters.scores.screen.value).toBeLessThan(plain.scores.screen.value);
    expect(letters.cost.total).toBeGreaterThan(plain.cost.total);
    const late = change('front', { button: 'none' })(middle(2017));
    expect(figures(lettered(late)).scores.extras.value).toBeLessThan(
      figures(late).scores.extras.value,
    );
  });
  it('rule out what no factory could join, with a way out that works', () => {
    const open = change('details', { openBack: true })(middle(2016));
    const cases: [PhoneDesign, string][] = [
      [change('inside', { water: 'ip68' })(open), 'A back that comes off lets water in'],
      [
        change('back', { material: 'glass', finish: 'gloss' })(open),
        'This back cannot be clipped on',
      ],
      [
        change('camera', { housing: 'slider', lenses: ['wide50', 'ultra12'] })(middle(2021)),
        'The sliding cover hides only one lens',
      ],
    ];
    for (const [phone, title] of cases) {
      const stop = figures(phone).problems.find((p) => p.title === title)!;
      expect(stop?.level, title).toBe('stop');
      expect(titles(figures(stop.fix!.apply(phone)))).not.toContain(title);
    }
  });
  it('need the cord of the headphones to hear the radio', () => {
    const radio = change('inside', { fmRadio: true })(middle(2007));
    const deaf = change('details', { headphone: false })(radio);
    expect(textOf(figures(radio), 'extras')).toContain('plays the radio');
    expect(textOf(figures(deaf), 'extras')).not.toContain('plays the radio');
    expect(titles(figures(deaf))).toContain('The FM radio has no aerial');
  });
  it('write best with a pen on a film that is pressed', () => {
    const pen = change('details', { stylus: true })(middle(2007));
    const film = change('display', { glass: 'pressFilm' })(pen);
    const [glass, pressed] = [figures(pen), figures(film)];
    expect(textOf(pressed, 'extras')).toContain('fine as a pencil');
    expect(pressed.cost.total).toBeLessThan(glass.cost.total);
    expect(pressed.scores.screen.value).toBeLessThan(glass.scores.screen.value);
  });
});

describe('the glass', () => {
  it('beats clear plastic in looks and finish, and plastic beats it in a fall', () => {
    for (const year of [2007, 2012, 2016]) {
      const phone = template(year, 'middle');
      const glass = figures(phone);
      const plastic = figures(change('display', { glass: 'acrylic' })(phone));
      expect(glass.scores.screen.value, String(year)).toBeGreaterThan(
        plastic.scores.screen.value + 5,
      );
      expect(glass.scores.build.value, String(year)).toBeGreaterThanOrEqual(
        plastic.scores.build.value,
      );
      expect(plastic.cost.total).toBeLessThan(glass.cost.total);
      expect(textOf(plastic, 'build')).toMatch(/shrug off|survive/);
    }
  });
});

describe('heat', () => {
  /** The chip on the middle phone of its year, with the cooler people had. */
  const held = (id: string, cooling: string) => {
    const chip = catalog.chips.find((c) => c.id === id)!;
    const ram = Math.min(template(chip.year, 'middle').inside.ram, chip.maxRam);
    return measure(change('inside', { chip: id, cooling, ram })(template(chip.year, 'middle')))
      .heat;
  };
  it('pushes back from the first gigahertz on', () => {
    expect(held('anvil2', 'foil').held).toBeLessThan(0.97);
    expect(held('anvilquad', 'graphite').held).toBeLessThan(0.92);
    expect(held('anvilocta', 'heatPipe').held).toBeLessThan(0.85);
    for (const [calm, cooling] of [
      ['vela3', 'graphite'],
      ['vela4', 'graphite'],
      ['lark4', 'none'],
    ] as const)
      expect(held(calm, cooling).held, calm).toBeGreaterThan(0.98);
  });
  it('is the example of the design document in 2020', () => {
    const bare = held('anvil8', 'graphite');
    expect(bare.held).toBeCloseTo(0.9, 1);
    expect(Math.round(bare.skin)).toBe(44);
    const cooled = held('anvil8', 'vapour');
    expect(cooled.held).toBe(1);
    expect(Math.round(cooled.skin)).toBe(40);
  });
});

describe('the camera', () => {
  it('has two sides: detail by day and light at night', () => {
    const phone = template(2020, 'top');
    const main = (id: string) =>
      figures(change('camera', { lenses: [id, ...phone.camera.lenses.slice(1)], bump: 3 })(phone))
        .scores.camera;
    expect(main('wide108').value).toBeGreaterThan(main('wide12large').value);
    expect(
      main('wide108')
        .reasons.map((r) => r.text)
        .join(' '),
    ).toContain('crop into');
  });
  it('is praised for a face only when the lens deserves it', () => {
    const front = (year: number, selfie: string) =>
      textOf(figures(change('front', { selfie })(template(year, 'top'))), 'camera');
    expect(front(2007, 'selfie03')).toContain('Faces are blocky, as on every phone of 2007');
    expect(front(2010, 'selfie1')).not.toContain('flattering');
    expect(front(2026, 'selfie18')).toContain('sharp and flattering');
  });
});

describe('features', () => {
  it('add days and a little risk, each of them', () => {
    const phone = template(2020, 'middle');
    const { work } = figures(phone);
    const more = [
      change('details', { headphone: true }),
      change('details', { stylus: true }),
      change('inside', { infrared: true }),
      change('inside', { unlock: 'faceAndUnder' }),
    ].map((add) => figures(add(phone)).work);
    for (const { days, faults } of more) {
      expect(days).toBeGreaterThan(work.days);
      expect(faults).toBeGreaterThanOrEqual(work.faults);
    }
    expect(work.days).toBeLessThan(45);
  });
});

describe('words', () => {
  it('write long numbers with a comma, and only years without one', () => {
    const parts = [...Object.values(catalog), ...Object.values(choices)].flat();
    const said = [
      ...parts.flatMap((o) => ('blurb' in o && o.blurb ? [o.blurb] : [])),
      ...YEARS.flatMap((year) => klasses.map((klass) => template(year, klass)))
        .map(change('display', { resolution: 'qhd', refresh: 120 }))
        .flatMap((d) => {
          const { scores, problems } = figures(d);
          const reasons = Object.values(scores).flatMap((s) => s.reasons.map((r) => r.text));
          return [...reasons, ...problems.map((p) => p.detail)];
        }),
    ];
    expect(said.filter((text) => /1,440 lines/.test(text)).length).toBeGreaterThan(3);
    // The code that people pick is not a number.
    const plain = said.map((text) => text.replace('people pick 1234', ''));
    expect(plain.filter((text) => /(?<![\d,.])(?!(19|20)\d\d(?!\d))\d{4,}/.test(text))).toEqual([]);
  });
  it('writes memory in the unit people use', () => {
    expect([0.125, 0.5, 8, 1024, 2048].map(gigabytes)).toEqual([
      '128\u00a0MB',
      '512\u00a0MB',
      '8\u00a0GB',
      '1\u00a0TB',
      '2\u00a0TB',
    ]);
  });
  it('can be read in inches and ounces', () => {
    expect(imperial('It weighs 176\u00a0g and is 8.5\u00a0mm thick, with 4\u00a0GB.')).toBe(
      'It weighs 6.2\u00a0oz and is 0.33\u00a0in thick, with 4\u00a0GB.',
    );
  });
});
