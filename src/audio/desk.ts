/**
 * The mixing desk: rooms, echo, tape and the master channel. Works with a live
 * context and with an offline one, which is how the music is measured.
 */
import { edges, noise, type Samples, scale, seconds, soften, thin } from './dsp';
import type { Part, Track } from './score';
import { type Rng, rng } from './theory';

export const gainOf = (decibels: number) => 10 ** (decibels / 20);

const ROOMS = {
  room: { length: 1.3, decay: 0.24, bright: 5200, dark: 1500, gap: 0.009 },
  hall: { length: 2.1, decay: 0.43, bright: 5200, dark: 1300, gap: 0.022 },
};

export function toBuffer(ctx: BaseAudioContext, channels: Samples[], rate: number): AudioBuffer {
  const b = ctx.createBuffer(channels.length, channels[0]!.length, rate);
  channels.forEach((c, i) => b.copyToChannel(c, i));
  return b;
}

/** One side of a room: a few early echoes, then a tail that darkens as it fades. */
function reflections(rate: number, room: (typeof ROOMS)['room'], r: Rng): Samples {
  const out = noise(seconds(rate, room.length), r);
  const start = seconds(rate, room.gap);
  const block = 32;
  let y = 0;
  let sum = 0;
  let darken = 0;
  let level = 1;
  const fade = Math.exp(-1 / (rate * room.decay));
  for (let i = 0; i < out.length; i++) {
    if (i % block === 0) {
      const t = i / rate;
      const cut = room.dark + (room.bright - room.dark) * Math.exp(-t / (room.decay * 0.6));
      darken = 1 - Math.exp((-2 * Math.PI * cut) / rate);
    }
    y += (out[i]! - y) * darken;
    level *= fade;
    const build = Math.min(1, Math.max(0, (i - start) / (rate * 0.012)));
    out[i] = y * build * level;
  }
  for (let e = 0; e < 7; e++) {
    const at = start + Math.round(rate * (0.004 + 0.034 * r() * (room.decay + 0.6)));
    out[at]! += (r() < 0.5 ? -1 : 1) * 0.5 * (1 - e * 0.1);
  }
  thin(soften(out, rate, 6500), rate, 190);
  edges(out, rate, 0, 0.2);
  for (const v of out) sum += v * v;
  scale([out], 1 / Math.sqrt(sum));
  return out;
}

const TAPE_RATE = 24000;

/** One side of a few seconds of tape: soft hiss and the odd crackle. */
function tapeNoise(r: Rng): Samples {
  const length = seconds(TAPE_RATE, 5);
  const x = soften(thin(noise(length, r), TAPE_RATE, 400), TAPE_RATE, 5200);
  for (let i = 0; i < 18; i++) {
    const at = Math.floor(r() * (length - 60));
    const size = 0.8 + 3.2 * r() ** 4;
    for (let j = 0; j < 40; j++) x[at + j]! += size * Math.exp(-j / 6) * Math.sin(j * 0.9);
  }
  return x;
}

/**
 * Leaves quiet sound alone and rounds off peaks so they stay under -1.5 dBFS.
 * The curve covers twice full scale; the gain before it halves the signal.
 */
function ceiling(ctx: BaseAudioContext): { input: GainNode; output: WaveShaperNode } {
  const points = 4097;
  const curve = new Float32Array(points);
  const knee = 0.6;
  const top = 0.84;
  for (let i = 0; i < points; i++) {
    const x = ((i / (points - 1)) * 2 - 1) * 2;
    const size = Math.abs(x);
    const y = size <= knee ? size : knee + (top - knee) * Math.tanh((size - knee) / (top - knee));
    curve[i] = Math.sign(x) * y;
  }
  const input = new GainNode(ctx, { gain: 0.5 });
  const output = new WaveShaperNode(ctx, { curve });
  input.connect(output);
  return { input, output };
}

/** Shared by every track, so changing track never means a second room. */
export class Desk {
  /** Tracks play into this. */
  readonly music: GainNode;
  /** Interface sounds are not touched by the music volume. */
  readonly sounds: GainNode;
  readonly rooms = new Map<Track['space'], ConvolverNode>();
  /** Tape hiss, shared by the tracks that want it. */
  dust: AudioBuffer | null = null;
  private volume: GainNode;
  private top: AudioNode;

