# Hold it: testing your own phone

28 December 2026. The idea is the player's (you): "you can test the phone, you can turn it on, play a game or open apps, maybe test your own OS on it if you have one, test your apps and test performance... there will be apps to test battery life, performance, you can test yourself IP ratings". How it works is ours (mine). It belongs to the test lab, the second stop of development, so it is built in step 2.

## Why it matters

Until now the player reads that a phone is slow, dim or hot. Here they **feel** it. A phone of 2007 is coarse, small and a little late; one of 2024 is sharp and smooth. Nothing is acted: what the screen does follows from the very parts that were chosen.

## Two rooms of the test lab

**1. In your hand.** The player holds their real phone sideways, so the phone they designed lies sideways too and fills the screen: its own borders, corners, cutout, buttons and colour around the edge, its own screen in the middle, and it works by touch.

| What is shown | Follows from |
|---|---|
| sharpness, down to visible dots | resolution and size |
| how smoothly things move, and how late they answer | chip, refresh rate, memory |
| colours, black, reflections of the room | panel, brightness, glass |
| how long an app takes to open, and whether it is still there when you come back | storage, memory |
| warmth creeping in at the edge, and the slowing down after it | cooling, watts |
| sound from one side, two or four | speakers |
| how it is opened: the ribbon, a code, a finger, a face | unlocking |

Things to do on it, each half a minute at most and each left at any moment:

- **Switch it on:** Selwick's version of the year, its lock screen with the ribbon to pull, a home page with a few apps. A system of your own takes its place when the game has one, and so will your own apps.
- **A game** of its own, small and good enough to want another go. It runs as fast as this phone can, and slows when this phone gets hot.
- **The measuring app:** one core, all cores, pictures, and what is left of them after half an hour, beside the two rivals on sale.
- **A day in a minute:** calls, maps, a film, and the battery going down hour by hour until it stops.
- **The camera:** the harbour by day and by night through this phone's lenses.
- **A song,** through this phone's speakers.

**2. On the rig.** Prototypes are broken here, one for every test, and each costs money.

| Test | You choose | You learn |
|---|---|---|
| Water | how deep and how long | whether it really keeps out what its rating says, and where it gets in |
| Drop | height, and which side down | the height it survives, and what goes first |
| Bend | how hard | when thin becomes too thin |
| Heat and cold | a car in July, a ski lift in January | screen, battery and glue at their limits |
| Keys and plug | how many thousand times | what wears out |

The player turns the dial and lets go; the 3D phone falls, sinks or bends, with its own weak place giving way first.

## What it is good for

- **You find bugs yourself.** While the lab does its round there is time for **four** tests of your own. Each looks at one side of the phone and finds a hidden bug there, if there is one: play the game to find what freezes when it is warm, sink it to find the bad seal. What is found is mended before the launch, two at most for each round. Which four is the question, and the design says where to look: whatever is new, thin, hot or fancy. Whoever skips it loses nothing against the plan.
- **What you have proved, you may print.** "Survives a fall from 1.5 metres" on the box and in the advertisements, if you saw it happen. Reviewers do the same test and say so. You may also print what you have not proved, or what you know to be untrue, and see how long it lasts: `17-claims-and-creators.md`. (you)
- **Later,** from the garage, any phone of yours can be taken into the hand again, and a rival's too when it has been bought.

## How it became (mine)

- **The held phone** (`src/ui/hands/hold`) is one honest model, `feelOf(design)`: pictures a second, delay, opening times, colours, black and heat from the parts that were chosen. The middle phone of 2007 draws 22 pictures a second and answers after 186 ms, that of 2026 draws 120 and answers after 25. Slowness is acted: between two of its pictures nothing is drawn at all.
- **While a game runs, a second is as long as 24 seconds** for the heat, and the figure beside the phone says so.
- **The game is "Buttonhole":** one thread, too many buttons. The needle has to go through a hole, the ribbon follows.
- **Every bug belongs to exactly one of the eleven tests** (`src/business/trials/sides.ts`). Marks beside each test say where more can go wrong in this phone. Four tests find about one and a half bugs in a round. A second round in the lab is still worth its days.
- **What is found is mended at once,** also in a phone that is rushed out.
- **A prototype for the rig** costs $4,000 in 2007 and grows with the level. The rig stays open until the order, for the sake of the box, but finds bugs only while the lab works.
- **A corner is the worst side to fall on.** It breaks at exactly the height that the lab writes down.

## Not here

No scores for skill: a player who loses the game still learns how the phone runs. Nothing needs sound, speed of fingers or both hands. All of it can be skipped.

## After playing it (you, 29 December 2026)

"I would like them a bit more hands on, a bit cooler than how it is currently, and it's strange using a phone when the in-game phone is sideways and so is my phone, so can we make it portrait for both?" To do next, not built yet:

- **Upright, both of them.** "Pick it up" asks the player to turn their real phone upright. The designed phone then stands upright and fills the glass. Putting it down goes back to sideways. Only this screen may be upright; the "turn your phone" page stays away while it is open. For a screen that will not turn, and on a computer, the phone stands upright in the middle.
- Lock screen, home page and all six apps are laid out afresh for an upright screen. The game and films may still lie down, by turning the phone, as on a real one.
- **More with the hands:** throw it, dunk it by dragging it under and holding it there, bend it with two thumbs, press the keys until they wear out, type a message, take a call, plug it in, let it get hot in the hand (the real phone buzzes where it may). Tests are done by doing them, not by setting a dial.
- What the tests are for is said in words on every card, instead of yellow dots.
- **NFC and the wallet in the phone** as something to hold against a till, once it is invented (`15-inventions.md`).
