/** Squeezes text into letters that survive any store, message or address bar. */

const PACKED = '1-';
const PLAIN = '0-';

/** Starts with "1-" when it is squeezed, or "0-" where the browser cannot do that. */
export async function pack(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  if (typeof CompressionStream === 'undefined') return PLAIN + toLetters(bytes);
  return PACKED + toLetters(await through(bytes, new CompressionStream('deflate-raw')));
}

/** Rejects or returns nonsense when the text is not whole, so check what comes out. */
export async function unpack(packed: string): Promise<string> {
  const bytes = toBytes(packed.slice(2));
  if (packed.startsWith(PLAIN)) return new TextDecoder().decode(bytes);
  if (!packed.startsWith(PACKED)) throw new Error('Not packed text');
  return new TextDecoder().decode(await through(bytes, new DecompressionStream('deflate-raw')));
}

async function through(bytes: Uint8Array<ArrayBuffer>, stream: GenericTransformStream) {
  const out = new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

const toLetters = (bytes: Uint8Array) =>
  btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
const toBytes = (text: string) =>
  Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
