# Tech Tycoon

A game about designing technology products. You start in a garage in 2007, design phones in real-time
3D, and in time grow a company. Every choice costs something: space, heat, weight, hours of use or
money. Every brand, phone and person in it is invented.

It is made for a phone held sideways, and also runs in a browser on a computer. There are no adverts
and nothing to buy inside. "Tech Tycoon" is a working title.

The whole plan is in [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md), with a list at its end of what has changed
since it was approved. How the code is put together is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Where it stands

The game is built in eight steps, and this is step 1: **the phone lab**. You can design a phone of
any year from 2007 to 2026, read its sheet and sign it. You cannot sell it yet.

What is there:

- The opening: your name, your company, its logo and its colour.
- A new phone from the entry, middle or top class of a year, from a grey blank, from one of your own
  phones, or from one of nineteen finished designs.
- Nine benches for the shape, body, screen, cameras, chip, battery, features, system and looks. The
  figures beside the phone answer every change: hours of use, weight, thickness, heat, speed held,
  space and cost. Rest a finger on a choice to see what it would do before you make it.
- A band under each dial that shows where this year's phones, the leading rival and the last phone you
  signed stand.
- Three depths for each bench: ready-made answers, every choice, or the fine figures as well.
- The pre-flight sheet: how well the phone suits its buyers, what is wrong with it and how to mend
  it, what it costs and where the money goes, every part, and a line to sign on.
- The box: its shape, paper, print and contents, and a film of somebody opening it.
- A page for each phone, and a comparison with your other phones and those of six invented rivals.
- Five places for companies, each with three automatic copies and three that you name.
- Seven tunes, made in code like every other sound.

What is not there yet:

- Time and money. No clock, development, prices, launch, reviews or sales. A signed phone waits.
- The company. No staff, research, rivals that act, events, contracts or awards. Home is one garage.
- What a box does beyond looking good: freight, breakage and what reviewers make of it.
- Processors of your own.
- The Android app. For now the game is a web page.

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
| 8 Release                 | Balance, and the Android app                                                                     |

## Run it

You need Node 22 or newer.

```sh
npm install
npm run dev
```

Open the address it prints. To try it on a phone in the same network, run `npm run dev -- --host` and
open the second address there. Hold the phone sideways. If its screen stays upright, the game offers
to draw itself turned.

The game saves in the browser as you go. "Save code" in the list of companies, behind the sign on the
garage wall, moves a company to another device.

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
npm run build          # into dist/
npm run preview        # look at that build
npm run build:preview  # one HTML file with everything in it, in dist-single/
```
