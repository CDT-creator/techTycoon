import { catalog, choices } from '../../catalog';
import { byArrival, firstOut, isOut } from '../../days';
import { chipFor, leastFor, versionOf } from '../../selwick';
import { round, up } from '../maths';
import { CHARGES_THROUGH, PORT_HEIGHT, PORT_WATTS, STYLUS } from '../measure';
import { choice, find } from '../parts';
import {
  article,
  gigabytes,
  inline,
  lensName,
  mm,
  NBSP,
  percent,
  thousands,
  watts,
} from '../words';
import { fix, remake, set } from './change';
import {
  clearEdge,
  crowdedOut,
  currentModem,
  EDGE_PARTS,
  fitFix,
  LAST_CALL,
  readerElsewhere,
  smallerCamera,
} from './remedies';
import {
  bends,
  borders,
  BUTTON_BORDER,
  cameraFits,
  type Check,
  FACE_BORDER,
  FACE_CUTOUTS,
  highest,
  isThin,
  partsOf,
  problem,
  ringShare,
  selfieBorder,
  SOFT_EDGE,
  thicker,
  TOO_NEW,
} from './rules';

/** Things that make a phone impossible to build. */
export const stops: Check[] = [
  (f) => {
    const late = partsOf(f).filter(({ part }) => !isOut(part, f.d));
    if (!late.length) return false;
    const last = late.reduce((a, b) => (byArrival(b.part, a.part) > 0 ? b : a));
    const { group, name } = last;
    const others = late.length - 1;
    const more = others ? `, nor ${others} other ${others > 1 ? 'parts' : 'part'} of it` : '';
    return problem(
      'stop',
      group,
      TOO_NEW,
      `Nobody sells “${name}” ${f.d.day ? 'on its day' : `in ${f.year}`}${more}.`,
      fix('Move it to the year of its parts', ({ day: _day, ...d }) => ({
        ...d,
        year: last.part.year,
      })),
    );
  },
  (f) => {
    const { layers, space, port, socket, stylus } = f.needs;
    const { thickness } = f.body;
    if (!isThin([layers, space], thickness)) return false;
    const need = up(Math.max(layers, space, port, socket, stylus));
    const largest = f.space.lines.reduce((top, l) => (l.volume > top.volume ? l : top));
    const holds = round(f.space.total, 1);
    // However little is missing, the two figures must not look alike.
    const asked = Math.max(round(f.space.used, 1), round(holds + 0.1, 1));
    const detail =
      space > layers
        ? `The parts need ${asked}${NBSP}cm³, and the body holds ${holds}. Of what they need, ${round(largest.volume, 1)} is ${largest.label.toLowerCase()}.`
        : `The screen, the board and the back stack up to ${mm(up(layers))}, and the phone is ${mm(thickness)} thick.`;
    return problem('stop', 'body', 'The insides do not fit', detail, fitFix(f, need));
  },
  (f) => {
    const { thickness, bump } = f.body;
    if (!isThin([f.needs.camera], thickness)) return false;
    const deepest = f.lenses.reduce((top, l) => (l.depth > top.depth ? l : top));
    const raised = Math.max(bump, Math.min(4.6, up(f.lensReach - thickness)));
    const body = Math.max(thickness, up(f.lensReach - raised));
    return problem(
      'stop',
      'camera',
      'The camera is too deep',
      `The ${lensName(deepest)} needs ${mm(f.needs.camera - thickness)} more than the body and its bump give it.`,
      fix(
        body > thickness
          ? `Raise the bump and make it ${mm(body)} thick`
          : `Raise the bump to ${mm(raised)}`,
        set('camera', { bump: raised }),
        set('body', { thickness: body }),
      ),
    );
  },
  (f) => {
    const { needs, body, d } = f;
    return (
      isThin([needs.port], body.thickness) &&
      problem(
        'stop',
        'details',
        'The charging port is too tall',
        `“${choice('port', d.details.port).name}” needs a body at least ${mm(needs.port)} thick.`,
        thicker(up(needs.port)),
      )
    );
  },
  (f) => {
    const { needs, body } = f;
    return (
      isThin([needs.socket], body.thickness) &&
      problem(
        'stop',
        'details',
        'The headphone socket is too tall',
        `It needs a body at least ${mm(needs.socket)} thick, and this one is ${mm(body.thickness)}.`,
        needs.socket - body.thickness < 0.5
          ? thicker(up(needs.socket))
          : fix('Leave out the socket', set('details', { headphone: false })),
      )
    );
  },
  (f) => {
    const { needs, body } = f;
    const short = f.d.details.stylus && body.height < STYLUS.length;
    if (!short && !isThin([needs.stylus], body.thickness)) return false;
    return problem(
      'stop',
      'details',
      'The stylus does not fit',
      `It needs a body ${mm(STYLUS.length)} tall and ${mm(STYLUS.height)} thick.`,
      short
        ? fix('Leave out the stylus', set('details', { stylus: false }))
        : thicker(up(needs.stylus)),
    );
  },
  (f) => {
    const { port } = f.d.details;
    const { charge, wireless } = f.d.inside;
    if ((port !== 'none' && charge > 0) || wireless > 0) return false;
    const fitting =
      f.body.thickness < PORT_HEIGHT.micro
        ? 'magnetic'
        : firstOut(choices.port, ['reversible', 'micro', 'mini'], f.d);
    const plug = port === 'none' ? fitting : port;
    const power = highest(
      catalog.charge,
      Math.min(PORT_WATTS[plug], charge || f.usual.charge),
      f.d,
    );
    return problem(
      'stop',
      'details',
      'There is no way to charge it',
      'It has no working port and no wireless charging.',
      fix(
        `Add charging at ${watts(power)}`,
        set('details', { port: plug }),
        set('inside', { charge: power }),
      ),
    );
  },
  (f) => {
    const { port } = f.d.details;
    const { charge } = f.d.inside;
    const most = PORT_WATTS[port];
    if (port === 'none' || charge <= most) return false;
    const larger =
      isOut(choice('port', 'reversible'), f.d) && f.body.thickness >= PORT_HEIGHT.reversible;
    const less = highest(catalog.charge, most, f.d);
    return problem(
      'stop',
      'details',
      'The plug cannot carry that much',
      `“${choice('port', port).name}”: ${watts(most)} at most, not ${watts(charge)}.`,
      larger
        ? fix('Use the two-way plug', set('details', { port: 'reversible' }))
        : fix(`Charge at ${watts(less)}`, set('inside', { charge: less })),
    );
  },
  (f) => {
    const { charge, wireless } = f.d.inside;
    if (!wireless || f.back.radio >= CHARGES_THROUGH) return false;
    const wired = f.d.details.port !== 'none' && charge > 0;
    const glass = isOut(find.back('glass'), f.d);
    return problem(
      'stop',
      'back',
      'The back blocks wireless charging',
      `${f.back.name} does not let the charging field through.`,
      wired
        ? fix('Turn off wireless charging', set('inside', { wireless: 0 }))
        : fix(
            `Use a ${glass ? 'glass' : 'plastic'} back`,
            remake('back', glass ? 'glass' : 'polycarbonate'),
          ),
    );
  },
  (f) => {
    const { refresh } = f.d.display;
    if (refresh <= f.panel.maxRefresh) return false;
    const most = highest(catalog.refresh, f.panel.maxRefresh, f.d);
    return problem(
      'stop',
      'display',
      'The screen cannot run that fast',
      `The ${inline(f.panel.name)} reaches ${f.panel.maxRefresh}${NBSP}Hz at most, not ${refresh}${NBSP}Hz.`,
      fix(`Run it at ${most}${NBSP}Hz`, set('display', { refresh: most })),
    );
  },
  (f) => {
    const { maxBrightness, name } = f.panel;
    return (
      f.d.display.brightness > maxBrightness &&
      problem(
        'stop',
        'display',
        'The screen cannot get that bright',
        `The ${inline(name)} reaches ${thousands(maxBrightness)} nits at most.`,
        fix(
          `Set it to ${thousands(maxBrightness)} nits`,
          set('display', { brightness: maxBrightness }),
        ),
      )
    );
  },
  (f) => {
    const { ram } = f.d.inside;
    const { name, maxRam } = f.chip;
    if (ram <= maxRam) return false;
    const least = leastFor(f.d).ram;
    // An old chip can be too small for the system. Then the chip has to go, not the memory.
    const chip = maxRam < least ? chipFor(least, f.d) : null;
    return problem(
      'stop',
      'inside',
      'Too much memory for the chip',
      `The ${name} can use ${gigabytes(maxRam)} at most, not ${gigabytes(ram)}.`,
      chip
        ? fix(
            `Use the ${chip.name}`,
            set('inside', { chip: chip.id, ram: Math.min(ram, chip.maxRam) }),
          )
        : fix(`Use ${gigabytes(maxRam)}`, set('inside', { ram: maxRam })),
    );
  },
  (f) => {
    const { ram } = f.d.inside;
    const least = leastFor(f.d).ram;
    if (ram >= least) return false;
    const chip = f.chip.maxRam < least ? chipFor(least, f.d) : null;
    return problem(
      'stop',
      'inside',
      'Selwick needs more memory',
      `Selwick ${versionOf(f.d)} does not start with less than ${gigabytes(least)}, and this phone has ${gigabytes(ram)}.`,
      fix(
        `Use ${gigabytes(least)}${chip ? ` and the ${chip.name}` : ''}`,
        set('inside', { ram: least, ...(chip ? { chip: chip.id } : {}) }),
      ),
    );
  },
  (f) => {
    const { storage } = f.d.inside;
    const least = leastFor(f.d).storage;
    if (storage >= least) return false;
    return problem(
      'stop',
      'inside',
      'Selwick needs more storage',
      `Selwick ${versionOf(f.d)} fills ${gigabytes(least / 2)} by itself, and this phone has ${gigabytes(storage)}.`,
      fix(`Use ${gigabytes(least)}`, set('inside', { storage: least })),
    );
  },
  (f) => {
    const last = LAST_CALL[f.modem.id];
    if (!last || f.year <= last) return false;
    const next = currentModem(f);
    return problem(
      'stop',
      'inside',
      'No network answers it',
      `The last ${inline(f.modem.name)} masts went dark in ${last}, so it can neither call nor browse.`,
      fix(`Use ${next.name}`, set('inside', { modem: next.id })),
    );
  },
  (f) => {
    const waterfall = f.d.body.profile === 'waterfall';
    // Any glass can be ground to a soft edge. Past that the picture itself has to bend.
    if (bends(f) || (!waterfall && f.d.display.curve <= SOFT_EDGE)) return false;
    return problem(
      'stop',
      'display',
      'This screen cannot bend',
      `The ${inline(f.panel.name)} is rigid, so the picture cannot curve over the sides.`,
      fix(
        'Make the front flat',
        set('display', { curve: Math.min(f.d.display.curve, SOFT_EDGE) }),
        waterfall ? set('body', { profile: 'flat' }) : (d) => d,
      ),
    );
  },
  (f) =>
    f.d.display.cutout === 'under' &&
    !bends(f) &&
    problem(
      'stop',
      'display',
      'The camera cannot hide under this screen',
      `Light only gets through a flexible OLED, and this is ${article(inline(f.panel.name))}.`,
      fix('Cut a small hole instead', set('display', { cutout: 'punchCentre' })),
    ),
  (f) => {
    const { unlock } = f.d.inside;
    if (unlock !== 'underScreen' && unlock !== 'faceAndUnder') return false;
    if (f.panel.kind === 'oled') return false;
    return problem(
      'stop',
      'inside',
      'The reader cannot see through this screen',
      `A fingerprint reader looks up between the dots of an OLED. The light of the ${inline(f.panel.name)} is in its way.`,
      unlock === 'faceAndUnder'
        ? fix('Keep only the face scan', set('inside', { unlock: 'face' }))
        : readerElsewhere(f),
    );
  },
  (f) => {
    if (f.d.inside.unlock !== 'home' || ['round', 'pill'].includes(f.d.front.button)) return false;
    return problem(
      'stop',
      'inside',
      'The reader has no home button',
      'This fingerprint reader sits inside a round or pill button on the front.',
      readerElsewhere(f),
    );
  },
  (f) => {
    const { unlock } = f.d.inside;
    const { cutout, bezelTop } = f.d.display;
    if (!unlock.startsWith('face') || FACE_CUTOUTS.includes(cutout) || bezelTop >= FACE_BORDER)
      return false;
    const wide = bends(f) ? firstOut(choices.cutout, ['pill', 'notch'], f.d) : 'notch';
    return problem(
      'stop',
      'display',
      'The face scanner has no space',
      `It needs a notch, a pill or a top border of ${mm(FACE_BORDER)}.`,
      fix(`Add a ${wide}`, set('display', { cutout: wide })),
    );
  },
  (f) => {
    const need = selfieBorder(f);
    const { bezelTop, bezelBottom } = f.d.display;
    const below = bezelBottom >= need && f.d.front.button === 'none';
    if (bezelTop >= need || below) return false;
    return problem(
      'stop',
      'display',
      'The front camera has no space',
      `Without a hole or a notch it needs a border of ${mm(need)}.`,
      isOut(choice('cutout', 'punchCentre'), f.d)
        ? fix('Cut a small hole for it', set('display', { cutout: 'punchCentre' }))
        : fix(`Make the top border ${mm(need)}`, set('display', { bezelTop: need })),
    );
  },
  (f) => {
    const { button } = f.d.front;
    const need = BUTTON_BORDER[button];
    if (f.d.display.bezelBottom >= need) return false;
    return problem(
      'stop',
      'front',
      'The front button does not fit',
      `The lower border has to be ${mm(need)} tall for “${choice('frontButton', button).name}”.`,
      fix(`Make the lower border ${mm(need)}`, set('display', { bezelBottom: need })),
    );
  },
  (f) => {
    const least = borders(f);
    const { bezelSide, bezelTop, bezelBottom } = f.d.display;
    const next = {
      bezelSide: Math.max(bezelSide, least.bezelSide),
      bezelTop: Math.max(bezelTop, least.bezelTop),
      bezelBottom: Math.max(bezelBottom, least.bezelBottom),
    };
    if (
      next.bezelSide === bezelSide &&
      next.bezelTop === bezelTop &&
      next.bezelBottom === bezelBottom
    )
      return false;
    return problem(
      'stop',
      'display',
      'The borders are too thin',
      `In ${f.year} a factory needs ${mm(least.bezelSide)} at the sides, ${mm(least.bezelTop)} above and ${mm(least.bezelBottom)} below this screen.`,
      fix('Use the thinnest possible', set('display', next)),
    );
  },
  (f) =>
    !cameraFits(f) &&
    problem(
      'stop',
      'camera',
      'The camera is too large for the back',
      `Laid out like this, the lenses would have to shrink to ${percent(ringShare(f))} of their size.`,
      smallerCamera(f),
    ),
  (f) => {
    const [first] = crowdedOut(f.d);
    if (!first) return false;
    return problem(
      'stop',
      'details',
      'There is not enough room along the edge',
      `Round corners and other openings leave no space for the ${EDGE_PARTS[first]![0]}.`,
      clearEdge(f.d, first),
    );
  },
  (f) =>
    f.cooling.id === 'fan' &&
    ['ip67', 'ip68'].includes(f.d.inside.water) &&
    problem(
      'stop',
      'inside',
      'A fan lets water in',
      'The fan needs open vents, so the phone cannot be waterproof.',
      fix('Make it splashproof', set('inside', { water: 'splash' })),
    ),
  (f) =>
    f.d.details.openBack &&
    ['ip67', 'ip68'].includes(f.d.inside.water) &&
    problem(
      'stop',
      'details',
      'A back that comes off lets water in',
      'Clips are not a seal, so a waterproof phone has to be glued shut.',
      fix('Glue the back on', set('details', { openBack: false })),
    ),
  (f) =>
    f.d.details.openBack &&
    ['glass', 'ceramic'].includes(f.back.look) &&
    problem(
      'stop',
      'back',
      'This back cannot be clipped on',
      `${f.back.name} would snap before its clips do.`,
      fix('Glue the back on', set('details', { openBack: false })),
    ),
  (f) =>
    f.d.camera.housing === 'slider' &&
    f.lenses.length > 1 &&
    problem(
      'stop',
      'camera',
      'The sliding cover hides only one lens',
      `There are ${f.lenses.length} lenses, and it would have to slide off the phone to clear them.`,
      fix('Leave out the cover', set('camera', { housing: 'none' })),
    ),
  (f) =>
    f.year < 2018 &&
    !f.d.details.simTray &&
    problem(
      'stop',
      'details',
      'There is nowhere to put a SIM card',
      `No network can connect a phone without one in ${f.year}.`,
      fix('Add a SIM tray', set('details', { simTray: true })),
    ),
];
