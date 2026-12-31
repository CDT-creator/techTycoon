import { pack, unpack } from '../../state/pack';
import { gameOf, parseSave, written } from '../../state/save';
import type { SaveData } from '../../state/store';

/** Marks our codes. What follows says how the rest is packed. */
const MARK = 'TECH';

/** A company, its phones and the settings as one word that can be sent in a message. */
export async function saveCode(save: SaveData): Promise<string> {
  const { version, settings } = save;
  // The game is written as the slots write it, so nothing they keep can be missing here.
  return MARK + (await pack(JSON.stringify({ version, ...written(gameOf(save)), settings })));
}

/** Reads a code back. Null when it is not one, or is incomplete. */
export async function readCode(text: string): Promise<SaveData | null> {
  const code = text.replace(/\s+/g, '');
  if (!code.startsWith(MARK)) return null;
  try {
    const save = parseSave(await unpack(code.slice(MARK.length)));
    return save?.company ? save : null;
  } catch {
    return null;
  }
}