  constructor(
    readonly ctx: BaseAudioContext,
    out: AudioNode = ctx.destination,
  ) {
    this.music = new GainNode(ctx);
    this.sounds = new GainNode(ctx);
    this.volume = new GainNode(ctx);
    const rumble = new BiquadFilterNode(ctx, { type: 'highpass', frequency: 32, Q: 0.6 });
    // A little sparkle, so the tunes stay clear on a phone speaker.
    const clarity = new BiquadFilterNode(ctx, { type: 'highshelf', frequency: 1500, gain: 2.5 });
    const glue = new DynamicsCompressorNode(ctx, {
      threshold: -20,
      knee: 14,
      ratio: 2.2,
      attack: 0.025,
      release: 0.28,
    });
    const top = ceiling(ctx);
    this.music.connect(rumble).connect(clarity).connect(glue).connect(this.volume);
    this.volume.connect(top.input);
    this.top = top.input;
    this.sounds.connect(top.input);
    top.output.connect(out);
  }

  setVolume(level: number, over = 0.08) {
    this.volume.gain.setTargetAtTime(level, this.ctx.currentTime, over);
  }

  /** Sends the music through something on its way out, such as the speaker of a phone. Returns the way back. */
  through(input: AudioNode, output: AudioNode): () => void {
    this.volume.disconnect();
    this.volume.connect(input);
    output.connect(this.top);
    return () => {
      output.disconnect();
      this.volume.disconnect();
      this.volume.connect(this.top);
    };
  }

  /** Makes the room and tape noise a track needs, one side at a time so nothing stalls. */
  async prepare(track: Track, pause: () => Promise<void>) {
    const { ctx } = this;
    const { space } = track;
    if (!this.rooms.has(space)) {
      const r = rng(space.length * 977);
      const left = reflections(ctx.sampleRate, ROOMS[space], r);
      await pause();
      const sides = [left, reflections(ctx.sampleRate, ROOMS[space], r)];
      await pause();
      // Another track may have made the same room in the meantime.
      if (!this.rooms.has(space)) this.rooms.set(space, this.room(sides));
    }
    if (track.hiss && !this.dust) {
      const r = rng(41);
      const left = tapeNoise(r);
      await pause();
      this.dust = toBuffer(ctx, [left, tapeNoise(r)], TAPE_RATE);
    }
  }

  private room(sides: Samples[]): ConvolverNode {
    const node = new ConvolverNode(this.ctx, {
      buffer: toBuffer(this.ctx, sides, this.ctx.sampleRate),
      disableNormalization: true,
    });
    node.connect(this.music);
    return node;
  }
}

/** One part's channel on the desk. */
interface Strip {
  input: GainNode;
  /** Used to silence the part at once when the mood changes. */
  mute: GainNode;
  duck: GainNode | null;
}

/** Everything one track is plugged into. */
export class Channel {
  readonly strips = new Map<string, Strip>();
  /** Fades the whole track. */
  readonly out: GainNode;
  /** Closes when the mood is quiet, opens for a lift. */
  readonly tone: BiquadFilterNode;
  /** A small lift or drop in level with the mood. */
  readonly level: GainNode;
  private moving: AudioScheduledSourceNode[] = [];
  private bus: GainNode;
  private roomSend: GainNode;
  private roomOut: GainNode;
  private echoSend: GainNode | null = null;

