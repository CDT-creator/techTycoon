# Architecture

React draws the interface, Three.js the products, and plain TypeScript decides everything. There is
no server. The game is drawn for a phone held sideways; a computer gets the same picture, larger.

## The map

```
src/
  design/     what a phone is and what follows from it. Pure functions: no page, no 3D
  business/   the calendar, money, development, prices, launches and sales. Pure functions as well
  state/      the running game, its decisions, undo, and the saves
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

`design/` knows none of the others, `business/` and `three/` know only `design/`, `state/` knows
`design/` and `business/`, and `ui/` may use them all. There are two small exceptions: `design/` and `state/` borrow types from `three/`, and three small files in
`app/` may be asked by anybody: `turn.ts` for the room there is and where a finger is, `touch.ts` for how long it
has been down, and `motion.ts` for whether the player wants less movement. Tests of logic lie beside the file
they test.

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
| Who wants it, and how much?                                                                         | `fitFor(design, group)` in `design/suits.ts`, by the rules of `design/buyers.ts`         |
| How close is it to its limits?                                                                      | `tightnessOf(facts)` in `design/engineering/budgets.ts`                                  |
| Which bench solves a problem?                                                                       | `stationOf` in `design/stations.ts`                                                      |

`design/worked.ts` remembers the figures of a design, so that everybody may ask as often as they like.
The interface asks through `ui/design/figures.ts` and `ui/lab/sheet/people.ts`, which also turn sentences
into inches and ounces.

`measure` turns a design into plain numbers once, and cost, scores and problems all read those, so
they cannot disagree. A problem's level is `stop` (cannot be built), `warn` or `tip`.

A **class** and the **usual phone** are two things. A class, `template(year, 'middle')`, is a phone somebody could
buy, put together from parts. The usual phone, `typical(year)`, is what buyers are used to, read off lines that
run through the years, and most scores are measured against it. So a middle-class phone may weigh ten grams less
than the usual one. In words, never call a class "usual".

Designs are never changed in place. A change is a function from one design to the next, such as
`patch('body', { width: 74 })`.

## How a change travels

1. **The control.** A page of a bench gets `design` and `edit`. A `Dial`, a card of a `Family` or a
   `Slider` calls `edit(change, group, note)`. `group` names the thing that is changed, for undo. `note` is a
   plain sentence for the welcome-back recap.
2. **The store.** `useLab` passes it to `edit` in `state/store.ts`, which puts the design as it was on
   the list for undo and the new one in its place. A signed design becomes a draft again, unless only its
   box, its buyers or the wall behind it changed.
3. **The figures.** `figuresOf(design)` in `ui/design/figures.ts` remembers the answer for each design,
   so the readouts, the dots on the rail, the warnings and the sheet can all ask. It also turns every
   sentence of the rules into inches and ounces for a player who reads those. `Readouts` flashes the
   difference.
4. **The phone.** `usePhoneModel` hands the design to `PhoneModel.update`, which rebuilds only the parts
   whose data changed. `useCamera` keeps the part in view. The studio draws only when something moved.
   The inside takes far too long for every step of a dial, so `three/phone/interior.ts` stretches the old one
   while the finger is down and builds the new one a moment after the dial is let go.
5. **The save.** `state/keeper.ts` saves a moment later.

**Resting on a choice** runs the very same action as a trial (`ui/kit/peek.ts`, `ui/lab/trying.ts`):
`edit` works the change out and keeps it aside, and the figures and the phone show it until the finger
lifts. The small gains and losses on the cards ("+3.3 h", "Does not fit") are trials as well. So a choice needs
no code of its own to be previewed, but its action must do nothing besides `edit`, `look` and `sound`.

**Undo.** Whatever one touch does to one `group` is one step, however long the finger rests on the way, and so
are quick taps on the same thing, less than a second apart. A step takes back its line in the diary too. Steps
belong to one phone: they wait while the player is in the garage, and opening another phone clears them, as
signing and "Reopen the design" do. A change that breaks a signature is a step like any other, so undoing it
brings the signature back, and a message offers that at once.

## The business

A company is a `Business` (`business/types.ts`): the year it opened, the days since then, its money, one
project on the bench and everything it has put on sale. It is plain data and holds no sentence. The top of
`business/index.ts` shows which function answers which screen. Screens import from there and from nowhere
deeper.

### How a decision travels

1. **The question.** `waitingFor(business)` says what the clock stands still for: an answer at a stop, or
   something to be seen. `jobOf(business, designs)` is the phone on the bench. Each stop has one function that
   says everything there is to show: `prototypeOf`, `labSheetOf`, `sampleOf`, `groupCards` and `answersFor`,
   `planOf` and `orderAt`.
2. **The answer.** The screen calls an action of the store (`state/decisions.ts`), such as
   `answerLab('round')`. The rules in `business/decide.ts` take the company as it is and return it as it is
   afterwards, or `null` where that is not allowed. The action then writes it down, with a line for the diary.
3. **The day.** `tick()` lets one day pass and returns what happened. Whoever runs the clock stops it when a
   happening `stops`. What happens within a day, and in which order, stands at the top of `business/advance.ts`.

A decision cannot be undone, and undo never reaches back across one. `freedomOf(design, business)` says what may
still be changed in a phone, and the store refuses the rest: everything on the shelf, only the box and the
buyers on the bench, nothing once it is ordered. What a design is to the company (draft, signed, a concept of a
later year, on the bench, on sale, sold) is worked out by `standingOf` and never saved, so it cannot be wrong.

### Rules worth knowing

- **Money** is in whole cents, and `book` in `money.ts` is the only way cash changes. Every payment has a kind,
  and the kinds of all periods add up to the cash. A price in the shop is in whole dollars.
- **One year for each project.** `project.year` is the year the phone is drawn for. Its cost, its buyers, its
  rivals and its reviewers are of that year, also when the launch falls after New Year. `yearToday` is the year
  of the catalogue: it stops at `LAST_YEAR`, while the calendar runs on.
- **Level.** `levelIn(year)` is the cost of the middle phone over that of 2007. Start money, pay and every bill
  grow with it, so that the first launch is as large a bet in any year.
- **Luck** (`luck.ts`) follows from the company, the phone and the question. Going back to a copy meets the same
  luck.
- **Two things are unknown before a launch,** and every range is made of them: how many bugs still hide, and what
  buyers will say about the phone beside the reviewers (`word`, up to 0.3 either way). Test rounds narrow the
  first, asking buyers the second. What really happens lies inside the range, always. A test holds that.
- **The fair price** is what a group pays for a Fit, but never more than phones as good as this one sell for,
  whoever buys them (`aislePrice`). It never depends on what the phone cost. Without that rule a plain phone that
  happens to suit an office would have sold for four times its cost.
- **Reach** (`market.ts`) is the share of the shops, the campaign and the fans. Four things keep it honest: every
  day later than planned costs 0.8% of the shops, whoever bought a phone within half a year is not looking for
  another, buyers of an older phone of yours are not there for the new one, and nobody reaches more than two in
  five of a group. Take one away and `balance.test.ts` finds the trick it was there for.
- **Whole phones.** A week sells whole phones, and what comes back or has to be mended is counted on everything
  sold so far, less what was counted before. So the end is right to the last phone and the last cent.

The worked launch of the design is a test (`worked.test.ts`), played through the same functions as the game.
`balance.test.ts` tries the tricks that would spoil the game, and `player.test.ts` presses every button in any
order and plays a company to 2031.

### Changing the balance

Prices of 2007 stand in `level.ts`, points of the score in `points.ts`, reach in `market.ts`, the weekly curve and
the cost of returns in `sale/week.ts`, bugs in `work/bugCount.ts`. Change one there and run
`npx vitest run src/business`: the tests say whether the worked launch still holds, whether a first launch still
earns in every year, and whether a trick has begun to pay.

## The one 3D view

`app/studio.tsx` holds a single WebGL view behind every screen. A screen puts something in it with
`useSubject(model)`, moves the camera with `studio.look(view)`, and keeps its panels clear with
`studio.setPadding`. One unit is a centimetre and the front faces +Z.

- `tick` returns `false` once nothing moves, or the battery of a real phone pays for it.
- Free the geometry and textures you replace (`dispose` in `three/phone/sections.ts`).
- `photograph` in `three/photo.ts` makes pictures of phones for menus and remembers them.
- `window.studio` exists while developing, to try views in the console.

**Views of the phone** have names, listed as `Focus` in `three/phone/views.ts`: `back`, `camera`, `profile`, `keys`
and so on. `viewOf` works out from the design where the camera has to stand, so a view fits every phone. A page
of a bench names its view, a bench names one for its simple depth, and a control calls `look('keys')`. For a new
one, add its name to `Focus` and a case to `viewOf`.

Four of them, `chip`, `memory`, `cooling` and `radio`, are **spots** (`three/phone/spotlight.ts`): the phone comes
apart, whatever lies in front is taken away, the rest is dimmed, and the part is marked with a ring or its own
warmth. The board is turned over when its chips lie on the side of the screen.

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

  A new picture goes into the `rooms_*.py` or `objects_*.py` it belongs to. The stage and the newsroom have no flat
  side: they run on across the whole width and say in `ui/lab/rooms.ts` where a product and words belong, and
  `partIn` there turns that into pixels.

- **Samples** of frames and backs are photographs from the game's own 3D, taken beforehand so that the
  materials bench opens at once. They are grey, and the menus lay them over the colour the phone would wear.
  After adding or changing a material, with `npm run dev` running:
  `node src/ui/design/pictures/samples/bake.mjs http://localhost:5173`. A material without one is only a patch
  of colour in the menu, and a test says so.
