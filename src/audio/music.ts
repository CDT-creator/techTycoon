/** Chooses what plays, and when to move on. */
import { Player } from './player';
import { hold, type Rig, wake } from './rig';
import { Arranger, type Mood, type Track } from './score';
import { breathe, everything, opening, Shelf } from './shelf';
import { tracks } from './tracks';

export interface TrackInfo {
  id: string;
  name: string;
  /** One plain line for the music menu. */
  blurb: string;
}

/** Notes are handed over this far ahead, so a slow frame is never heard. */
const AHEAD = 0.5;
const TICK = 100;
/** On `auto`, a track plays about this long and then makes way at the next seam. */
const TURN_SECONDS = 210;
/** Milliseconds between steps when making recordings nobody is waiting for. */
const REST = 40;

interface Leaving {
  player: Player;
  until: number;
}

const infos: readonly TrackInfo[] = tracks.map(({ id, name, blurb }) => ({ id, name, blurb }));

/** Ears hear loudness in steps, so the slider is bent to feel even. */
const loudness = (volume: number) => volume ** 1.5;

const freshSeed = () => Math.floor(Math.random() * 2 ** 31);

class Music {
  readonly tracks = infos;
  private on = false;
  private choice = 'auto';
  private volume = 0.6;
  private feeling: Mood = 'design';
  private rig: Rig | null = null;
  private shelf: Shelf | null = null;
  private player: Player | null = null;
  private last: Track = tracks[freshSeed() % tracks.length]!;
  private began = 0;
  private next: { arranger: Arranger; ready: boolean } | null = null;
  /** The track being made ready because it was asked for. */
  private coming: Track | null = null;
  private leaving: Leaving[] = [];
  private timer: ReturnType<typeof setInterval> | undefined;
  private listeners = new Set<() => void>();
  /** Goes up with every change of plan, so late loading knows it is not wanted. */
  private plan = 0;

  /** Safe to call at any time; it is heard once the player has touched the screen. */
  start() {
    if (this.on) return;
    this.rig = wake();
    if (!this.rig) return;
    this.on = true;
    hold(true);
    this.shelf ??= new Shelf(this.rig.ctx);
    this.rig.desk.setVolume(loudness(this.volume), 0.01);
    this.timer = setInterval(() => this.tick(), TICK);
    void this.change(this.chosen());
  }

  stop() {
    if (!this.on) return;
    this.on = false;
    this.plan++;
    this.next = null;
    this.coming = null;
    clearInterval(this.timer);
    const old = this.player;
    this.player = null;
    if (old && this.rig) {
      old.channel.fade(0, this.rig.ctx.currentTime, 0.9);
      this.leaving.push({ player: old, until: 0 });
    }
    setTimeout(() => this.clearAway(), 1300);
    hold(false);
    this.tell();
  }

  /** 0 to 1. */
  setVolume(volume: number) {
    this.volume = Math.min(1, Math.max(0, volume));
    this.rig?.desk.setVolume(loudness(this.volume));
  }

  /** A track id, or 'auto' to go through all of them. */
  play(id: string) {
    this.choice = tracks.some((t) => t.id === id) ? id : 'auto';
    if (this.on && this.choice !== 'auto' && this.player?.track.id !== this.choice)
      void this.change(this.chosen());
  }

  /**
   * 'design' is the whole band and 'calm' puts the drums away. 'reveal' goes quiet
   * at once and lifts exactly five seconds later, as the lid of the box comes off,
   * so set it together with the start of an unboxing and go back to 'design' after.
   */
  mood(mood: Mood) {
    this.feeling = mood;
    if (this.player && this.rig) this.player.setMood(mood, this.rig.ctx.currentTime);
  }

  /** The choice, the volume and whether it plays, for whoever borrows the band and gives it back. */
  get chosenTrack() {
    return this.choice;
  }
  get level() {
    return this.volume;
  }
  get playing() {
    return this.on;
  }

