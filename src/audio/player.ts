/**
 * Plays a track into any audio context. `schedule` hands notes to the context a
 * little ahead of time; it is called from a timer in the game and in one go when
 * the music is rendered for measuring.
 */
import { Channel, type Desk, gainOf } from './desk';
import { instruments } from './instruments';
import { type Arranger, DRUM, type Feel, type Mood, type Note, type Track } from './score';
import type { Shelf } from './shelf';

/** Most notes a track may have sounding, to protect slow phones. */
const VOICES = 34;
/** The lift comes exactly this long after a reveal is asked for: as the lid comes off. */
const HUSH_SECONDS = 5;

const LEVELS: Record<Feel, { gain: number; tone: number }> = {
  design: { gain: 0, tone: 15000 },
  calm: { gain: -2, tone: 3800 },
  hush: { gain: -2.5, tone: 2400 },
  lift: { gain: 0.6, tone: 17000 },
};

interface Voice {
  part: string;
  from: number;
  /** When it has finished swelling in. */
  steady: number;
  /** When the note is let go, and when it has died away. */
  end: number;
  until: number;
  level: AudioParam;
  source: AudioBufferSourceNode;
}

interface Queued extends Note {
  time: number;
  seconds: number;
}

export class Player {
  readonly track: Track;
  readonly channel: Channel;
  /** When the next unwritten bar begins. */
  nextBar: number;
  private index = 0;
  private queue: Queued[] = [];
  private voices: Voice[] = [];
  private mood: Mood = 'design';
  private hushLeft = 0;
  /** Bars of a hush are played a little slower or faster, so that it ends on time. */
  private stretch = 1;
  private landed = false;
  private muted = false;
  private finished = false;

  constructor(
    private ctx: BaseAudioContext,
    desk: Desk,
    private shelf: Shelf,
    readonly arranger: Arranger,
    start: number,
  ) {
    this.track = arranger.track;
    this.channel = new Channel(desk, this.track);
    this.nextBar = start;
  }

  /** True when the next bar starts a new section, a good place to change track. */
  get atSeam(): boolean {
    return this.arranger.place(this.index).step === 0;
  }

  /** How long the next few bars last, in seconds. */
  private lengthOf(bars: number): number {
    let beats = 0;
    for (let i = 0; i < bars; i++) beats += this.arranger.beatLength(this.index + i);
    return beats * this.track.beats;
  }

  setMood(mood: Mood, at: number, instant = false) {
    if (mood === this.mood) return;
    this.mood = mood;
    this.landed = false;
    this.hushLeft = 0;
    if (mood === 'reveal') this.beginHush(at);
    const feel: Feel = mood === 'reveal' ? 'hush' : mood;
    this.settle(feel, at, instant ? 0.01 : 0.5);
    if (mood !== 'design') this.mute(true, at);
  }

  /** Stops the band where it is and starts a new bar at once. */
  private beginHush(at: number) {
    this.queue = [];
    for (const v of this.voices) this.letGo(v, at, 0.2);
    this.nextBar = at + 0.05;
    this.hushLeft = Math.max(2, Math.round(HUSH_SECONDS / this.lengthOf(1)));
    this.stretch = (HUSH_SECONDS - 0.05) / this.lengthOf(this.hushLeft);
  }

  /** Writes and plays everything that starts before `until`. */
  schedule(until: number) {
    while (!this.finished && this.nextBar < until) this.write();
    while (this.queue[0] && this.queue[0].time < until) this.play(this.queue.shift()!);
  }

  /** Writes no more bars. The current one is played to its end. */
  finish() {
    this.finished = true;
  }

  private feel(): Feel {
    if (this.mood !== 'reveal') return this.mood;
    return this.hushLeft > 0 ? 'hush' : 'lift';
  }

  private write() {
    const feel = this.feel();
    const rising = feel === 'hush' && this.hushLeft === 1;
    if (feel === 'hush') this.hushLeft--;
    if (feel === 'lift' && !this.landed) {
      this.landed = true;
      this.settle('lift', this.nextBar, 0.04);
    }
    // Open a touch early, so the first drum keeps its edge.
    if (feel !== 'hush' && this.muted) this.mute(false, this.nextBar - 0.03);
    const stretch = feel === 'hush' ? this.stretch : 1;
    const beat = this.arranger.beatLength(this.index) * stretch;
    for (const n of this.arranger.bar(this.index, feel, rising)) {
      const time = this.nextBar + n.at * beat + n.late;
      this.queue.push({ ...n, time, seconds: n.length * beat });
    }
    this.queue.sort((a, b) => a.time - b.time);
    this.nextBar += beat * this.track.beats;
    this.index++;
  }