- **Drawings** are SVG or canvas components in `ui/design/pictures` and `ui/lab/pictures`. They draw from
  the figures of a part, so most new parts need none.

- **Lock screens** are painted in `three/phone/fronts/`, a file for each look the system has had. To add one, give
  it a row in `looks` in `design/selwick.ts`, with its first year and its words. Then write its file with a `Front`:
  `paint` draws it, and `low` says how far down its words reach, so that the wallpaper stays calm behind them. Name
  it in `fronts` in `three/phone/screenFace.ts`. What `paint` is given (`Face`) holds the unit for all sizes,
  colours that can be read on that wallpaper, and the places a camera in the screen leaves free.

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
  battery is empty and what drinks it (`day.ts`), whether a radio is ahead of its year (`network.ts`), whether a
  phone suits other buyers clearly better (`betterFor` in `ui/lab/sheet/people.ts`).
- Parts of a sum go through `addUp` in `design/engineering/rounding.ts`, so that they add up as they are written.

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
- Mark a panel, or a row of tools, on the right with `data-clear`, and messages stand to the left of it.
- Few icons speak for themselves, so give an `IconButton` a `word` to stand under its icon. Its `label` is what a
  screen reader says, and has that word in it.

Four more things are looked after in `app/`. `back.ts`: the phone's own Back button closes what is on top,
then goes back a screen, so anything that opens over a screen calls `useBack(close)`. `echo.ts`: when a tap
has brought something new under the finger, a quick second tap is let by. `touch.ts`: when the last touch began and
ended, for undo and for whatever is too slow to draw while a dial is held. `window.ts`: a keyboard on the screen
slides the game up and does not reshape it.