  /** What is playing, or null. The same object every time, so it can be compared. */
  now(): TrackInfo | null {
    return infos.find((t) => t.id === this.player?.track.id) ?? null;
  }

  /** Pitch class of the key that is playing, for sounds that have a pitch. */
  get tonic(): number {
    return this.player?.track.key[0] ?? 0;
  }

  /** Calls back whenever `now()` changes. Returns a function that stops it. */
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  private tell() {
    for (const l of this.listeners) l();
  }

  /** On `auto`, each visit opens with a different track, and a pause does not change it. */
  private chosen(): Track {
    return tracks.find((t) => t.id === this.choice) ?? this.last;
  }

  private after(track: Track): Track {
    return tracks[(tracks.indexOf(track) + 1) % tracks.length]!;
  }

  /** Gets a track ready, then crosses over to it. What was playing carries on until then. */
  private async change(track: Track) {
    const plan = ++this.plan;
    this.next = null;
    this.coming = track;
    const wanted = () => plan === this.plan;
    const arranger = new Arranger(track, freshSeed());
    await this.rig!.desk.prepare(track, breathe);
    await this.shelf!.load(arranger, opening(), wanted);
    if (!wanted()) return;
    this.coming = null;
    this.begin(arranger, this.rig!.ctx.currentTime + 0.12, 1.4);
    this.loadRest(arranger);
  }

  private begin(arranger: Arranger, start: number, fade: number) {
    const { ctx, desk } = this.rig!;
    const old = this.player;
    if (old) {
      old.finish();
      old.channel.fade(0, start, fade);
      this.leaving.push({ player: old, until: start + fade * 1.6 });
    }
    this.player = new Player(ctx, desk, this.shelf!, arranger, start);
    this.player.channel.fade(1, Math.max(ctx.currentTime, start - 0.1), 0.5);
    if (this.feeling !== 'design') this.player.setMood(this.feeling, start, true);
    this.last = arranger.track;
    this.began = start;
    this.tell();
  }

  private tick() {
    const { ctx } = this.rig!;
    if (ctx.state !== 'running') return;
    const now = ctx.currentTime;
    this.moveOn(now);
    this.player?.schedule(now + AHEAD);
    for (const { player } of this.leaving) player.schedule(now + AHEAD);
    if (this.leaving.some((l) => l.until < now)) this.clearAway();
  }

  /** On `auto`, loads the next track in good time and swaps at the end of a section. */
  private moveOn(now: number) {
    const { player } = this;
    if (!player || this.choice !== 'auto' || now - this.began < TURN_SECONDS) return;
    if (!this.next) void this.prepare(this.after(player.track));
    else if (this.next.ready && player.atSeam && this.feeling !== 'reveal') {
      const { arranger } = this.next;
      this.next = null;
      this.begin(arranger, player.nextBar, 3.2);
      this.loadRest(arranger);
    }
  }

  /** The recordings needed later, made at leisure. */
  private loadRest(arranger: Arranger) {
    const plan = this.plan;
    void this.shelf!.load(arranger, everything(arranger), () => plan === this.plan, REST);
  }

  private async prepare(track: Track) {
    const plan = ++this.plan;
    const next = { arranger: new Arranger(track, freshSeed()), ready: false };
    this.next = next;
    await this.rig!.desk.prepare(track, breathe);
    await this.shelf!.load(next.arranger, opening(), () => plan === this.plan, REST);
    next.ready = true;
  }

  private clearAway() {
    const now = this.rig?.ctx.currentTime ?? 0;
    const done = this.leaving.filter((l) => l.until < now || !this.on);
    this.leaving = this.leaving.filter((l) => !done.includes(l));
    for (const { player } of done) player.channel.dispose();
    // Only tidy up when no other track is being made ready or fading away.
    if (this.player && !this.next && !this.coming && !this.leaving.length)
      this.shelf?.keepOnly([this.player.track]);
  }
}

export const music = new Music();
