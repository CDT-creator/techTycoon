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
    home/     the opening and opening day (open/), the garage (garage/) with its pages for money, date and
              fans (office/), choosing a new phone (start/), the newsroom (news/), settings
    project/  the five stops on the way to the shops, and the frame they share
    hands/    a phone in the player's own hand, the rig, and claims on the box
    launch/   launch day: the hall, four papers and what they come to
    product/  the page of a phone on sale or sold: weeks, money, reviews, a second order, the lesson
    device/   a phone's page before it is sold, and the comparison
    box/      the box and its film
    saves/    companies, copies and save codes
    design/   what several screens share: figures, the camera, warnings, pictures of parts
    screens/  one component for each screen, putting the above together
  app/        start-up, the frame round the game, the clock, the one shared 3D view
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
| What can be chosen, from which day, at what price?                                                  | `catalog`, `choices` and `priceIn` in `design/catalog/`                                  |
| Is it out yet?                                                                                      | `isOut(option, design)` in `design/days.ts` (see "Days")                                 |
| What is it like? Cost, weight, hours, heat, room, seven scores with reasons, problems with remedies | `figures(design)` in `design/engineering/`                                               |
| What is ordinary in a year?                                                                         | `template(year, class)` in `design/templates/`, `typical(year)` in `design/engineering/` |
| Which rivals are in the shops?                                                                      | `rivalsOn(shelves)` in `design/shops.ts`                                                 |
| Where do phones and rivals stand on a dial?                                                         | `bandOf(dial, shelves)` in `design/market.ts`                                            |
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

### Days

Parts, choices, versions of Selwick and rivals arrive on a day: a `year`, and `on: 'MM-DD'` where that is not
1 January. Where the days come from stands in `docs/design/14-dates-of-parts.md`. A phone has a year and may have a
`day`, the one its parts are chosen on. Without a day the whole year is open to it: old saves, concepts and the
ready-made starters are like that. In a company with a calendar only concepts stay so: `ontoShelves` gives a draft of
this year its day when the company opens, when a save is read, and when a signed phone is opened again.

- **Whether something is out asks `isOut(option, shelves)`,** and nothing else does. `Shelves` is a year, perhaps a day,
  and perhaps `own`, the parts that a company has before the shops do. A design is its own shelves, so
  `isOut(chip, design)` is the usual call. Never compare the year of an option with that of a phone. There is no
  global today either: what is out depends on the phone that is asked about.
- **How good or how dear something is goes by the year.** Prices, wishes, the usual phone, `levelIn` and the price of
  the aisle change on 1 January and at no other time. So nobody has to redraw a phone because it is Tuesday.
- `template(year, class, day)` is the class as it can be built on that day, with earlier parts for those still to come.
  Without a day it is the class of the whole year, which is the yardstick.
- The part keys of `design/shelves.ts`, such as `lenses/peri8`, name a part across all lists.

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
   What was shown is put away with `seen(showing)`, which names it: another tab may have gone ahead meanwhile.
3. **The day.** `tick()` lets one day pass and returns what happened. Whoever runs the clock stops it when a
   happening `stops`. What happens within a day, and in which order, stands at the top of `business/advance.ts`.

A decision cannot be undone, and undo never reaches back across one. `freedomOf(design, business)` says what may
still be changed in a phone, and the store refuses the rest: everything on the shelf, only the box and the
buyers on the bench, nothing once it is ordered. What a design is to the company (draft, signed, a concept that
waits for its parts, ready, on the bench, on sale, sold) is worked out by `standingOf` and never saved, so it cannot
be wrong.

### Rules worth knowing

- **Money** is in whole cents, and `book` in `money.ts` is the only way cash changes. Every payment has a kind,
  and the kinds of all periods add up to the cash. A price in the shop is in whole dollars.
- **One year for each project.** `project.year` is the year the phone is drawn for. Its cost, its buyers, its
  rivals and its reviewers are of that year, also when the launch falls after New Year. `yearToday` is the year
  of the catalogue: it stops at `LAST_YEAR`, while the calendar runs on.
- **Today** is `shelvesToday(business)`. A new phone of this year begins with it, `develop` moves the phone to it, and
  `bringUp` does so for a phone that waited in a drawer, when the player asks. It never moves by itself. `waitsFor`
  names the parts a concept still lacks. On the day the last one comes, `advance` reports `ready`.