  private settle(feel: Feel, at: number, over: number) {
    const { gain, tone } = LEVELS[feel];
    const { frequency } = this.channel.tone;
    const level = this.channel.level.gain;
    for (const p of [frequency, level]) p.cancelScheduledValues(at);
    frequency.setTargetAtTime(tone, at, over);
    level.setTargetAtTime(gainOf(gain), at, over);
  }

  private mute(on: boolean, at: number) {
    this.muted = on;
    for (const [name, { mute }] of this.channel.strips) {
      if (!this.track.parts[name]!.hushed) continue;
      mute.gain.cancelScheduledValues(at);
      mute.gain.setTargetAtTime(on ? 0 : 1, at, on ? 0.09 : 0.003);
    }
  }

  private play(n: Queued) {
    const now = this.ctx.currentTime;
    // After a long stall, skip what was missed instead of playing it all at once.
    if (n.time < now - 0.08) return;
    const strip = this.channel.strips.get(n.part);
    const part = this.track.parts[n.part]!;
    const found = this.shelf.find(part.instrument, n.pitch, n.velocity);
    if (!found || !strip) return;
    const time = Math.max(n.time, now);
    const { release, swell, step } = instruments[part.instrument];
    const loud = (n.velocity / 0.64) ** 1.35;
    const source = new AudioBufferSourceNode(this.ctx, {
      buffer: found.buffer,
      playbackRate: found.speed,
      loop: !!swell,
    });
    const level = new GainNode(this.ctx, { gain: swell ? 0 : loud });
    source.connect(level).connect(strip.input);
    const end = time + n.seconds;
    let until = time + found.buffer.duration / found.speed;
    const steady = swell ? time + Math.min(swell, n.seconds * 0.6) : time;
    if (swell) {
      level.gain.setValueAtTime(0, time);
      level.gain.linearRampToValueAtTime(loud, steady);
      source.start(time, (n.pitch * 0.37) % found.buffer.duration);
    } else source.start(time);
    if (step && (swell || end < until)) {
      level.gain.setTargetAtTime(0, end, release);
      until = swell ? end + release * 6 : Math.min(until, end + release * 6);
      source.stop(until);
    }
    if (n.pitch === DRUM.kick && !step) this.duck(time, loud);
    this.makeRoom(n.part, time, part.voices);
    this.voices.push({ part: n.part, from: time, steady, end, until, level: level.gain, source });
  }

  private duck(time: number, loud: number) {
    for (const [name, strip] of this.channel.strips) {
      const depth = this.track.parts[name]!.duck;
      if (!depth || !strip.duck) continue;
      strip.duck.gain.setTargetAtTime(1 - depth * Math.min(1, loud), time, 0.012);
      strip.duck.gain.setTargetAtTime(1, time + 0.06, 0.11);
    }
  }

  /** Drops the notes that were let go first when there are too many. */
  private makeRoom(part: string, time: number, most = VOICES) {
    this.voices = this.voices.filter((v) => v.until > time).sort((a, b) => a.end - b.end);
    const same = this.voices.filter((v) => v.part === part);
    const extra = new Set([
      ...same.slice(0, Math.max(0, same.length - most + 1)),
      ...this.voices.slice(0, Math.max(0, this.voices.length - VOICES + 1)),
    ]);
    for (const v of extra) this.letGo(v, time, 0.03);
    this.voices = this.voices.filter((v) => !extra.has(v));
  }

  /** Fades a note early. One that has not started yet is never heard. */
  private letGo(v: Voice, at: number, over: number) {
    const from = Math.max(at, v.steady);
    v.level.cancelScheduledValues(from + 0.001);
    v.level.setTargetAtTime(0, from, over);
    v.source.stop(v.from >= at ? at : from + over * 6);
    v.until = Math.min(v.until, from + over * 6);
  }
}
