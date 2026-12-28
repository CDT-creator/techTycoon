import { catalog } from '../../catalog';
import { isOut } from '../../days';
import { leastFor } from '../../selwick';
import type { Finish } from '../../types';
import { choice, find, THIRSTY } from '../parts';
import { dropsOf } from '../scores/hand';
import { gigabytes, inline, listed, watts } from '../words';
import { fix, inBox, pack, set } from './change';
import { currentModem, LAST_CALL, logoCrowded, useless } from './remedies';
import { BULKY, type Check, highest, lowestFrom, problem } from './rules';

/** Memory, network, small features, the finish and the box. */
export const detailAdvice: Check[] = [
  (f) => {
    const { ram } = f.d.inside;
    if (ram >= f.usual.ram * 0.4 || ram < leastFor(f.d).ram) return false;
    const step = lowestFrom(catalog.ram, f.usual.ram * 0.7, f.d) ?? ram;
    const next = Math.min(step, highest(catalog.ram, f.chip.maxRam, f.d));
    return problem(
      'warn',
      'inside',
      'It is short of memory',
      `${gigabytes(ram)} is little for ${f.year}, so apps close in the background.`,
      next >= f.usual.ram * 0.4 && fix(`Use ${gigabytes(next)}`, set('inside', { ram: next })),
    );
  },
  (f) => {
    const { storage } = f.d.inside;
    const next = lowestFrom(catalog.storage, f.usual.storage * 0.5, f.d);
    return (
      storage < f.usual.storage * 0.35 &&
      storage >= leastFor(f.d).storage &&
      problem(
        'warn',
        'inside',
        'Storage fills up quickly',
        `${gigabytes(storage)} holds a few apps and not many photos.`,
        next !== undefined && fix(`Use ${gigabytes(next)}`, set('inside', { storage: next })),
      )
    );
  },
  (f) => {
    if (f.year < 2012 || f.modem.generation > f.usual.generation - 0.9) return false;
    if (f.year > (LAST_CALL[f.modem.id] ?? Infinity)) return false;
    const next = currentModem(f);
    return problem(
      'warn',
      'inside',
      'The network is out of date',
      `Shops in ${f.year} advertise ${Math.floor(f.usual.generation + 0.2)}G, and this phone has ${f.modem.name}.`,
      fix(`Use ${next.name}`, set('inside', { modem: next.id })),
    );
  },
  (f) =>
    f.year >= 2016 &&
    f.d.inside.unlock === 'pin' &&
    problem(
      'tip',
      'inside',
      'It only opens with a code',
      `Most phones of ${f.year} read a fingerprint or a face.`,
      fix('Add a fingerprint reader', set('inside', { unlock: 'side' })),
    ),
  (f) =>
    f.year >= 2017 &&
    !f.d.inside.nfc &&
    problem(
      'tip',
      'inside',
      'It cannot pay in shops',
      'A contactless chip costs less than a dollar.',
      fix('Add it', set('inside', { nfc: true })),
    ),
  (f) =>
    f.year >= 2020 &&
    ['mono', 'loud'].includes(f.d.inside.speakers) &&
    problem(
      'tip',
      'inside',
      'There is only one speaker',
      'Films and games sound thin, and a hand covers it.',
      fix('Add a second speaker', set('inside', { speakers: 'stereo' })),
    ),
  (f) =>
    f.year >= 2018 &&
    f.year < 2024 &&
    !f.d.details.simTray &&
    problem(
      'tip',
      'details',
      'Some networks still need a SIM card',
      `Many shops in ${f.year} cannot connect a phone without a tray.`,
      fix('Add a SIM tray', set('details', { simTray: true })),
    ),
  (f) => {
    const { level, weakest } = dropsOf(f);
    if (
      level - f.usual.toughness >= -0.1 ||
      !isOut(find.boxItem('caseClear'), f.d) ||
      inBox(f.d, 'caseClear', 'caseLeather')
    )
      return false;
    return problem(
      'tip',
      'box',
      'It will not take a fall well',
      `The ${weakest} is likely to crack. A case in the box costs less than a dollar.`,
      fix('Add a clear case', pack(['caseClear'])),
    );
  },
  (f) =>
    THIRSTY.includes(f.back.id) &&
    ['ip67', 'ip68'].includes(f.d.inside.water) &&
    problem(
      'tip',
      'back',
      'The back does not like water',
      `The seals hold, but ${inline(f.back.name)} stains and dries slowly.`,
    ),
  (f) =>
    f.d.inside.fmRadio &&
    !f.d.details.headphone &&
    problem(
      'warn',
      'inside',
      'The FM radio has no aerial',
      'It listens through the cord of the headphones, and there is nowhere to plug one in.',
      fix('Leave out the radio', set('inside', { fmRadio: false })),
    ),
  (f) => {
    const wrong = (['frame', 'back'] as const).filter(
      (part) => !f[part].finishes.includes(f.d[part].finish),
    );
    const part = wrong[0];
    if (!part) return false;
    const { name, finishes } = f[part];
    const called = (id: Finish) => choice('finish', id).name.toLowerCase();
    return problem(
      'warn',
      part,
      'This finish does not suit the material',
      `${name} does not take a ${called(f.d[part].finish)} finish.`,
      fix(
        `Use a ${called(finishes[0]!)} finish`,
        ...wrong.map((p) => set(p, { finish: f[p].finishes[0]! })),
      ),
    );
  },
  (f) =>
    logoCrowded(f) &&
    problem(
      'tip',
      'brand',
      'The camera crowds the logo',
      'The camera covers its place, so the logo is squeezed in underneath.',
      fix('Move the logo down', set('brand', { place: 'lower' })),
    ),
  (f) =>
    f.d.brand.place === 'none' &&
    !f.d.brand.wordmark &&
    !f.d.brand.smallPrint &&
    problem(
      'tip',
      'brand',
      'Nothing says who made it',
      'People who like it will not know which name to look for.',
      fix('Add a small logo', set('brand', { place: 'lower', size: 0.7 })),
    ),
  (f) => {
    const bag = inBox(f.d, 'toteBag') && f.d.box.room < 0.5;
    const slim = f.d.box.style === 'slim' && inBox(f.d, ...BULKY);
    if (!bag && !slim) return false;
    return problem(
      'warn',
      'box',
      'The box is too small for what is in it',
      slim ? 'A slim box only has space for flat things.' : 'A tote bag needs a roomy box.',
      fix(
        'Use a larger box',
        slim ? set('box', { style: 'lid' }) : (d) => d,
        bag ? set('box', { room: 0.6 }) : (d) => d,
      ),
    );
  },
  (f) => {
    const wrong = useless(f);
    if (!wrong.length) return false;
    const names = wrong.map((id) => find.boxItem(id).name.toLowerCase().replace('sim', 'SIM'));
    return problem(
      'warn',
      'box',
      'Something in the box does not fit this phone',
      `This phone cannot use the ${listed(names, 'or')}.`,
      fix(
        wrong.length > 1 || names[0]!.endsWith('s') ? 'Take them out' : 'Take it out',
        pack([], wrong),
      ),
    );
  },
  (f) =>
    f.d.details.port !== 'none' &&
    f.d.inside.charge > 0 &&
    !inBox(f.d, 'cable', 'cableBraided') &&
    problem(
      'tip',
      'box',
      'There is no cable in the box',
      'Many buyers will need one on the first day.',
      fix('Add a cable', pack(['cable'])),
    ),
  (f) => {
    const { charge } = f.d.inside;
    const fast = charge >= 15 && isOut(find.boxItem('chargerFast'), f.d);
    const add = fast ? 'chargerFast' : 'charger';
    const wanted = f.year < 2020 || charge >= 65;
    if (!wanted || f.d.details.port === 'none' || !charge || f.d.box.style === 'slim') return false;
    if (inBox(f.d, 'chargerFast') || (add === 'charger' && inBox(f.d, 'charger'))) return false;
    return problem(
      'tip',
      'box',
      'The box has no charger to match',
      f.year < 2020
        ? `Everyone expects a charger in ${f.year}.`
        : `Few people own a charger that reaches ${watts(charge)}.`,
      fix(`Add a ${add === 'charger' ? '' : 'fast '}wall charger`, pack([add], ['charger'])),
    );
  },
];
