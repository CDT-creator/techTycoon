import type { Business, StopId } from '../business/types';
import type { Company, PhoneDesign } from '../design/types';
import type { Quality } from '../three/studio';
import type { Decisions } from './decisions';
import type { Step } from './steps';

export type Screen =
  | { name: 'welcome' }
  | { name: 'home' }
  | { name: 'design'; id: string }
  | { name: 'box'; id: string }
  | { name: 'unbox'; id: string }
  | { name: 'device'; id: string }
  | { name: 'compare'; ids: string[] }
  | { name: 'settings' }
  /** The question of a stop, about the phone on the bench. */
  | { name: StopId }
  | { name: 'launch'; id: string }
  /** A phone that is on sale or was: its own page. */
  | { name: 'product'; id: string }
  | { name: 'news'; year: number }
  /** A phone in the player's own hand. While it is in the test lab, with the tests and the rig. */
  | { name: 'hands'; id: string }
  /** What stands on the box, beside what has been seen of the phone. */
  | { name: 'claims'; id: string }
  /** Somebody says that a line on the box of a phone is not true. */
  | { name: 'doubt'; id: string };

/** One line of the "here is what you did" recap. */
export interface DiaryEntry {
  at: number;
  /** Entries with the same key replace each other while they are recent. */
  key: string;
  text: string;
  designId?: string;
}

/** These belong to the player, so every company shares them. */
export interface Settings {
  music: boolean;
  musicVolume: number;
  track: string;
  sounds: boolean;
  /** The player's own phone buzzes along. */
  buzzes: boolean;
  quality: Quality;
  units: 'metric' | 'imperial';
}

/** Everything that belongs to one company. This is what a slot holds. */
export interface Game {
  company: Company;
  designs: PhoneDesign[];
  diary: DiaryEntry[];
  /** Its calendar, its money and its products. A company of step 1 has none until it opens. */
  business?: Business;
  lastSeen: number;
}

/** A company and the settings together, as a save code carries them. */
export interface SaveData {
  version: 1;
  company: Company | null;
  designs: PhoneDesign[];
  diary: DiaryEntry[];
  business?: Business;
  settings: Settings;
  lastSeen: number;
}

/** A copy of a game, as the list shows it. */
export interface CopyInfo {
  id: string;
  /** Automatic ones make way for newer ones. Named ones stay until the player deletes them. */
  kind: 'auto' | 'named';
  /** What the player called it, or why the game made it. */
  name: string;
  at: number;
  phones: number;
  /** It is there, but can no longer be read. */
  damaged?: true;
}

/** One of the five places for a company. */
export interface SlotInfo {
  slot: number;
  /** Null when the slot is empty. */
  company: Company | null;
  phones: number;
  lastPlayed: number;
  /** Newest first. */
  copies: CopyInfo[];
  /** Something is stored here, but neither it nor any copy can be read. */
  damaged: boolean;
  /** Another device changed this company too. The player is asked once it is opened. */
  twoVersions: boolean;
}

export interface Side {
  company: string;
  phones: number;
  at: number;
  /** The last thing that was done in it, from its diary. */
  did?: string;
}

/** The same company was changed in two places, so the player has to say what to keep. */
export interface Clash {
  slot: number;
  where: 'tab' | 'device';
  mine: Side;
  theirs: Side;
  /** There is a free slot, so neither has to go. */
  roomForBoth: boolean;
}

/** `both` puts mine in a free slot. After `later` the question comes back. */
export type Keep = 'mine' | 'theirs' | 'both' | 'later';

/** Something about the saves that the player should hear. */
export interface SaveNews {
  /** A note may pass by. A warning waits until it has been read. */
  tone: 'note' | 'warning';
  text: string;
}

/** Whether saves also reach the private store that follows the player between devices. */
export type Cloud = 'looking' | 'on' | 'trouble' | 'off';

export interface GameState extends SaveData, Decisions {
  stack: Screen[];
  past: Step[];
  future: Step[];
  /** When the previous visit ended; the recap covers entries up to then. */
  previousVisit: number;
  /** True while nothing keeps the game once the page is closed. */
  saveFailed: boolean;
  /** The slot being played, 1 to 5. 0 until a company is founded. */
  slot: number;
  /** Always all five, in order. */
  slots: SlotInfo[];
  clash: Clash | null;
  saveNews: SaveNews | null;
  cloud: Cloud;

  go(screen: Screen): void;
  replace(screen: Screen): void;
  back(): void;
  found(company: Company): void;
  setCompany(change: Partial<Company>): void;
  setSettings(s: Partial<Settings>): void;
  /**
   * Make a new design, open it and return its id. One of this year is drawn from today's shelves,
   * unless something in it is still to come or `wholeYear` asks for all of them: then it is a
   * concept, like one of any later year.
   */
  start(design?: Partial<PhoneDesign>, wholeYear?: boolean): string;
  /**
   * Change a design. Calls with the same `group` share one undo step for as long as a
   * finger stays down, or within a second, so dragging a slider is undone in one go.
   * `note` goes in the diary, and undo takes it out again. A locked design becomes a
   * draft, unless only its box, its buyers or the wall behind it changed. Of a phone in
   * development only those three can change, and only until the order. After that nothing
   * can: `freedomOf` says how free a design is, and `whyFrozen` says why it is not.
   */
  edit(id: string, change: (d: PhoneDesign) => PhoneDesign, group?: string, note?: string): void;
  undo(): void;
  redo(): void;
  /** Sign the design off, with the line that was drawn or with the name written out. */
  lock(id: string, signature?: string): void;
  /** Make it a draft again without changing anything else. Not once it is in development. */
  unlock(id: string): void;
  duplicate(id: string): string | null;
  /** Scrap a design. One that is on the bench or was sold stays: see `mayScrap`. */
  remove(id: string): void;
  restore(design: PhoneDesign): void;
  note(key: string, text: string, designId?: string): void;

  // Slots and copies. Those that return a boolean or null say whether it was done.
  // When it was not, `saveNews` holds the reason.

  /** Save now, without waiting for the usual moment. */
  saveNow(): boolean;
  openSlot(slot: number): boolean;
  /** Leave this company and found another one in a free slot. */
  newSlot(): boolean;
  /** Copy a company to a free slot and return that slot. It is not opened. */
  copySlot(slot: number): number | null;
  /** Remove a company and all its copies. Ask first: there is no way back. */
  removeSlot(slot: number): void;
  /** What is in a slot, for a save code. Without a slot it is the game being played. */
  saveOf(slot?: number): SaveData | null;
  /** Put a game from a save code in a free slot, and open it. */
  addGame(save: SaveData): number | null;
  /** Keep a named copy of the game being played. With three already, say which one it replaces. */
  keepCopy(name: string, replaces?: string): boolean;
  /**
   * Keep an automatic copy after something big. Skipped within five minutes of the last, unless
   * it is one that has to be there, such as the one before an order.
   */
  keepAuto(why: string, must?: boolean): void;
  /** Go back to a copy. The game as it was becomes an automatic copy. */
  restoreCopy(slot: number, id: string): boolean;
  /** Delete a copy. Ask first. */
  removeCopy(slot: number, id: string): void;
  /** Answer `clash`. What is not chosen stays as an automatic copy. */
  settleClash(keep: Keep): boolean;
  /** `saveNews` has been read. */
  newsRead(): void;
}
