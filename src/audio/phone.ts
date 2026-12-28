/**
 * The music as it comes out of a phone. It is the same band as ever, sent through a speaker the size of a
 * fingernail, or two, or four: what is too low for it is missing, one side is silent, and a loud one rattles.
 */
import { music } from './music';
import { type Rig, wake } from './rig';

export interface PhoneSpeakers {
  /** How many there are, and whether the one is a loud one. */
  kind: 'mono' | 'loud' | 'stereo' | 'quad';
  /** Hertz between which it can be heard at all. */
  from: number;
  to: number;
  /** 1 is as loud as an ordinary one. */
  loud: number;
  /** 0 is clean, 1 tears every loud note. */
  rough: number;
}

/** A gentle bend, or a hard one: what a membrane does that is asked for too much. */
function bent(rough: number) {
  const curve = new Float32Array(513);
  for (let i = 0; i < curve.length; i++) {
    const x = (i / 256 - 1) * (1 + rough * 5);
    curve[i] = Math.tanh(x) / (1 + rough * 1.4);
  }
  return curve;
}

/** Puts a speaker between the music and the ear. Returns what takes it out again. */
function put({ ctx, desk }: Rig, { kind, from, to, loud, rough }: PhoneSpeakers): () => void {
  const input = new GainNode(ctx, { gain: loud });
  // One speaker plays both sides of the recording, and it sits at the lower end: to the right as it lies.
  const single = kind === 'mono' || kind === 'loud';
  if (single) Object.assign(input, { channelCount: 1, channelCountMode: 'explicit' });
  const nodes: AudioNode[] = [
    input,
    new BiquadFilterNode(ctx, { type: 'highpass', frequency: from, Q: 0.8 }),
    new BiquadFilterNode(ctx, { type: 'highpass', frequency: from * 0.8, Q: 0.6 }),
    new BiquadFilterNode(ctx, { type: 'peaking', frequency: 2300, Q: 1, gain: single ? 6 : 2 }),
    new WaveShaperNode(ctx, { curve: bent(rough) }),
    new BiquadFilterNode(ctx, { type: 'lowpass', frequency: to, Q: 0.6 }),
    new StereoPannerNode(ctx, { pan: single ? 0.55 : 0 }),
  ];
  const last = nodes.reduce((a, b) => a.connect(b));
  return desk.through(input, last);
}

/**
 * Plays a track on a phone and returns what stops it. The music of the game makes way meanwhile and comes
 * back as it was. Null where there is no sound at all: then there is still something to look at.
 */
export function playOnPhone(track: string, speakers: PhoneSpeakers): (() => void) | null {
  const rig = wake();
  if (!rig) return null;
  const was = { track: music.chosenTrack, playing: music.playing, volume: music.level };
  const out = put(rig, speakers);
  music.setVolume(Math.max(0.55, was.volume));
  music.play(track);
  music.start();
  return () => {
    out();
    music.setVolume(was.volume);
    music.play(was.track);
    if (!was.playing) music.stop();
  };
}
