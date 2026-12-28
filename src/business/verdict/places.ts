import type { ScoreId } from '../../design/engineering';
import type { Place } from '../types';

/** The page of the lab where each of the seven scores is mostly decided. */
export const PLACE_OF: Record<ScoreId, Place> = {
  speed: { at: 'lab', bench: 'core', page: 'chip' },
  screen: { at: 'lab', bench: 'display', page: 'panel' },
  camera: { at: 'lab', bench: 'optics', page: 'lenses' },
  battery: { at: 'lab', bench: 'power', page: 'battery' },
  build: { at: 'lab', bench: 'materials', page: 'back' },
  comfort: { at: 'lab', bench: 'drawing', page: 'size' },
  extras: { at: 'lab', bench: 'features' },
};
/** The scores as they stand in a sentence. */
export const SCORE_WORD: Record<ScoreId, string> = {
  speed: 'speed',
  screen: 'the screen',
  camera: 'the camera',
  battery: 'the battery',
  build: 'how it is made',
  comfort: 'how it sits in the hand',
  extras: 'the extras',
};