  constructor(
    private desk: Desk,
    track: Track,
  ) {
    const { ctx } = desk;
    this.bus = new GainNode(ctx, { gain: gainOf(track.trim) });
    this.tone = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 16000, Q: 0.5 });
    this.level = new GainNode(ctx);
    this.out = new GainNode(ctx, { gain: 0 });
    this.roomSend = new GainNode(ctx, { gain: gainOf(track.trim) });
    this.bus.connect(this.tone);
    const taped = track.wobble ? this.tape(track.wobble) : this.tone;
    taped.connect(this.level).connect(this.out).connect(desk.music);
    // The room hears the fades too, so nothing is left ringing.
    this.roomOut = new GainNode(ctx, { gain: 0 });
    this.roomSend.connect(this.roomOut).connect(desk.rooms.get(track.space)!);
    if (track.echo) this.echoSend = this.echo((track.echo * 60) / track.bpm);
    if (track.hiss) this.hiss(track.hiss);
    for (const [name, part] of Object.entries(track.parts)) this.strips.set(name, this.strip(part));
  }

  fade(level: number, at: number, over: number) {
    for (const g of [this.out.gain, this.roomOut.gain]) {
      g.cancelScheduledValues(at);
      g.setTargetAtTime(level, at, over / 3);
    }
  }

  dispose() {
    for (const n of this.moving) n.stop();
    this.out.disconnect();
    this.roomOut.disconnect();
  }

  private wave(rate: number, depth: number, target: AudioParam) {
    const osc = new OscillatorNode(this.desk.ctx, { frequency: rate });
    osc.connect(new GainNode(this.desk.ctx, { gain: depth })).connect(target);
    osc.start();
    this.moving.push(osc);
  }

  /** A tape machine that does not quite run at one speed. */
  private tape(depth: number): AudioNode {
    const delay = new DelayNode(this.desk.ctx, { delayTime: 0.012, maxDelayTime: 0.05 });
    this.wave(0.43, depth / 1000, delay.delayTime);
    this.wave(5.3, depth / 26000, delay.delayTime);
    return this.tone.connect(delay);
  }

  /** Each repeat is softer and darker than the last. */
  private echo(time: number): GainNode {
    const { ctx } = this.desk;
    const send = new GainNode(ctx);
    const delay = new DelayNode(ctx, { delayTime: time, maxDelayTime: 3 });
    const dark = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 2300, Q: 0.4 });
    const thinner = new BiquadFilterNode(ctx, { type: 'highpass', frequency: 260, Q: 0.4 });
    const again = new GainNode(ctx, { gain: 0.42 });
    send.connect(delay).connect(dark).connect(thinner);
    thinner.connect(again).connect(delay);
    thinner.connect(new StereoPannerNode(ctx, { pan: 0.3 })).connect(this.bus);
    return send;
  }

  private hiss(level: number) {
    const { ctx, dust } = this.desk;
    const source = new AudioBufferSourceNode(ctx, { buffer: dust, loop: true });
    source.connect(new GainNode(ctx, { gain: gainOf(level) })).connect(this.bus);
    source.start();
    this.moving.push(source);
  }

  private strip(part: Part): Strip {
    const { ctx } = this.desk;
    const input = new GainNode(ctx, { gain: gainOf(part.level) });
    const mute = new GainNode(ctx);
    let last: AudioNode = input.connect(mute);
    const then = <T extends AudioNode>(next: T): T => {
      last = last.connect(next);
      return next;
    };
    if (part.tone)
      then(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: part.tone, Q: 0.4 }));
    const duck = part.duck ? then(new GainNode(ctx)) : null;
    if (part.tremolo && !part.tremolo.wide) {
      const { rate, depth } = part.tremolo;
      this.wave(rate, depth / 2, then(new GainNode(ctx, { gain: 1 - depth / 2 })).gain);
    }
    if (part.chorus) last = this.chorus(last);
    if (part.pan || part.tremolo?.wide) {
      const pan = then(new StereoPannerNode(ctx, { pan: part.pan ?? 0 }));
      if (part.tremolo?.wide) this.wave(part.tremolo.rate, part.tremolo.depth, pan.pan);
    }
    last.connect(this.bus);
    if (part.room !== undefined)
      last.connect(new GainNode(ctx, { gain: gainOf(part.room) })).connect(this.roomSend);
    if (part.echo !== undefined && this.echoSend)
      last.connect(new GainNode(ctx, { gain: gainOf(part.echo) })).connect(this.echoSend);
    return { input, mute, duck };
  }

  /** Two slightly late, slightly out of tune copies, one on each side. */
  private chorus(from: AudioNode): AudioNode {
    const { ctx } = this.desk;
    const sum = new GainNode(ctx, { gain: 0.55 });
    from.connect(sum);
    [-1, 1].forEach((side, i) => {
      const delay = new DelayNode(ctx, { delayTime: 0.014 + i * 0.006, maxDelayTime: 0.05 });
      this.wave(0.55 + i * 0.17, 0.0021, delay.delayTime);
      from
        .connect(delay)
        .connect(new StereoPannerNode(ctx, { pan: side * 0.85 }))
        .connect(new GainNode(ctx, { gain: 0.55 }))
        .connect(sum);
    });
    return sum;
  }
}
