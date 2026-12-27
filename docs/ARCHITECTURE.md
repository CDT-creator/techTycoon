# Architecture

React draws the interface, Three.js the products, and plain TypeScript decides everything. There is
no server. The game is drawn for a phone held sideways; a computer gets the same picture, larger.

## The map

```
src/
  design/     what a phone is and what follows from it. Pure functions: no page, no 3D
  state/      the running game, undo, and the saves
  three/      turns a design into a 3D phone, a 3D box and photographs of them
  audio/      music and sounds, made in code
  ui/
    kit/      shared controls: cards, sliders, dialogs, toasts, resting on a choice
    lab/      the phone lab: frame, nine benches (stations/), the sheet (sheet/), pictures
    home/     the opening, the garage, choosing a new phone (start/), settings
    device/   a phone's own page and the comparison
    box/      the box and its film
    saves/    companies, copies and save codes
    design/   what several screens share: figures, the camera, warnings, pictures of parts
    screens/  one component for each screen, putting the above together
  app/        start-up, the frame round the game, the one shared 3D view
  assets/     finished pictures of rooms and objects
scripts/rooms/   makes those pictures, with Blender
tests/e2e/       plays the game by touch in a real browser
```

`design/` knows none of the others, `three/` and `state/` know only `design/`, and `ui/` may use them
all. There are two small exceptions: `design/` and `state/` borrow types from `three/`, and everything that
reads a finger or the room it has asks `app/turn.ts`. Tests of logic lie beside the file they test.

## A design

`PhoneDesign` in `design/types.ts` is the only thing that is saved about a phone: sizes in
millimetres, colours, and ids from the catalogue. Everything else is worked out from it, each time
the same way:

| Question                                                                                            | Answered by                                                                              |
| --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| What can be chosen, from which year, at what price?                                                 | `catalog`, `choices` and `priceIn` in `design/catalog/`                                  |
| What is it like? Cost, weight, hours, heat, room, seven scores with reasons, problems with remedies | `figures(design)` in `design/engineering/`                                               |
| What is ordinary in a year?                                                                         | `template(year, class)` in `design/templates/`, `typical(year)` in `design/engineering/` |
| Where do this year's phones and rivals stand on a dial?                                             | `bandOf(dial, year)` in `design/market.ts`                                               |
| Who wants it, and how much?                                                                         | `fitOf` in `design/buyers.ts`                                                            |
| Which bench solves a problem?                                                                       | `stationOf` in `design/stations.ts`                                                      |

`measure` turns a design into plain numbers once, and cost, scores and problems all read those, so
they cannot disagree. A problem's level is `stop` (cannot be built), `warn` or `tip`.

Designs are never changed in place. A change is a function from one design to the next, such as
`patch('body', { width: 74 })`.

## How a change travels

1. **The control.** A page of a bench gets `design` and `edit`. A `Dial`, a card of a `Family` or a
   `Slider` calls `edit(change, group, note)`. `group` joins quick changes to the same thing into one
   undo step, so a drag is undone in one go. `note` is a plain sentence for the welcome-back recap.
2. **The store.** `useLab` passes it to `edit` in `state/store.ts`, which puts the design as it was on
   the list for undo and the new one in its place. A pause of a second, or another `group`, starts a new
   step. A signed design becomes a draft again, unless only its box, its buyers or the wall behind it
   changed.
3. **The figures.** `figuresOf(design)` in `ui/design/figures.ts` remembers the answer for each design,
   so the readouts, the dots on the rail, the warnings and the sheet can all ask. It also turns every
   sentence of the rules into inches and ounces for a player who reads those. `Readouts` flashes the
   difference.
4. **The phone.** `usePhoneModel` hands the design to `PhoneModel.update`, which rebuilds only the parts
   whose data changed. `useCamera` keeps the part in view. The studio draws only when something moved.
5. **The save.** `state/keeper.ts` saves a moment later.

