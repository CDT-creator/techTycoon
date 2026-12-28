import { type Facts, gigabytes } from '../../design/engineering';
import { satellite } from '../../design/engineering/network';
import type { BugRow } from './bug';

const metal = (f: Facts) => Math.min(f.frame.radio, f.back.radio) < 0.5;

/** Bugs of the chip, the memory, the radio and the battery. */
// prettier-ignore
export const inside: BugRow[] = [
  // Chip, memory and heat
  ['restarts', 'core/chip', 3, 'Restarts by itself', 'It restarts by itself about once a week, usually in the middle of something.'],
  ['gameCloses', 'core/chip', 2, 'Games close', 'Three popular games close by themselves on the second level.'],
  ['memoryEats', 'core/memory', 2, 'Eats its memory', (f) => `One app that is left open slowly eats all ${gigabytes(f.d.inside.ram)} of memory.`],
  ['storageLies', 'core/memory', 1, 'Says it is full', (f) => `It says that its storage is full while half of the ${gigabytes(f.d.inside.storage)} is empty.`],
  ['cardEmpty', 'core/memory', 2, 'Empty card', 'Now and then the memory card is empty until the phone has been switched off and on.', (f) => f.d.details.cardSlot],
  ['warmSlow', 'core/cooling', 2, 'Stays slow', (f) => `Once it has been warm, the ${f.chip.name} stays slow until the next morning.`, (f) => f.heat.skin > 41 || f.heat.held < 0.97],
  ['coreAwake', 'core/chip', 2, 'A core stays awake', (f) => `One core of the ${f.chip.name} never goes to sleep, and the battery pays for it.`, (f) => f.chip.cores > 1],
  ['fanNight', 'core/cooling', 2, 'Fan at night', 'The fan starts at three in the morning, for no reason that anybody can find.', (f) => f.cooling.id === 'fan'],
  ['pumpHum', 'core/cooling', 1, 'Humming loop', 'The liquid loop hums, a little flat, whenever the screen is off.', (f) => f.cooling.id === 'pump'],
  // Radio
  ['liftDrop', 'core/radio', 3, 'Lost after a lift', (f) => `It lets go of the ${f.modem.name} network in a lift, and does not take it up again outside.`],
  ['wifiSleeps', 'core/radio', 2, 'Wi-Fi oversleeps', 'Wi-Fi goes to sleep with the screen, and then sleeps in.'],
  ['callEcho', 'core/radio', 2, 'Echo on calls', 'People on the other end of a call hear themselves.'],
  ['headsetTwice', 'core/radio', 1, 'Shy with headsets', 'A wireless headset connects at the second try, never at the first.'],
  ['networkFlaps', 'core/radio', 2, 'Cannot decide', (f) => `At the edge of ${f.modem.name} it changes network so often that nothing loads.`, (f) => f.modem.generation >= 3],
  ['hotDownload', 'core/radio', 1, 'Warm downloads', 'A long download over 5G warms it so much that it goes back to 4G to calm down.', (f) => f.modem.generation >= 5],
  ['satelliteHunt', 'core/radio', 2, 'Stargazing', 'It looks for a satellite all night, indoors, in a cellar.', (f) => satellite(f.modem)],
  ['handSignal', 'core/radio', 2, 'Hand on the signal', 'The signal is excellent until somebody holds the phone.', metal],
  // Battery and charging
  ['suddenOff', 'power/battery', 3, 'Off at 20%', 'The battery shows 20%, and then the phone is off.'],
  ['gaugeSticks', 'power/battery', 1, 'Proud of 100%', 'The battery stays at 100% for two hours, and then remembers the rest at once.'],
  ['slowPlug', 'power/charging', 1, 'Charges like a snail', 'It takes its own charger for a computer, and fills at the slow rate.', (f) => f.d.details.port !== 'none' && f.d.inside.charge > 0],
  ['newYear', 'power/battery', 1, 'Always New Year', 'Whenever the battery has been out, it wakes up on 1 January and wishes everybody well.', (f) => f.d.details.openBack],
  ['alarmSaved', 'power/battery', 3, 'Saves the alarm', 'When the battery is low, it saves power by not ringing the alarm.'],
  ['fastStops', 'power/charging', 2, 'Stops at 80%', (f) => `Charging at ${f.d.inside.charge}\u00a0W stops at 80% and waits to be asked again.`, (f) => f.d.inside.charge >= 15],
  ['padRestless', 'power/charging', 2, 'Restless on the pad', 'On a charging pad it starts and stops until the morning.', (f) => f.d.inside.wireless > 0],
  ['plugGhost', 'power/charging', 1, 'Ghost of a plug', 'It says that it is charging for an hour after the plug has gone.', (f) => f.d.details.port !== 'none'],
];
