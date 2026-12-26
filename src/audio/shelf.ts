/**
 * Recorded notes, made when they are first needed and shared by everything that
 * plays. Making them is spread over many small steps so the 3D view stays smooth.
 */
import { toBuffer } from './desk';
import { instruments, record } from './instruments';
import { type Arranger, DRUM, type Feel, type InstrumentId, type Track } from './score';

interface Take {
  buffer: AudioBuffer;
  /** The pitch it was recorded at. */
  pitch: number;
}

/** The nearest pitch that gets recorded. Drums are always recorded as they are. */
const recordedPitch = (id: InstrumentId, pitch: number) => {
  const { step } = instruments[id];
  return step ? Math.round(pitch / step) * step : pitch;
};
const layerFor = (id: InstrumentId, velocity: number) =>
  instruments[id].layers.length > 1 && velocity > 0.62 ? 1 : 0;
/** Big drums sound best when they never change. */
const takesOf = (id: InstrumentId, pitch: number) =>
  pitch === DRUM.kick || pitch === DRUM.swell ? 1 : (instruments[id].takes ?? 1);

/** Lets the page draw a frame. */
export const breathe = (ms = 0) => new Promise<void>((done) => setTimeout(done, ms));
/** Milliseconds of work between pauses. A single long note can take more. */
const BUSY = 5;

type BarToLoad = readonly [index: number, feel: Feel];

/** The bars needed before a track can begin. */
export const opening = (): BarToLoad[] =>
  Array.from({ length: 6 }, (_, i) => [i, 'design'] as const);

/** Once through the whole form, in every mood. */
export function everything(a: Arranger): BarToLoad[] {
  const feels: Feel[] = ['design', 'hush', 'lift', 'calm'];
  return feels.flatMap((f) => Array.from({ length: a.formLength }, (_, i) => [i, f] as const));
}

export class Shelf {
  private takes = new Map<string, Take>();
  private turn = 0;

  constructor(private ctx: BaseAudioContext) {}

  /**
   * Makes every recording some bars need. `pause` is how long to rest between
   * steps, in milliseconds. Stops early once nobody wants them.
   */
  async load(
    a: Arranger,
    bars: readonly BarToLoad[],
    wanted: () => boolean = () => true,
    pause = 0,
  ) {
    let since = performance.now();
    const rest = async () => {
      if (performance.now() - since < BUSY) return;
      await breathe(pause);
      since = performance.now();
    };
    for (const [index, feel] of bars) {
      for (const n of a.bar(index, feel, feel === 'hush')) {
        const id = a.track.parts[n.part]!.instrument;
        const pitch = recordedPitch(id, n.pitch);
        const layer = layerFor(id, n.velocity);
        for (let take = 0; take < takesOf(id, pitch); take++) {
          const key = `${id} ${pitch} ${layer} ${take}`;
          if (this.takes.has(key)) continue;
          const buffer = toBuffer(this.ctx, record(id, pitch, layer, take), instruments[id].rate);
          this.takes.set(key, { buffer, pitch });
          await rest();
          if (!wanted()) return;
        }
      }
      await rest();
      if (!wanted()) return;
    }
  }

  /** A recording for a note and the speed that brings it to pitch. */
  find(
    id: InstrumentId,
    pitch: number,
    velocity: number,
  ): { buffer: AudioBuffer; speed: number } | null {
    const near = recordedPitch(id, pitch);
    const take = this.turn++ % takesOf(id, near);
    const found =
      this.takes.get(`${id} ${near} ${layerFor(id, velocity)} ${take}`) ?? this.closest(id, pitch);
    return found && { buffer: found.buffer, speed: 2 ** ((pitch - found.pitch) / 12) };
  }

  /** While notes are still being made, borrow a neighbour. Drums have none. */
  private closest(id: InstrumentId, pitch: number): Take | null {
    if (!instruments[id].step) return null;
    let best: Take | null = null;
    for (const [key, take] of this.takes)
      if (
        key.startsWith(`${id} `) &&
        Math.abs(take.pitch - pitch) < Math.abs((best?.pitch ?? 999) - pitch)
      )
        best = take;
    return best;
  }

  /** Frees recordings that none of these tracks use. */
  keepOnly(tracks: readonly Track[]) {
    const used = new Set(tracks.flatMap((t) => Object.values(t.parts).map((p) => p.instrument)));
    for (const key of this.takes.keys())
      if (!used.has(key.split(' ')[0] as InstrumentId)) this.takes.delete(key);
  }
}