**Resting on a choice** runs the very same action as a trial (`ui/kit/peek.ts`, `ui/lab/trying.ts`):
`edit` works the change out and keeps it aside, and the figures and the phone show it until the finger
lifts. The small gains and losses on the cards ("+3.3 h", "Too thick") are trials as well. So a choice needs
no code of its own to be previewed, but its action must do nothing besides `edit`, `look` and `sound`.

**Undo** steps belong to one phone, and take back the line in the diary too. Opening another phone, signing
and reopening clear them.

## The one 3D view

`app/studio.tsx` holds a single WebGL view behind every screen. A screen puts something in it with
`useSubject(model)`, moves the camera with `studio.look(view)`, and keeps its panels clear with
`studio.setPadding`. One unit is a centimetre and the front faces +Z.

- `tick` returns `false` once nothing moves, or the battery of a real phone pays for it.
- Free the geometry and textures you replace (`dispose` in `three/phone/model.ts`).
- `photograph` in `three/photo.ts` makes pictures of phones for menus and remembers them.
- `window.studio` exists while developing, to try views in the console.

## Pictures

- **Rooms and small objects** (`src/assets/`) are rendered by the scripts in `scripts/rooms`, with
  Blender as a Python module (`pip install bpy`). The dark right side of a room runs into the panel
  colour in `ui/lab/rooms.ts`, which the script reads, so change that colour first.

  ```sh
  python scripts/rooms/render.py room optics --draft /tmp   # a quick look
  python scripts/rooms/render.py room optics                # into src/assets/rooms
  python scripts/rooms/render.py object power
  python scripts/rooms/check.py                             # readable text, dark side, size
  ```

- **Samples** of frames and backs are photographs from the game's own 3D, taken beforehand so that the
  materials bench opens at once. They are grey, and the menus lay them over the colour the phone would wear.
  After adding or changing a material, with `npm run dev` running:
  `node src/ui/design/pictures/samples/bake.mjs http://localhost:5173`. A material without one is only a patch
  of colour in the menu, and a test says so.
- **Drawings** are SVG or canvas components in `ui/design/pictures` and `ui/lab/pictures`. They draw from
  the figures of a part, so most new parts need none.

- **Lock screens** are painted in `three/phone/fronts/`, a file for each look the system has had. The years and
  the words for them are in `design/selwick.ts`.

## Words

A sentence is written where its number is worked out, so that the two cannot part: a plus and a minus for each
part in `design/catalog/`, reasons in `design/engineering/scores/`, troubles and their remedies in
`design/engineering/problems/`, and what buyers like or mind in `design/engineering/tastes.ts`.

- Words about a part have to hold in every year it is on sale. A test looks for "latest", "today" and the like.
- `mm` and `grams` in `design/engineering/words.ts` write lengths and weights, and `useUnits` does in the menus.
  A length written by hand stays in millimetres for a player who chose inches.
- `article`, `listed`, `inline`, `gigabytes` and `duration` write "an 8 MP lens", "a port, a socket and a tray",
  "flexible OLED", "512 MB" and "1.5 hours". Use them, or the slips come back.
- When two places judge one thing, both ask one function: how a screen fares in the sun (`glare.ts`), when the
  battery is empty (`day.ts`), what the phone weighs in its year (`typical.ts`).

## The frame and the fingers

`app/Frame.tsx` measures the window and draws the whole game inside one element. On a phone that stays
upright this element is turned by a quarter, and on a large screen it is enlarged. The browser knows
nothing of this, so:

- Read fingers with `point(event)` and elements with `boxOf(element)` from `app/turn.ts`, never with
  `clientX` or `getBoundingClientRect`.
- Write `calc(100 * var(--vw))`, not `100vw`, and ask `useMedia` or `useAppSize`, not media queries,
  about room.
- Use `touch-action: var(--pan-y)` or `var(--pan-x)`: which way a finger scrolls turns as well.
- Dialogs go into `overlay()`, inside the frame.

