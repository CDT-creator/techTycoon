import type { Bug } from '../bugs';
import type { HandTrial, RigTrial, TrialId } from './types';

export const HAND: readonly HandTrial[] = ['use', 'game', 'measure', 'day', 'camera', 'song'];
export const RIG: readonly RigTrial[] = ['drop', 'water', 'bend', 'climate', 'wear'];
export const TRIALS: readonly TrialId[] = [...HAND, ...RIG];
export const onRig = (id: TrialId): id is RigTrial => RIG.includes(id as RigTrial);

/**
 * Each trial looks at one side of a phone, so every bug belongs to exactly one of them: the one in
 * which its owner would have met it. A test compares this list with the bugs there are.
 */
// prettier-ignore
const SIDES: Record<TrialId, readonly string[]> = {
  // Opening it and walking about in it: the system and whatever unlocks it.
  use: [
    'firstLast', 'ribbonStuck', 'vegetables', 'noticeBack', 'homeWeather', 'blackOnBlack', 'typesAhead',
    'codeTwice', 'anyFinger', 'lyingFace', 'brotherFace', 'afterYou', 'cutoutClock', 'lastRow', 'paysTwice',
  ],
  // Warm hands, a busy chip and a finger that never rests.
  game: ['gameCloses', 'memoryEats', 'warmSlow', 'refreshDrop', 'pumpHum', 'filmDrift', 'lateTap', 'penAside', 'edgePalm', 'curveKeys'],
  // Everything that can be written down as a number.
  measure: ['storageLies', 'coreAwake', 'wifiSleeps', 'networkFlaps', 'hotDownload', 'headsetTwice', 'satelliteHunt', 'backupNever', 'ninetyNine', 'mailAgain'],
  // From seven in the morning to eleven at night.
  day: [
    'suddenOff', 'gaugeSticks', 'alarmSaved', 'alarmSunday', 'leapDay', 'lastZone', 'liftDrop', 'callEcho', 'proximity',
    'fanNight', 'padRestless', 'ringsTwice',
  ],
  camera: [
    'cameraFreeze', 'filmSound', 'pictureReturns', 'lateShutter', 'focusHunt', 'zoomJump', 'wideColour', 'closeWrong',
    'earsGone', 'greyMono', 'flashLate', 'xenonWhistle', 'slowSave', 'steadyTick', 'mirrorFace', 'hiddenSquare', 'shareAll',
  ],
  song: ['oneNote', 'fullBlast', 'sidesSwap', 'fourthSilent', 'socketGhost', 'walks', 'radioWanders', 'sandwich'],
  water: ['gurgle', 'dryAlarm', 'rainTaps'],
  // Whatever forgets something once it has been shaken.
  drop: ['restarts', 'finnish', 'cardForgot', 'cardEmpty', 'newYear', 'muteForgets'],
  // Hands, pockets and everything that presses where it should not.
  bend: ['rotate', 'handSignal', 'ghostClock', 'glowCorners', 'coverHangsUp', 'pocketTouch', 'pocketShots'],
  climate: ['coldFinger', 'filmCold', 'irisSticks', 'sunDim', 'autoBright', 'greenDark'],
  wear: [
    'twwice', 'nextLetter', 'ringRuns', 'ballRolls', 'homeWaits', 'alwaysTorch', 'neighbourTv', 'slowPlug', 'fastStops', 'plugGhost', 'contactsTwice',
  ],
};

const sideBy = new Map(TRIALS.flatMap((id) => SIDES[id].map((bug) => [bug, id] as const)));
/** The trial that would find a bug. */
export const trialFor = (bug: Bug['id']): TrialId => sideBy.get(bug) ?? 'use';
