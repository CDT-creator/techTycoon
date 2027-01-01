# Tech Dynasty

A game about designing technology products. You start in a garage in 2007, design phones in real-time
3D, and in time grow a company. Every choice costs something: space, heat, weight, hours of use or
money. Every brand, phone and person in it is invented.

It is made for a phone held sideways, as an Android app, and also runs in a browser on a computer. There are no
adverts and nothing to buy inside. Until 2027 it was called "Tech Tycoon", and the places where it keeps its saves
still are: another name there would lose every company.

The whole plan is in [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md), with a list at its end of what has changed
since it was approved. How the code is put together is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Where it stands

The game is built in eight steps, and this is step 2: **one launch**. You open a company on 1 January of
any year from 2007 to 2026, design a phone, take it through development, price it, order it, launch it and
sell it until its shelf life is over. The page it closes with is honest to the cent.

What is there:

- The opening: your name, your company, its logo and its colour, and the year in which you open.
- The garage: your money, the date with a clock that you wind, your fans, and what is going on. The phone in
  development grows on the bench, from a bare frame to a phone beside its box. One button always says what
  comes next.
- A clock: a day takes two seconds, or a half or a quarter of that. It stands still whenever something asks
  for you, and never runs while you are away.
- A new phone of today, from the entry, middle or top class, from a grey blank, from one of your own phones
  or from a finished design. Behind a small door you draw a concept of any other year. It waits on the shelf
  until the last of its parts goes on sale.
- Parts, systems and rival phones that arrive on the day they really came. Small arrivals are cards on the
  wall, a real first stops the clock with a front page, and 1 January says what buyers now expect.
- The phone lab with nine benches for the shape, body, screen, cameras, chip, battery, features, system and
  looks, and the figures that answer every change. Rest a finger on a choice to see what it would do before
  you make it.
- The pre-flight sheet: how well the phone suits its buyers, what is wrong with it and how to mend it, what
  it costs, and a line to sign on.
- The way to the shops in five stops: the prototype, the test lab, the factory sample, the price and the
  launch plan. Each asks one question that comes from your own design.
- Your phone in your hand: switched on, played with, dropped, drowned and bent, before anybody buys it.
- Launch day with four reviewers who say why, then the sales week by week, a second order, and the lesson.
- The box: its shape, paper, print, contents and claims, and a film of somebody opening it.
- A comparison with your other phones and those of invented rivals.
- Five places for companies, each with three automatic copies and three that you name.
- Seven tunes, made in code like every other sound.
- A first Android app: full screen, with real buzzing, and a picture that turns by itself.

What is not there yet:

- The company. No staff, research, patches, price cuts, events, contracts or awards. Home is one garage.
- Rivals that act. Their phones arrive and stay in the shops, but nobody answers yours.
- Processors of your own.

## What comes next

| Step                      | What you can then play                                                                           |
| ------------------------- | ------------------------------------------------------------------------------------------------ |
| 1 The phone lab, sideways | Design a phone of any year and read its sheet                                                    |
| **2 One launch**          | The clock, money, development, the price, the stock order, launch day and the sales of one phone |
| 3 One year                | 2007 to 2009: several phones in a row, contract work, and surviving a flop                       |
| 4 Research and people     | A company that grows over ten years                                                              |
| 5 A world that moves      | Rivals that answer, events, and the years up to 2030                                             |
| 6 Awards and sound        | The yearly awards night and three eras of music                                                  |
| 7 Own processors          | Design the chip as well                                                                          |
| 8 Release                 | Balance, and the app in the Play Store                                                           |

## Run it

You need Node 22 or newer, and Node 24 for the Android app.

```sh
npm install
npm run dev
```

Open the address it prints. To try it on a phone in the same network, run `npm run dev -- --host` and
open the second address there. Hold the phone sideways. If its screen stays upright, the game offers
to draw itself turned.

The game saves in the browser as you go. "Save code" in the list of companies, behind the sign on the
garage wall, moves a company to another device.