- **The day in the shops** is `shopsOn(year, business)`: which rivals stand there, and who was first. It stops on
  31 December of the project's year. Forecast, launch and review ask the same day, or the result would leave the range.
- **News** (`business/news/`) is worked out from the calendar and not saved, so nothing is told twice, whatever is
  reloaded. `advance` reports a card of `arrivals` for the garage's list, those of a few days together, and about three
  times a year a `first`, which stops the clock. `cardsSoFar` and `newSoFar` list the year up to today, and
  `newsOf(year)` is the page of 1 January: what buyers now expect and what parts now cost.
- **Level.** `levelIn(year)` is the cost of the middle phone over that of 2007. Start money, pay and every bill
  grow with it, so that the first launch is as large a bet in any year. Pay, tools and tests follow a flatter line of
  their own (`billsIn` in `level.ts`), as what is left on a phone does not grow with its parts.
- **Luck** (`luck.ts`) follows from the company, the phone and the question. Going back to a copy meets the same
  luck.
- **Two things are unknown before a launch,** and every range is made of them: how many bugs still hide, and what
  buyers will say about the phone beside the reviewers (`word`). How far the word can go is `unsureOf` in
  `price/unsure.ts`. Test rounds narrow the first, asking buyers the second. What really happens lies inside the
  range, as the new phones of rivals are counted in from the start. Only a doubt about the box can leave it, and it is
  kept on the product as `hurt`. A test holds that.
- **Two prices.** `fairFor` is what the reviewers go by. `worthOf` in `price/worth.ts` is what the buyers would really
  pay: it moves with their word, with a strong point, and with a better phone beside it. `buyingShare` in
  `price/temper.ts` is the one place where a price becomes buyers, for the forecast and for the launch, and has the
  temper of each group. Everyday buyers are the measure, and the tables of section 8 are theirs.
- **The first plain phone** of a company is spared three things: `worthOf` never lies below the fair price,
  `newcomersFor` is empty, and `monthlyOf` is the garage alone. That is the kindness for a beginner, and what keeps the
  worked launch to the cent.
- **Rivals** (`rivalry.ts`) come out on their days. `newcomersFor` lists those that a sale meets, and `paceOf` what they
  leave of each week. It is saved on the product as `pace`, and `wantedIn` reads it. `heardOf` is what people know
  already, two months ahead: a maker and a day, never the phone.
- **Seen before** (`seenBefore.ts`) compares a phone with those that the same people had from the company in two years.
  A `Job` holds `designs` for that.
- **The monthly figure** is `monthlyOf` in `crew.ts`, and nothing else is taken by the month but interest.
- **The fair price** is what a group pays for a Fit, but never more than phones as good as this one sell for,
  whoever buys them (`aislePrice`). It never depends on what the phone cost. Without that rule a plain phone that
  happens to suit an office would have sold for four times its cost.
- **Reach** (`market.ts`) is the share of the shops, the campaign and the fans. Six things keep it honest: days late
  cost room in the shops (`lateShare`), the share goes by the year of today, fans look for a phone about every nine months and
  never within half a year, buyers of an older phone of yours are not there for the new one, whoever has seen the
  phone before walks past, and nobody reaches more than two in five of a group. Take one away and `balance.test.ts`
  or `hard.test.ts` finds the trick it was there for.
- **Promised money.** The campaign of an order is paid later, so `spendable` leaves it out until then.
- **Whole phones.** A week sells whole phones, and what comes back or has to be mended is counted on everything
  sold so far, less what was counted before. So the end is right to the last phone and the last cent.

The worked launch of the design is a test (`worked.test.ts`), played through the same functions as the game.
`balance.test.ts` tries the tricks that would spoil the game, and `player.test.ts` presses every button in any
order and plays a company to 2031. `hard.test.ts` says how hard the game is: three players (`testing/players.ts`,
`testing/thoughtful.ts`) go through years with only what the screens show, and their losses and their growth have to
stay within bounds.

### The prototype

`work/troubles/` has one entry for each kind of trouble: how the phone stands on paper, by how much the real one slips,
its sentence, and what is worth trying. `troubleOf` takes the worst, but not the kind of the last phone
(`business.trouble`) while another is nearly as bad, and keeps only ways that really cure it and bring nothing else.
Once it is answered the project remembers it (`project.trouble`), and `TOLD` in `work/faults.ts` and `bugs/index.ts`
leaves out what would tell the same story again. A new kind needs its entry, its words in
`ui/project/work/prototypeWords.ts`, and its view and place in `troublePlaces.ts`. The type check points at them.