Three more things are looked after in `app/`. `back.ts`: the phone's own Back button closes what is on top,
then goes back a screen, so anything that opens over a screen calls `useBack(close)`. `echo.ts`: when a tap
has brought something new under the finger, a quick second tap is let by. `window.ts`: a keyboard on the
screen slides the game up and does not reshape it.

## Saves

The store saves itself. There are five slots, one company each.

- `state/keeper.ts` decides when: 0.6 seconds after a change, and whenever the page is hidden.
- `state/shelf.ts` stores, in the browser. A slot has two records and a save goes over the older one, so
  there is always a whole game to fall back on. Beside them lie three automatic copies and three named.
- `state/record.ts` writes a checksum and a short history with each record. The history tells whether one
  version grew out of another or both were changed; then the player is asked.
- `state/save.ts` reads anything back, however old or damaged: what is missing gets its usual value.
- `state/sync.ts` keeps the slots alike between devices where the page has a private store. Without one
  the game runs just the same, and a save code carries a company across.

A new field of a design needs a usual value in `newPhone()` (`design/defaults.ts`), and old saves open. If it
is a word from a list or has a slider, name it in `state/save.ts` too, so that nonsense is turned away. Ids in
the catalogue are in people's saves, so they never change.

The game may run in a sandboxed frame: no `alert` or `confirm`, no downloads, no requests to other
sites, sound only after a tap, and storage that may refuse.

## Adding things

**A part** (chip, screen, lens, material and so on)

1. Add a row to its file in `design/catalog/`: an id for ever, the year it arrives, the price once it has
   been on sale for a year, and one sentence with a plus and a minus. Later prices follow from
   `catalog/prices.ts`.
2. `npm test` says what is wrong with it. No part may be better and cheaper than another of its time.
3. If ordinary phones should use it, add it to `design/templates/usual.ts`.
4. A material needs its sample (above). A cooler needs a drawing in `ui/design/pictures/heat.tsx`, a radio
   one in `ui/lab/pictures/coreMast.tsx`.

**A choice** (a kind of port, a way to unlock)

Add its word to the type in `design/types.ts`, its card to `design/catalog/choices.ts`, its effects in
`design/engineering/`, and its shape in `three/phone/`. `npm run typecheck` points at many of the places, and
a search for the id of its neighbour finds the rest.

**A page of a bench**

1. Write a component that takes `StationProps`, in `ui/lab/stations/` beside the other pages of its bench.
   Use `Dial` for an amount, `Family` for alternatives, `Meter` for a figure, and put arithmetic in a
   file of its own with a test.
2. Add it to `pages` of the bench, with the part of the phone to look at. The tabs, the camera, the three
   depths and the browser tests follow from that list.
3. A new amount on a dial also needs a rule in `design/market.ts`, and its ends and step in
   `design/engineering/limits.ts`.
4. If it can go wrong, see that `stationOf` sends the problem to this bench.

The ready-made answers of the simple depth are in `design/templates/presets/`.

**A year**

1. Raise `LAST_YEAR` in `design/years.ts`.
2. Give it colours in `design/templates/looks.ts` and its headline in `ui/home/years.ts`. These two have
   a row for every year.
3. Add the parts that arrive, and to `design/templates/usual.ts` whatever ordinary phones change to. Everything that moves
   in lines (`design/engineering/typical.ts`, prices, wishes of buyers) keeps its last value until it is told more.
4. Add rivals in `design/ready/`. Two makers have to be on sale in every year, and a phone stays on sale for
   two years after its own.
5. Run the tests. They try every year; a few name the last one.

## Checks

```sh
npm run typecheck
npm run lint
npm test
npm run test:e2e
```

The browser tests find things by role and name, as a screen reader would, and touch with `Finger` in
`tests/e2e/play.ts`. Any error in the console fails a test. They draw 3D in software, so they show that
the game works, never how fast it is. `PORT=5173 npm run test:e2e -- lab` tries the benches of the game that
`npm run dev` is already serving.
