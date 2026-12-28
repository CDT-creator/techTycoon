/** What the player does with a phone in development, and what is printed on its box. Plain data. */
import type { Claim, ClaimKind } from '../../design/types';

export type { Claim, ClaimKind };

/** Eleven things to do with a phone. Six are done in the hand, five break a prototype on the rig. */
export type HandTrial = 'use' | 'game' | 'measure' | 'day' | 'camera' | 'song';
export type RigTrial = 'water' | 'drop' | 'bend' | 'climate' | 'wear';
export type TrialId = HandTrial | RigTrial;

/** What has been seen of a phone, by the kind of claim it bears on: held so much, and gave way at so much. */
export interface Seen {
  held?: number;
  gave?: number;
}

/** The player's own tests of a phone in development. A phone nobody tried has none of this. */
export interface Trials {
  /** The round of the lab that `done` and `finds` belong to. A new round begins with an empty list. */
  round: number;
  done: TrialId[];
  finds: number;
  /** Bugs the player found, in all rounds, by id. */
  found: string[];
  shown: Partial<Record<ClaimKind, Seen>>;
}

/** What the maker knew of a claim when it was printed. */
export type Proof = 'proved' | 'guess' | 'untrue';
export interface PrintedClaim extends Claim {
  proof: Proof;
}

/** What the maker says once a claim is doubted. */
export type Reply = 'own' | 'silent' | 'insist';
/** Somebody tried a claim and says that it is not true. */
export interface Doubted {
  kind: ClaimKind;
  /** The week of the sale in which it came out. 0 is launch day. */
  week: number;
  /** Null until the maker has answered. */
  reply: Reply | null;
}
/** The claims of a phone that has been launched, and what became of them. */
export interface OnTheBox {
  printed: PrintedClaim[];
  /** More people picked it up because of them: 0.06 is six in a hundred. */
  gain: number;
  /** The one a reviewer tried on launch day, if any did. */
  repeated: ClaimKind | null;
  doubted: Doubted | null;
}

/** What a doubted claim does to a sale from then on. */
export interface Hurt {
  /** The last week that sold as before. */
  after: number;
  /** Share of the buyers who still come, and what is left of that share with every further week. */
  keep: number;
  fades: number;
  /** Phones brought back, phones mended for nothing, and fans lost, beyond what is usual. */
  back: number;
  mended: number;
  fans: number;
}

/** Shops and reviewers look twice at the next phones. */
export interface Mistrust {
  /** Launches it still lasts. */
  launches: number;
  /** 1 for a lie that was kept quiet. */
  weight: number;
}
