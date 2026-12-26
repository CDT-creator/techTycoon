# Architecture

React for the interface, Three.js for the 3D, plain TypeScript for everything
that decides anything. Dependencies point downwards only:

```
app/      start-up, the one shared 3D view, which screen is showing
ui/       kit/ (shared controls) and screens/
state/    the saved game and undo history (zustand)
audio/    music and sounds, made in code
three/    turns a design into a 3D model; knows nothing about React
design/   the design itself: types, catalogue, engineering. No DOM, no 3D
```

`design/` holds data and pure functions, so it can run in tests and, later, in
automated play-throughs. It may import types from `three/`, never code.

## The contracts between modules

**Design** (`design/types.ts`) is the only thing saved. Models, figures and
pictures are always worked out from it.

**Catalogue** (`design/catalog/`), one file per group, collected in `index.ts`:

```ts
export const catalog: {
  chips: Chip[]; panels: Panel[]; resolutions: Resolution[]; glasses: Glass[];
  lenses: Lens[]; selfies: Selfie[]; frames: Material[]; backs: Material[];
  coolings: Cooling[]; modems: Modem[]; ram: Amount[]; storage: Amount[];
  refresh: Amount[]; charge: Amount[]; wireless: Amount[];
  stocks: PaperStock[]; boxItems: BoxItem[];
  colours: NamedColour[]; backdrops: NamedColour[]; logos: Logo[];
};
export function pick<T extends { id: string }>(list: T[], id: string): T; // falls back to the first
/** Choices written as plain values in the design: profiles, cutouts, ports and so on. */
export const choices: Record<ChoiceGroup, { id: string; name: string; blurb: string; year: number; cost: number }[]>;
```

`ChoiceGroup` is `profile | finish | pattern | cutout | frontButton | arrangement |
housing | cameraPlace | flash | port | grille | sideKey | unlock | speakers |
haptics | water | logoPlace | logoFinish | wallpaper | boxStyle | boxArt |
boxPattern | boxPrint | tray | seal`.

**Engineering** (`design/engineering.ts`), pure and deterministic:

```ts
export function figures(d: PhoneDesign): Figures;
interface Figures {
  cost: { total: number; lines: { label: string; amount: number }[] };
  weight: number;            // grams
  thinnest: number;          // mm the insides need
  space: { used: number; total: number; lines: { id: string; label: string; volume: number }[] }; // cm3
  battery: { hours: number };
  heat: { held: number; skin: number }; // share of peak speed kept, degrees C at the back
  scores: Record<ScoreId, Score>;       // speed screen camera battery build comfort extras
  overall: Score;
  problems: Problem[];
}
interface Score { value: number; reasons: { text: string; effect: number }[] } // 0-100, effects sum to the value
interface Problem { level: 'stop' | 'warn' | 'tip'; title: string; detail: string; group: string; fix?: { label: string; apply(d: PhoneDesign): PhoneDesign } }
```

Scores are judged against the design's technology year.

**Phone model** (`three/phone/model.ts`):

```ts
class PhoneModel {
  readonly group: Group;                      // 1 unit = 1 cm, front faces +Z
  constructor(d: PhoneDesign, c?: Company | null);
  update(d: PhoneDesign, c?: Company | null): void; // rebuilds only what changed
  apart: number;                              // 0 together, 1 pulled apart; eased by tick
  screenOn: boolean;
  tick(dt: number): boolean;
  viewOf(part: Focus): View;                  // where the camera should go
  dispose(): void;
}
type Focus = 'whole' | 'front' | 'back' | 'profile' | 'camera' | 'top' | 'bottom' | 'keys' | 'screen' | 'logo' | 'inside';
```

**Box model** (`three/box/model.ts`): the same shape, plus `open: number` (0
shut, 1 open), `viewOf('whole' | 'lid' | 'inside' | 'side')` and
`playUnboxing(onStage?: (s: UnboxStage) => void): void`, with the real phone inside.

**Photos** (`three/photo.ts`): `photograph(d, c, { width, height, view }): Promise<string>`
returns a picture URL with a clear background, remembered by design and time.

**Music** (`audio/index.ts`): `music.start()` (after a tap), `stop()`, `setVolume()`,
`play(trackId | 'auto')`, `mood(m)`, `tracks`, `now()`; `sound('tap' | 'pick' | ...)`.

**Store** (`state/store.ts`): change designs only with `edit(id, change, group, note)`.
`group` joins quick changes into one undo step. `note` is a plain sentence for the recap.

## Rules

* Only one WebGL view is on screen. Use `useSubject` from `app/studio.tsx`.
* Dispose of geometry, materials and textures you replace.
* Draw only when something moved: return `false` from `tick` when still.
* A design from an old save must still open. New fields go in `newPhone()`;
  `state/save.ts` fills them in.
* The page can run in a sandbox: no `alert`, `confirm`, downloads or outside
  requests, sound only after a tap, and storage may fail.

## Checks

`npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e`. Browser tests
draw 3D in software, so they show that it works, never how fast it is.
