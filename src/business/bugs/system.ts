import type { Facts } from '../../design/engineering';
import type { BugRow } from './bug';

const from = (year: number) => (f: Facts) => f.year >= year;

/** Bugs of the system, which every phone has some of. */
// prettier-ignore
export const system: BugRow[] = [
  ['alarmSunday', 'software/system', 2, 'Sunday alarm', 'The alarm rings on Sundays, although it was told not to.'],
  ['leapDay', 'software/system', 1, 'Leap day', 'Anybody born on 29 February closes the calendar.'],
  ['firstLast', 'software/system', 2, 'First comes last', 'Messages arrive in the right order, except the first one.'],
  ['contactsTwice', 'software/system', 1, 'Two of everybody', 'Every visit to a computer makes a second copy of every contact.'],
  ['ribbonStuck', 'software/system', 1, 'Stiff ribbon', 'The ribbon on the lock screen has to be pulled twice.'],
  ['finnish', 'software/system', 1, 'Speaks Finnish', 'After some restarts it speaks Finnish, though quite good Finnish.'],
  ['lastZone', 'software/system', 1, 'Yesterday’s zone', 'After a flight the clock shows the time of the town it left.'],
  ['vegetables', 'software/system', 1, 'Vegetable names', 'The spelling help turns surnames into vegetables.'],
  ['mailAgain', 'software/system', 1, 'Old mail, new mail', 'Mail that was read on a computer is new again on the phone.'],
  ['ninetyNine', 'software/system', 2, 'Stuck at 99%', 'An update of the system gets to 99% and starts again.'],
  ['ringsTwice', 'software/system', 2, 'Late to ring', 'It lets the first two rings of a call go by in silence.'],
  ['noticeBack', 'software/system', 1, 'Comes back', 'A notice that has been read comes back an hour later.', from(2010)],
  ['homeWeather', 'software/system', 1, 'Weather from elsewhere', 'The weather is always that of the town where the phone was made.', from(2010)],
  ['backupNever', 'software/system', 3, 'Backup that was not', 'It says that everything is backed up. It is not.', from(2012)],
  ['sandwich', 'software/system', 1, 'Listens for lunch', 'The voice helper wakes up whenever somebody says “sandwich”.', from(2012)],
  ['shareAll', 'software/system', 2, 'Shares too much', 'One picture is shared, and the forty before it come along.', from(2013)],
  ['blackOnBlack', 'software/system', 1, 'Black on black', 'At night some apps write in black on black.', from(2019)],
  ['typesAhead', 'software/system', 1, 'Finishes sentences', 'The writing help finishes sentences, mostly with an apology nobody meant.', from(2023)],
];
