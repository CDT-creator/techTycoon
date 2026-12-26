import { parseSave } from '../../state/save';
import { defaultSettings, type SaveData, type Settings } from '../../state/store';

/** Marks our codes, and says how the rest is packed. */
const PACKED = 'TECH1-';
const PLAIN = 'TECH0-';

const toText = (bytes: Uint8Array) =>
  btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
const toBytes = (text: string) =>
  Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));

async function through(bytes: Uint8Array<ArrayBuffer>, stream: GenericTransformStream) {
  const out = new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

/** The whole game as one word that can be sent in a message. */
export async function saveCode(save: SaveData): Promise<string> {
  const { version, company, designs, diary, settings, lastSeen } = save;
  const json = JSON.stringify({ version, company, designs, diary, settings, lastSeen });
  const bytes = new TextEncoder().encode(json);
  if (typeof CompressionStream === 'undefined') return PLAIN + toText(bytes);
  return PACKED + toText(await through(bytes, new CompressionStream('deflate-raw')));
}

/** Reads a code back. Null when it is not one, or is incomplete. */
export async function readCode(text: string): Promise<SaveData | null> {
  const code = text.replace(/\s+/g, '');
  try {
    let save: SaveData | null = null;
    if (code.startsWith(PACKED)) {
      const packed = toBytes(code.slice(PACKED.length));
      const bytes = await through(packed, new DecompressionStream('deflate-raw'));
      save = parseSave(new TextDecoder().decode(bytes));
    } else if (code.startsWith(PLAIN)) {
      save = parseSave(new TextDecoder().decode(toBytes(code.slice(PLAIN.length))));
    }
    return save?.company ? { ...save, settings: cleanSettings(save.settings) } : null;
  } catch {
    return null;
  }
}

const CHOICES: Partial<Record<keyof Settings, string[]>> = {
  quality: ['auto', 'low', 'medium', 'high'],
  theme: ['auto', 'light', 'dark'],
  units: ['metric', 'imperial'],
};

/** Keeps settings that make sense and fills in the rest. */
export function cleanSettings(raw: Partial<Settings> | undefined): Settings {
  const kept = Object.entries(raw ?? {}).filter(([key, value]) => {
    if (!(key in defaultSettings)) return false;
    const usual = defaultSettings[key as keyof Settings];
    const allowed = CHOICES[key as keyof Settings];
    return typeof value === typeof usual && (!allowed || allowed.includes(value as string));
  });
  return { ...defaultSettings, ...Object.fromEntries(kept) };
}