### Changing the balance

Prices of 2007 stand in `level.ts`, points of the score in `points.ts`, reach in `market.ts`, the weekly curve and
the cost of returns in `sale/week.ts`, bugs in `work/bugCount.ts`, the monthly figure in `crew.ts`, the tempers of the
groups in `price/temper.ts`. Change one there and run
`npx vitest run src/business`: the tests say whether the worked launch still holds, whether a first launch still
earns in every year, and whether a trick has begun to pay.

## Time and the garage

**The clock** is `app/clock.ts`. The garage winds it with `useClock`, and nobody else does. A day passes when five
things hold: the player wants it to (`running` in the store), `waitingFor` names nothing, no dialog lies over the
game (`useCovered` in `app/overlay.ts`), the page is in sight, and the garage is on the screen. A day is one timer
that begins anew whenever the clock is wound, so nothing is ever caught up with.

- `running` is what the player wants, not whether days pass. What asks a question holds the clock by itself, and once
  it is answered the days go on as before. Whoever leaves the garage for anything else finds the clock paused
  (`stopWhenLeaving`).
- Some things stop it without asking anything: a phone that is sold out, a bank that steps in, whether on a day or with
  an order, and the end of the last sale while nothing is being built. `passDay` and the decisions pause there, whatever
  else waits on the same day.
- The news opens by itself a moment after the clock has stopped. Everything else waits for the large button.

**The next step.** `nextStep` in `ui/home/garage/next.ts` says the one thing to do next. The large button, the word of
welcome after a break and the tests read it there, and `wordsFor` in `words.ts` writes it. A new thing that can wait
for the player gets a case in both, and the type check points at them.

**Cards on the wall** are worked out by `goingOn` (`going.ts`) from the company and the calendar, never from what a day
returned. So a reload shows the same wall, and nothing has to be saved or taken down. The calendar behind the date is
`comingUp` (`coming.ts`), which knows what is agreed, and the day on which a rival brings something out. It never says
what that is, or which parts will arrive in the shops.

**The bench.** `onTheBench` chooses the phone under the lamp, and `useWorkbench` shows it. While a phone is in
development `progressOf(job).shows` says how far it is, and `model.built` on the 3D phone (`three/phone/built.ts`) leaves
out what is not in it yet. Bug tags, cartons, cards and labels are ordinary elements over the picture. `place.ts` says
where the bench, the shelf and the trolley are in the picture of the room, on any screen.

**The newsroom** (`ui/home/news/`) opens at whatever is `showing`, and otherwise lists the year so far. `fitted(phone, key)`
puts anything new into a phone and says where to look, so the picture and "what it means for you" both come from the part
itself. A new kind of part needs a line in `FITS` there, or in `seen` in `ui/home/years.ts` if it shows on the outside.
`fitted.test.ts` tries every headline.

**A stop** on the way to the shops is a component that takes `StopProps`, put together from the frame, the figures and the
answers in `ui/project/`. How to write one stands at the top of `ui/project/index.ts`. `ui/hands/index.ts` and
`ui/launch/index.ts` begin with what they offer to others in the same way.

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

## The app

The Android app is the same build in a window of its own (`capacitor.config.ts`, `android/`). Three things differ, and all
of them go through `src/app/device.ts`. `IN_APP` is known while building, so a web page carries none of it.

- **Turning.** `useUpright(free)` turns the picture upright, or lets it follow the hand while a game or the camera runs.
  The phone's own setting for turning does not matter.
- **Buzzing.** `buzz('crash')` for something that happens to a phone, and `buzzWith` for what goes along with a sound.
- **Back.** The app hears of the button itself and calls `pressBack()`. When nothing is open the game steps aside.

Saves stay in the storage of the page, which in an app nobody clears but the player. Its names still begin with
`tech-tycoon`, the old name of the game. They have to stay, or every company would be lost.

## The frame and the fingers

`app/Frame.tsx` measures the window and draws the whole game inside one element. On a phone that stays
upright this element is turned by a quarter, and on a large screen it is enlarged. The browser knows
nothing of this, so:

- Read fingers with `point(event)` and elements with `boxOf(element)` from `app/turn.ts`, never with
  `clientX` or `getBoundingClientRect`.
- Write `calc(100 * var(--vw))`, not `100vw`, and ask `useMedia` or `useAppSize`, not media queries,
  about room.
- Use `touch-action: var(--pan-y)` or `var(--pan-x)`: which way a finger scrolls turns as well.
- A screen that calls `useUpright()` is held upright: nobody is asked to turn, and nothing is drawn turned. The phone in
  the hand (`ui/hands/InHand.tsx`) is the only one. Its `Machine` draws upright too, and turns its picture for an app
  that `lies` when the player's phone does. An app reads `phone.w`, `phone.h` and `phone.lies` anew for each picture if
  it can lie. Any other may keep them from the start. Turning never makes a new machine.
- Dialogs go into `overlay()`, inside the frame. Whatever has to be answered first calls `switchOffBehind`, as the kit's
  `Dialog` does, and the clock of the company stands still until it is gone.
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
  One is made before every stock order, the second one of a phone as well, and after every launch. The last one from
  before an order stays, however many come after it: it is the way back when the money is gone. `keeper.secureWayBack`
  makes it, reads it back and sees that the next save still fits beside it. Without it nothing is ordered.
- `state/record.ts` writes a checksum and a short history with each record. The history tells whether one
  version grew out of another or both were changed; then the player is asked.
- `state/save.ts` reads anything back, however old or damaged: what is missing gets its usual value.
  `business/repair.ts` does the same for the company. It leaves out what makes no sense any more, and what the
  labels of a damaged ledger have lost goes to its first line, so they still add up to the cash.
- A phone whose sale is over is written as a row of values without their names (`business/pack.ts`), because a
  company keeps all of them. A new field of a product goes at the end of that row, as `day` did, and under a new `FORM` if the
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

1. Add a row to its file in `design/catalog/`: an id for ever, the year and the day it arrives, the price once it has
   been on sale for a year, and one sentence with a plus and a minus. Later prices follow from
   `catalog/prices.ts`. The sentence is read on the day the part arrives, so it cannot name what comes later: not
   "up to 240 W" when the best charger has 18.
2. The day is that of the first real phone with it, with a line in `docs/design/14-dates-of-parts.md`. If nothing real
   stands for it, choose a day in a quiet week. If it deserves the front page, add a row to
   `business/news/headlines.ts`, at most three a year, and say "first" only where it was.
3. `npm test` says what is wrong with it. No part may be better and cheaper than another of its time.
4. If one of the three classes should use it, add it to `design/templates/usual.ts`. Until its day the class falls
   back on the part before it.
5. A material needs its sample (above). A cooler needs a drawing in `ui/design/pictures/heat.tsx`, a radio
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
5. If there are days on which it offers nothing to choose, give it `open: { if, else }`. `if` says of a design whether
   the page is worth a tab, usually with `offers`. `else` names the neighbour that opens in its place when something
   points to it. A fact that still matters goes to that neighbour.

`ui/lab/quiet.test.tsx` walks through every bench at its simplest and its fullest, for phones of several years and of
days within them. It fails if a page has nothing to choose, or if a sentence names a part that is still to come, a
later year, "not yet" and the like, or more watts, hertz or gigabytes than anybody sells. A technology that has a
common word of its own ("notch", "5G") also needs a row in `FIRST` there.

The ready-made answers of the simple depth are in `design/templates/presets/`.

**A year**

1. Raise `LAST_YEAR` in `design/years.ts`. Opening day and the door to other years follow it.
2. Give it colours in `design/templates/looks.ts` and its headline in `ui/home/years.ts`, with the parts that the
   sentence speaks of: until they are out, last year's sentence stays. These two have a row for every year.
3. Add the parts that arrive, and to `design/templates/usual.ts` whatever the three classes change to. Everything
   that moves in lines (`design/engineering/typical.ts`, prices, wishes of buyers) keeps its last value until it is
   told more.
4. Give each part its day (see "A part"), and the year about three headlines. The new version of Selwick comes by
   itself on the first Tuesday of September.
5. Add rivals in `design/ready/`, each aimed at buyers who like it and no earlier than its newest part. A phone stays on
   sale for three years from its day, and two makers have to be on sale on every single day.
6. Run the tests. They try every year; a few name the last one.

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