## Saves

The store saves itself. There are five slots, one company each.

- `state/keeper.ts` decides when: 0.6 seconds after a change, and whenever the page is hidden. A day that goes
  by is not a change worth a save. It is kept with the next thing that happens, at the end of a month, when the
  clock is stopped, or when the page is hidden.
- `state/shelf.ts` stores, in the browser. A slot has two records and a save goes over the older one, so
  there is always a whole game to fall back on. Beside them lie three automatic copies and three named.
  One is made before every stock order and after every launch, and the last one from before an order stays,
  however many come after it: it is the way back when the money is gone.
- `state/record.ts` writes a checksum and a short history with each record. The history tells whether one
  version grew out of another or both were changed; then the player is asked.
- `state/save.ts` reads anything back, however old or damaged: what is missing gets its usual value.
  `business/repair.ts` does the same for the company. It leaves out what makes no sense any more, and what the
  labels of a damaged ledger have lost goes to its first line, so they still add up to the cash.
- A phone whose sale is over is written as a row of values without their names (`business/pack.ts`), because a
  company keeps all of them. A new field of a product goes at the end of that row, and under a new `FORM` if the
  others move.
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
3. If one of the three classes should use it, add it to `design/templates/usual.ts`.
4. A material needs its sample (above). A cooler needs a drawing in `ui/design/pictures/heat.tsx`, a radio
   one in `ui/lab/pictures/coreMast.tsx`.

**A choice** (a kind of port, a way to unlock)

Add its word to the type in `design/types.ts`, its card to `design/catalog/choices.ts`, its effects in
`design/engineering/`, and its shape in `three/phone/`. `npm run typecheck` points at many of the places, and
a search for the id of its neighbour finds the rest.

**A bug**

Add a row to one of the files in `business/bugs/`: an id for ever, the bench and page it belongs to, how bad it is,
a name of at most 22 letters for its tag, one dry sentence, and which phones can have it.

**A fault of the factory**

Add a row to `business/work/faults.ts`: its name in the middle of a sentence, what in a design brings it, how likely
that makes it, and the change of design that takes the cause away. A fault that a phone could not be designed
around is never drawn for it, because the question needs three answers.

**A page of a bench**

1. Write a component that takes `StationProps`, in `ui/lab/stations/` beside the other pages of its bench.
   Use `Dial` for an amount, `Family` for alternatives, `Meter` for a figure, and put arithmetic in a
   file of its own with a test.
2. Add it to `pages` of the bench, with the view of the phone to turn to. The tabs, the camera and the browser
   tests follow from that list.
3. A new amount on a dial also needs a rule in `design/market.ts`, and its ends and step in
   `design/engineering/limits.ts`.
4. If it can go wrong, see that `stationOf` sends the problem to this bench.

The ready-made answers of the simple depth are in `design/templates/presets/`.

**A year**

1. Raise `LAST_YEAR` in `design/years.ts`.
2. Give it colours in `design/templates/looks.ts` and its headline in `ui/home/years.ts`. These two have
   a row for every year.
3. Add the parts that arrive, and to `design/templates/usual.ts` whatever the three classes change to. Everything
   that moves in lines (`design/engineering/typical.ts`, prices, wishes of buyers) keeps its last value until it is
   told more.
4. Add rivals in `design/ready/`, each aimed at buyers who like it. Two makers have to be on sale in every year,
   and a phone stays on sale for two years after its own.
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
the game works, never how fast it is, and take about three minutes. `PORT=5173 npm run test:e2e -- lab` tries
the benches of the game that `npm run dev` is already serving.