## The Android app

The app is the same game in a window of its own, made with [Capacitor](https://capacitorjs.com). You need Node 24 and
Android Studio, which brings Java and the Android SDK. Give its folder to Gradle once, in `android/local.properties`:
Android Studio writes that file by itself the first time it opens the project.

```sh
npm install
npm run android:test     # the game with dev mode, put into the app
npm run android:open     # opens Android Studio; press the green arrow there, with a phone on the cable
```

Without Android Studio, `cd android` and `./gradlew assembleDebug` make `app/build/outputs/apk/debug/app-debug.apk`.

There are two apps, and both may be on one phone.

|             | Test app                                     | App for the shop                             |
| ----------- | -------------------------------------------- | -------------------------------------------- |
| Called      | Dynasty Test                                 | Tech Dynasty                                 |
| ID          | `com.cdtstudios.techdynasty.test`            | `com.cdtstudios.techdynasty`                 |
| Dev mode    | yes                                          | no, and Gradle refuses to build it with it   |
| Put in by   | `npm run android:test`                       | `npm run android:shop`                       |
| Signed with | `android/app/test.keystore`, which is public | a key that only the maker's own computer has |

For the shop: `npm run android:shop`, then in Android Studio "Build", "Generate Signed App Bundle". **The key it asks for
never goes into this repository, or to anybody.** Whoever loses it has to ask Google for a new one. Each upload needs a
higher `version` in `package.json`. 1.2.3 becomes the number 10203.

- What only the app can do is in `src/app/native.ts` and `DevicePlugin.java`: turning the picture, buzzing, the back
  gesture. `device()` in `src/app/device.ts` is null on a web page, and nothing of it is packed there.
- The icon is drawn by `node scripts/icon/draw.mjs`.
- `android/app/src/main/assets/public` is a copy that `cap sync` makes. Change the game in `src/`.

## Check it

```sh
npm run typecheck
npm run lint
npm test            # the rules, prices, saves and other logic
npm run test:e2e    # the game itself, played by touch in a browser
```

The browser tests build the game first and take about three minutes. They need Chromium once:
`npx playwright install chromium`, or give the path of your own in `CHROMIUM_PATH`.

## Build it

```sh
npm run build          # for the shops, into dist/, and looks that no dev mode is in it
npm run check:shop     # only that look, at the dist/ there is
npm run preview        # look at that build
npm run build:preview  # one HTML file with everything in it, dev mode too, in dist-single/
```

## Dev mode

For whoever makes the game, to test any of it quickly. "Dev mode" stands at the end of the settings while
developing (`npm run dev`) and in the file of `npm run build:preview`. The first time it offers to copy your
company to a free place, with "(Dev)" after its name. It works on such a copy and never on a real company.
While one is open, a small striped key hangs at the top of the screen and opens the panel; push it aside
where it is in the way.

- **Time**: skip days, go to any stop, to launch evening, to the first or last week of a sale, or to a date.
  Every day is played by the rules, and a copy is kept before each jump.
- **Money, parts**: cash, fans, and every part on the shelves whatever the year.
- **Luck**: a trouble with the prototype, a number of hidden bugs, a fault of the factory, a lie that is found
  out, a review score. What the rules do not allow is refused, with the reason.
- **Look inside**: the figures the game does not tell, how fast it draws, and all of it as text for a report.

None of it is in a build for the shops. `src/ui/dev/index.tsx` loads it behind a condition that Vite writes
as `false` there, so it is never packed, and `npm run build` ends with `src/ui/dev/check-shop.mjs`, which
searches the finished files for a marker and fails if it finds one. A company that came from dev mode still
opens in the shops' version and is shown there as "Test company": `isTest` in `src/state/dev.ts` says so, and
whatever ranks companies one day has to ask it.

`PORT=5173 npm run test:e2e -- dev` tries dev mode in the game that `npm run dev` is serving. Against the
build for the shops the same file looks that there is none.
