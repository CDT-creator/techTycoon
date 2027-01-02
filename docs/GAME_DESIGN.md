# Tech Dynasty: game design

Its name is **Tech Dynasty** (yours, 1 January 2027), and in the Play Store "Tech Dynasty: Phone Tycoon". Before it was "Tech Tycoon". Before the launch the name still needs a look at a trademark register.

This is the plan for the game: what you do in it, how it answers you, and the order to build it in. It replaces the earlier design note. The working papers behind it, with fuller detail, are in `docs/design/`.

**Which page counts.** Sections 1 to 14 are the plan as it was first approved, and papers 01 to 12 are their detail. Much has been agreed since. Where two pages differ, the newer one counts, in this order:

1. `docs/design/30-the-list.md`, which you checked on 2 January 2027.
2. Papers 13 to 31, each on one subject. `24-updates.md` says what comes in which version.
3. Section 15 here, which lists every change to the approved text.
4. Sections 1 to 14, and papers 01 to 12.

## Contents

1. [At a glance](#1-at-a-glance)
2. [The core loop and the first 30 minutes](#2-the-core-loop-and-the-first-30-minutes)
3. [The screens and the office](#3-the-screens-and-the-office)
4. [Creating a phone](#4-creating-a-phone)
5. [Packaging: the packing line](#5-packaging-the-packing-line)
6. [Processors and parts](#6-processors-and-parts)
7. [From locked design to launch day](#7-from-locked-design-to-launch-day)
8. [How scores and sales are worked out](#8-how-scores-and-sales-are-worked-out)
9. [After launch: the control room](#9-after-launch-the-control-room)
10. [Research, staff and office](#10-research-staff-and-office)
11. [Buyers, rivals and contracts](#11-buyers-rivals-and-contracts)
12. [Events, awards, look and sound](#12-events-awards-look-and-sound)
13. [What comes later](#13-what-comes-later)
14. [The first version](#14-the-first-version)
15. [Changes since it was approved](#15-changes-since-it-was-approved)

## 1. At a glance

### The game in five lines

1. You start in a garage on 1 January 2007 with $2,500,000 and grow a technology company until about 2030.
2. You design every phone in real-time 3D, where space, heat, power, weight and cost compete. In time you design the processor inside it too.
3. Each product is developed, tested, priced, boxed, ordered and launched. Four reviewers then say why it scored as it did.
4. Launch is the middle: you patch, re-price, re-order and retire the product, while rivals answer.
5. It is played sideways on a phone and bought once, with no ads and nothing to buy inside.

### The seven pillars

| Pillar | What it means | Sections |
|---|---|---|
| 1 The making is the magic | The product is the hero and every option answers on it | 4, 5, 6 |
| 2 Every choice pushes back | Space, heat, power, weight and cost compete; buyers want different things | 4, 8 |
| 3 Reasons everywhere | Every score says why; every spend shows a forecast before and a result after | 7, 8 |
| 4 Launch is the middle, not the end | Stock, bugs, updates, price moves, support and goodbye | 9 |
| 5 One connected company | Your parts sit in your devices; keep a part to yourself or sell it to rivals | 6 |
| 6 A world that moves | Rivals with a plan, technology on real dates, events that ask a question, a yearly awards night | 10, 11, 12 |
| 7 Fair by design | No ads, no purchases, a word under every icon, a real pause, several save slots | 3, 14 |

### Your six answers

These are the recommended answers to the six questions you were asked. The design goes ahead with them; every one can still be changed.

| Question | The answer used here |
|---|---|
| 1 How is the phone held? | Sideways: product on one side, controls on the other |
| 2 What is it built with? | Web technology, like the prototype; an Android app first, Steam later |
| 3 Which years? | 2007 to about 2030, parts arriving in their real years; a 1980 start later |
| 4 Which products? | Two types: smartphones and your own processors |
| 5 How is it paid for? | Pay once. No ads and no in-game purchases, ever. Free while it is being built |
| 6 How does it look? | Deep coloured stages, a mood for each section, our own style; the opening you like stays |

### The marks

| Mark | Meaning |
|---|---|
| (review) | an idea or fact from your review of the seven games |
| (you) | something you said you love or want |
| (mine) | the designer's own suggestion |
| (study) | from the separate study of Console Tycoon |
| **First** | in the first version |
| **Later** | added afterwards |

A mark covers its bullet or row, or a whole section when set under its heading. Everything is **First** unless marked **Later**. "The benchmark" is Devices Tycoon, your favourite. The studied games are sources only: every brand in our game is invented. "Canon" numbers are the fixed figures of the economy plan; the rest can still be tuned.

### What you asked for and where it is

| You love or want | Section | When |
|---|---|---|
| The prototype's opening | 2, 12 | First |
| Beautiful, detailed creation menus with lots of options | 4 | First |
| Realism | 4, 10 | First |
| Customising everything about packaging | 5 | First |
| Your own processors | 6 | First |
| Rivals buying your chips | 6 | First |
| RAM, other parts, graphics cards, buying rivals' parts | 13 | Later |
| Your own operating system (first a licensed one) | 9, 13 | Later |
| Your own software | 13 | Later |
| Many product types (TVs, scooters) | 13 | Later |
| "Your devices", apps going out of date, bugs | 9 | First |
| Plenty to do after launch | 9 | First |
| Looking back at your products | 3, 9 | First |
| Analysis reports | 9 | First |
| Reviews that say why | 8 | First |
| A screen comparing your device with competitors | 11 | First |
| Competitors releasing products | 11 | First |
| Contracts: work for others, deals for your product, a list | 11 | First; two deals Later |
| Lots of research, on a more graphical screen | 10 | First |
| Levelling up the company: staff and offices | 10 | First |
| Levelling up the company: factories | 13 | Later |
| The awards ceremony | 12 | First |
| Good music | 12 | First |
| Helping after natural disasters | 12 | First |
| The "welcome back" message | 3 | First |
| Cooler presentations (first a launch-day reveal) | 7, 13 | First, then Later |
| Buying companies, so that it changes the game | 13 | Later |
| Stores in other countries that do much more | 13 | Later |
| Originality, real trade-offs, no hidden purchases | all | First |

## 2. The core loop and the first 30 minutes

Numbers are canon unless marked (mine).

### The core loop

One product goes round this loop, about twice in an early year.

| Step | You decide | What pushes back |
|---|---|---|
| 1 Read the market | the buyer group | groups shift; rivals aim too (review) |
| 2 Research | which cards | points come only from work and launches (mine) |
| 3 Design | parts, shape, looks | space, heat, power, weight and cost compete (review) |
| 4 Develop | answers to questions your design raises | days against bugs (review) |
| 5 Test | ship, or test again | a round costs days and money, but lifts Reliability (mine) |
| 6 Price and box | the price, the box | 10% above the fair price costs 0.6 of score; a richer box raises unit cost (review) |
| 7 Order stock | units, campaign | spare phones clear at 40% of unit cost; too few lose sales (mine) |
| 8 Launch | nothing: four reviews give reasons | the score sets demand, returns and fans (you) |
| 9 Look after it | patch, price cut, re-order | a patch borrows an engineer; a cut costs fans (you) |
| 10 Retire, learn | when to clear stock | cash now against a last tail of sales (you) |

**The clock**

- One game day takes 2 real seconds at normal speed; a year about 12 minutes. Pause, 2x and 4x are free.
- Every full-screen editor, question and notice stops the clock, and menus link to each other: thinking and browsing cost no days. (review)
- Sales run in weeks, pay and rent in months, on the real calendar.
- The clock never runs longer than about 40 real seconds without a decision. (mine)

**A year** is about half an hour of play early on: 12 minutes of clock, the rest in decisions (mine). It holds the awards night in January, two launches, three to five events and the award nominees in December.

**Five growth stages** (garage, workshop, company, corporation, giant) say what arrives when (section 13). They are separate from the six office levels you rent (section 10).

### The first 30 minutes

The numbers are the worked launch of section 8. Each step ends with what it teaches.

1. **Minute 0: the opening, kept as it is.** A 3D phone shows "Designed by" and your name, then the company name, logo and colour (you). *The product is 3D, and yours.*
2. **Minute 2: the garage, 1 January 2007.** You have $2,500,000, 0 fans and 20 research points. Northline, the network operator, offers a job: a 3G phone under its own name, 8 hours of use, unit cost at most $75, in 28 days, for $8,000 on signing and $30,000 on delivery. No stock and no review, but a month not spent on your own phone (you; figures mine). *Contract work is the safety net.*
3. **Minute 3: your first pick.** The third of your three starting employees is yours to choose from three candidates at $8,000 a month: faster development, more bugs found or better looks (mine). Northline's advance pays the hiring fee. The garage's four seats are now full. *People differ in strength, not price.*
4. **Minute 4: Northline's phone.** 3G drains the battery, so there are three answers: a bigger battery (thicker, heavier), the Daylight LCD (dull colours) or the Minnow 1 chip (slow). The consequence strip answers each tap (mine). *One target, several answers, each with a cost.*
5. **Minute 6: 28 days of work** in 56 seconds, with one stop: 20 points buy one of two small research cards (mine). *Speed buttons; research is a choice.*
6. **Minute 8: delivered, 30 January.** January's $30,000 goes out and Northline's comes in: cash is $2,500,000 again, with 22 new research points (mine). *Monthly costs; what a job pays.*
7. **Minute 9: Model One, your first own phone,** from a 2007 class template in about 5 minutes: unit cost $120, for Everyday buyers. The market band on the camera dial reads "entry class", and the pre-flight sheet says so (review). *Where the design stands before money is spent.*
8. **Minute 14: 60 days of development** from 1 February, with five stops (section 7). The test lab predicts 6.6 to 7.6. The fair price is $240, and you receive $192 a phone. The forecast reads 10,560 to 14,880 phones; the order is 14,000 for $1,680,000, on the hopeful side, and cash falls to $630,000. *Every spend shows a forecast first; the order is the real bet.*
9. **Minute 21: launch day, 2 April 2007.** Four reviews, each linked to its cure (you): Fit 2.4 of 4 (a fixed-focus camera), Value 3.0 of 3, Reliability 1.2 of 2 (four bugs after one test round), Design 0.5 of 1 (plain box, nothing new). Total 7.1. *Why, in four sentences.*
10. **Minute 23: week 1.** 2,022 sold, $388,224 received, and 50 research points from the project and its launch. *The score drives sales.*
11. **Minute 24: the first after-launch decision.** Patch now, while few bugs are known, or later, when it helps fewer buyers (you)? *Launch is the middle.*
12. **Minute 26: the first rival launch.** A card sets a new Castellan phone beside Model One. Compare the two, or take the rival apart for 10 research points (you; mine). *The world moves without you.*

By minute 30 the second design is open. At week 16 Model One's page closes: 12,480 of 14,000 sold, profit $498,449, cash $2,848,449, 1,161 new fans. The hopeful order left 1,520 phones to clear: the last lesson.

## 3. The screens and the office

No screen has a shop button. (you)

### The home screen is your office

The home screen is the company itself, live in 3D, seen from the front like a stage with the front wall taken away. It grows through six office levels (section 10). (mine)

- **Workbench.** In the middle, the product in development comes together as stages finish: frame, board and battery, screen and cameras, the back in your colour, then its box. Each known bug is a teal tag that people come and remove. A tag reads "Model Two, testing, 12 days left". (mine)
- **Rooms by trade.** One room and one colour each, used for that trade's people, bars and report lines everywhere: Design coral, Engineering amber, Software violet, Testing teal, Research blue, Business green. Software and Business get staff of their own **Later**. (mine)
- **Shelves.** Every released product stands there as the model you designed, with box, year and score, beside the trophies and your logo. (review, you)

### How the sideways screen is arranged

- **Top bar:** Money, the date with Pause, 1x, 2x and 4x, Fans, Research points and Settings. Each figure opens its menu. (mine)
- **Dock:** six buttons in a column on the right edge, under the thumb, each an icon with a word. A setting mirrors the screen for left-handed players. (mine)
- **Now list**, left edge: one card per project and per product on sale, with days left, or the week's sales, stock and open bugs. A count on a dock button always has its reason here in words. (review)

| Dock button | What it opens |
|---|---|
| Create | new phone; new processor, locked with its reason until researched |
| Products | the product shelf; a control room for each product; analysis reports; your chips and their buyers |
| Research | the research map, technology by year, taking a rival product apart |
| Team | people and what each does, hiring, who works on what |
| Market | buyer groups, rivals and their products, Compare, rankings, benchmark table, calendar, awards |
| Company | finances, the contracts desk, office levels, credit line, year report |

**Later** modules add their entries to the same six buttons.

### Moving between menus

- The dock stays put, so one tap swaps Research for Market. Only editors fold it into a "Menus" tab, to give the product room. (mine)
- Every name is a link: a review line saying "runs hot" opens that design's heat figures; a rival phone opens Compare beside yours. "Back" retraces your steps. (review)

### The "welcome back" recap

Opening a save after a break starts paused, with a card from the diary the prototype already keeps (you):

- **Where you are:** date, cash, what is on the workbench.
- **What you did last:** "Model One finished its run: 7.1 from the reviewers, $498,449 profit."
- **What is waiting:** up to three links.

### The month-end statement

A month passes every minute, so the statement must not interrupt. It arrives as a card on the Now list: "January: pay and rent -$30,000". A tap opens the full page, every payment with a label. The clock stops only if cash would fall below zero; the card then offers the credit line (up to $1m at 1% a month) and contract work. (mine; labels rule from the review)

### Saves

Five slots, one company each. The game saves itself at the start of each game month, after each launch and when the app closes. Each slot keeps three autosaves and three saves you name, and nothing is overwritten or deleted without a question. The prototype's save code stays: one long word that moves a company to another phone. (study; numbers mine)

## 4. Creating a phone

You want menus that beat the benchmark's phone editor (you). That editor has 139 controls on 37 pages, half of them decoration at about $2 a step. Every dial starts at the bottom, a top phone takes about 400 taps, and only the unit cost reacts (review). Our **phone lab** has about 70 controls that open onto more than 400 named parts and options, each with a year, a price, a plus and a minus. Every one answers on the phone or in the consequence strip, and a full phone from a template takes under 60 inputs. Everything here is (mine) unless marked.

### From "new phone" to a locked design

The clock stops for the whole visit, and drafts save themselves.

1. **Choose a start.** *Last model* copies everything; carried-over parts cost less and bring fewer bugs, but reviewers note what has not moved. A *class template* (entry, middle or top class) is quick, sound and ordinary. *Blank* is full freedom and the most work.
2. **Aim at a buyer group** (section 11). The aim outlines that group's class on every dial. It is settled only on the price screen.
3. **Walk the stations** in any order. The phone fills at least 40% of the screen, turns and zooms. (review)
4. **Read the pre-flight sheet.** One page: the whole spec, the seven engineering scores beside the group's wishes, the tightest budget, the factory risk, and plain warnings, each with a one-tap fix. There is no review score yet.
5. **Lock the design** by signing the sheet. Development starts (section 7). Reopening costs days.

### The nine stations

Each station is a place in the lab with a mood of its own, and gains equipment as the office grows. A tenth, the packing line, opens during development (section 5). Counts are the prototype's catalogue in 2007, then in 2020.

| Station (budgets it draws on) | What you choose | How it shows | Trade-off |
|---|---|---|---|
| **Drawing board** (inside space, weight) | Width, height, thickness (4.5 to 20 mm), corners, edge profiles | the outline in a hand, for scale | a large body holds more battery and screen, but is heavy, and above 78 mm wide needs two hands |
| **Materials bench** (weight, space, heat, cost) | 7 frames and 5 backs, then 17 and 32 | light reacts to the surface | glass allows wireless charging but is heavy and breaks; metal is tough but blocks it |
| **Display bench** (power, thickness, cost) | Panel (3, then 13 kinds), resolution, refresh, brightness, glass, cutout, borders | on the phone's own screen: resolution is sharpness, panel is colour, refresh is motion | sharp, fast and bright each cost hours of use |
| **Optics bench** (space, thickness, cost) | One to five rear lenses (3 on sale, then 37), front camera, flash, bump | the screen becomes a viewfinder on a test scene | a large sensor is deep: a thicker body or a bump |
| **Core bench**, see-through (heat, power, space, cost) | Chip (3 on sale, then 8), memory, storage, modem, cooling (copper foil, then nine kinds up to a fan) | parts take real room; the chip glows with its heat | speed makes heat; cooling takes battery room |
| **Power bench** (space, weight, thickness) | Battery 500 to 10,000 mAh, charging (5 W, then to 120 W), wireless charging, port | the battery block grows; a clock shows minutes to full | big battery against thin and light; very fast charging ages the battery |
| **Features** (space, cost, days, fault risk) | Switches: unlock, water sealing, speakers, headphone socket, tap-to-pay, stylus | the main ones get a scene (a dunk tank, a pen writing) | each takes room and adds days and a little fault risk |
| **Software desk** (cost, engineers after launch) | The licensed Selwick system; a support promise of one to four years (section 9). Own system: **Later** (you) | the era's lock screen | a long promise wins Business buyers and books your engineers |
| **Brand desk** (a little cost) | 90 named colours and a free picker, finishes, back patterns, logo, wallpapers, name | straight on the phone; drag the logo | free play that feeds the Design part of the score |

Chips, lenses, panels and coolers are bought parts with fixed specs. To tune one, make it yourself (section 6). (you)

### The consequence strip

A strip of real units never leaves the screen (review: the benchmark shows only cost). For the 2020 middle template it reads: **13.1 hours of use, 175 g, 8.4 mm, 37 °C at the back (the chip slows above 43), speed held 100%, space 43 of 52 cm³, unit cost $235**. Unit cost is what one phone costs to make. Space is my addition.

- After every input the changed figures flash their difference: "+16 g".
- A figure turns red past its limit, names the cause and offers fixes.
- Tapping a figure opens its breakdown.

### The market band

Every dial carries a band on its track: zones for this year's entry, middle and top class, a pin for our last model and a pin for the rival leader (review). Tap it and a card answers: "Cinderblock Bunker leads with 8,000 mAh. Matching it: +$5, +66 g, a body of at least 10.3 mm, for 26 hours." Above the top class each step costs more and adds little Fit.

### Four kinds of control, three depths

- **Dials** for ordered values with a unit (mAh, mm, Hz). More helps one spec and spends a shared budget.
- **Families** for alternatives (panel, chip, lens): cards side by side, each with a plus and a minus. No card is best.
- **Features** are on or off: tiles that show their draw in cm³, dollars and days.
- **Looks** (colour, pattern, logo): free play, nearly free.

Each station has three depths (review). **Simple** offers three to five balanced preset cards: a whole phone in about 15 inputs. **Detailed**, the default, shows every spec. **Expert** adds fine numbers and full breakdowns. Nothing that moves the score is ever hidden.

### The "not yet" drawer

One kind of lock, kept out of the lists. Each station ends in a drawer of things you cannot use yet, each with its reason: "Vapour chamber: research card, 60 points and 15 days". No lock ever asks for real money or an advert. (review: the benchmark mixes three kinds of gate, two of them paid)

### Trade-offs you will feel

Changes to the 2020 middle template under the prototype's rules. Its prices will be re-tuned to the canon.

| Choice | You gain | You pay |
|---|---|---|
| Battery 4,000 to 5,000 mAh | 3.3 more hours | +16 g; the body cannot go below 8.2 mm |
| Refresh 60 to 120 Hz | smooth scrolling | 1.4 hours, +$3 |
| Tolvane Anvil 8, not Quillon Tern 70 | far more speed | +$50; the back reaches 44 °C and holds 90% of speed |
| Vapour chamber for that chip | 100% of speed at 40 °C | +$3, +6 g, room for 250 mAh less |
| 108 MP main lens | sharper photos | +$23; a 9.1 mm body, or a 3 mm bump that rocks on a table |
| Early 5G | first with it: Design and headlines | +$25, 1.2 hours; a year later 5G costs +$5 |

**Later:** version families. Design a lead model, then derive sister models by difference. Shared parts are cheaper, but sisters take each other's buyers. (review)

## 5. Packaging: the packing line

You want to customise everything about packaging (you). In the studied games the box never opens and no effect is stated (review). Ours is the tenth station of the phone lab, built on the prototype's 3D box studio. It opens with the factory sample on day 30 and can be reopened until the stock order is signed. Figures are (mine), re-tuned from the prototype's prices.

### The box strip

Five figures stay on screen.

- **Box cost:** per phone, freight included; part of unit cost.
- **Per pallet:** whole boxes that fit a 1,200 x 800 mm pallet stacked 1,500 mm high. Shipping a pallet costs $1,600.
- **Box points:** the box's 0.3 of the Design part: shelf look 0 to 0.15, unboxing 0 to 0.15.
- **Breakage:** the share of phones that arrive damaged. Each is a return: $144 lost on Model One.
- **Eco mark:** A to E, from recycled paper, plastic, size and a charger left out. From 2016 Students and Everyday buyers read it: A or B adds 0.05 box points, D or E takes off 0.05.

Model One's basic box is a 150 x 100 x 60 mm card sleeve with a pulp tray and a sticker seal ($1.00). It ships 1,600 a pallet ($1.00 each) and holds a 5 W charger ($2.00), a cable ($0.90) and a quick guide ($0.10): the canon $5. Box points 0.1 + 0.1, no breakage, eco mark C.

### What you choose

| Element | Options | Cost a phone | Real effect and trade-off |
|---|---|---|---|
| Structure | Sleeve, lift-off lid, drawer, magnetic flap, tube; slim from 2020 | $0.40 to $2.50 | A lid lifts slowly: the best unboxing for the money. A tube stands out, fits a quarter fewer a pallet and rolls: +0.5% breakage. Slim doubles the pallet and has no room for a charger |
| Size | Length, width, height in mm | freight | 150 x 100 x 30 mm: 3,200 a pallet, $0.50. 200 x 130 x 75 mm: 720, $2.22. Roomy looks worth its price; loose contents add breakage |
| Paper and finish | 15 papers, each visibly different (review); ink, foil stamp, raised print, spot gloss | $0.25 to $2.60 | Kraft and recycled board lift the eco mark and muddy pale colours. Soft-touch board and foil please Business buyers and lower it |
| Print | All six faces, in layers you drag: a picture from your real 3D design, name, logo, patterns, spec badges, the support date, an award seal once won (review) | $0.05 to $0.25 | Free play. Badges must be true; reviewers test them. A logo-only lid earns full shelf look only from 20,000 fans |
| Inside and seal | Tray: pulp, card, foam, velvet. First sight: phone, message card or accessories. Seal: none, sticker, paper band, clear wrap | $0.10 to $1.70 | Foam protects best and cannot be recycled. Card is light: +0.5% breakage. With no seal, buyers cannot tell it is new |
| Contents | Charger by wattage, cable, earphones, case, screen film, manual, gifts: 23 items | $0.05 to $19 | Feeds the Extras score and the unboxing. Buyers expect a charger until 2020 and earphones until 2016 |
| Warranty | 6, 12, 24 or 36 months | the reserve | Faults run at 0.6, 1, 1.7 or 2.2 times the 12-month repair rule (section 8). Model One: $1.30, $2.16, $3.67 or $4.75 a phone sold. A fault after it ends costs a fan |

**Later:** collector's and regional editions. A numbered collector's box wins Collectors and leaves dear leftovers.

### The unboxing film

The prototype's film plays the real box and phone: seal, opening, first sight, message, tray, contents. Each beat shows its points: "First sight: the phone, face up, +0.03"; "Under the tray: no charger, -0.05". Lid Off quotes the best or worst beat, with a link to that element.

Rival products' boxes open too. (review)

## 6. Processors and parts

You can buy a chip or, from the workshop stage, design your own. Buying is quick and safe. Making is slow and dear, and pays only at volume.

### Buying parts

**A bought part is a data sheet:** fixed specs, a price and a supply limit (how many the maker can ship you each month). To tune a spec you make the part yourself. (mine)

The prototype's six chip makers each have a character, so no chip is simply the best:

| Maker | Good at | Gives up |
|---|---|---|
| Shorewell | lowest price | speed |
| Eastmere | low power | graphics |
| Quillon | balance, fair price | any strong point |
| Tolvane | most cores | heat, battery life |
| Lucerna | graphics | price, heat |
| Halden | fast, cool cores | dearest, scarce |

**Supply deals.** At list price you promise nothing. A deal trades a promise for a discount. (review: the idea; mine: the rules)

- Promise a volume over 12 months: 5% off from 50,000 chips, 10% from 150,000, 15% from 500,000.
- Take fewer and you pay 30% of the list price for each chip not taken. The screen shows the break-even first: 150,000 Quillon chips at $27 instead of $30 pay only above 112,500 taken.
- The trade-off: cheaper chips, against a year tied to one maker.

**Counter-offers show their odds.** A slider runs down from the offered price and a figure moves with it: "$27: 90%. $26: 60%. $25: 30%." You get three rounds. A refusal never ends the talks, but the maker's mood cools one step. (review: the fault of a hidden roll; mine: the fix)

**A shortage** is an event (section 12). One maker's list price rises 1.5 to 2 times and its supply limit halves for 6 to 12 months. Deal holders keep their price and are served first. (mine)

### The chip designer

The research card "Chip design" opens it for 250 points and 45 days: about three launches of saved points at that stage. It uses the phone lab's frame, with the consequence strip and a market band against this year's bought chips. Its place in the lab is the clean room, lit amber. (mine)

**Die area** is the size of one chip in square millimetres. Chips are cut from a silicon disc, the wafer, and the foundry (the chip factory) charges per wafer. A smaller die means more **chips per wafer**: 60,000 divided by the die area. **Yield** is the share of those chips that work. Cost per good chip = wafer price / (chips per wafer x yield) + $2 for casing and test. (mine)

| Page | Choices | What pulls against it |
|---|---|---|
| 1 Cores | number, fast or small, clock in GHz | a fast core adds 8 mm² and 0.5 W; most apps use two, so the fourth adds little |
| 2 Graphics | graphics units, 1 to 6 | 6 mm² each; only Power users pay for them |
| 3 Memory and modem | most memory supported, cache, modem built in or separate | built in saves the phone a separate modem, but costs 12 mm² and ties the chip to one network generation |
| 4 Node and foundry | process node (in 2012: 45, 40 or 28 nm); Highmoor Silicon or Brackwell Fab | a newer node halves the area and cuts watts by a third, but costs more and yields less at first. Highmoor has the newest node and a queue; Brackwell is a node behind, cheap and never full |
| 5 Power target | watts at full load | more watts give more speed, but the phone needs more cooling, and fewer chips pass the test |
| 6 Looks and name | lid, colour, logo, lettering, a two-part name | nothing; free play |

Every choice shows on the chip picture: cores as blocks on the die, a wafer map that lights the good chips, a heat glow, and a lid that closes with your lettering on it. (review: pages and conflicts; mine: figures)

**Worked example, 2012.** Four fast cores (32 mm²), three graphics units (18), a built-in modem (12), cache and wiring (18): a die of 80 mm² at 28 nm.

| Line | Sum | Result |
|---|---|---|
| One-off cost: design tools, mask set, test wafers | | $4,800,000 |
| Time | 40 days of design + 50 days until the first wafers return | 3 months |
| Chips per wafer | 60,000 / 80 | 750 |
| Good chips at the first-year yield of 60% | 750 x 0.6 | 450 |
| Cost per good chip | $5,400 a wafer / 450 + $2 | $14 |
| Bought alternative: Quillon's mid chip | list price | $30 |
| Pays back at | $4,800,000 / ($30 - $14) | 300,000 phones |

On the canon phone this chip would cut unit cost from $120 to $104. But a run of 14,000 would save only $224,000: no garage project. With workshop-stage runs of 60,000 to 400,000 it pays back in one to two years. (mine)

**Grading.** A test sorts the good chips. Here 60% hold 1.5 GHz and become the Sorrel 1 (an example name). The other 40% hold only 1.2 GHz and become the cheaper Sorrel 1 Lite, for a Students phone or for sale. You set the cut: at 1.6 GHz the top model is faster, but only 35% pass. (review: the idea; mine: the figures)

**Three licences.** The screen shows this chip's numbers before you choose; its page shows the results after. (review: the idea; mine: the figures)

| Licence | You gain | You give up |
|---|---|---|
| Exclusive | +0.2 Design on your phones that carry it, because nobody else has it | all chip income; your own phones must repay the $4.8m |
| Exclusive for a year | the bonus for 12 months, then sales | the best selling year; an older chip sells for less |
| Open sale | a forecast of 150,000 to 250,000 chips a year at $24: $1.5m to $2.5m of margin | the bonus; rival phones gain Fit, so your fair price in that buyer group falls about 3% |

**Orders from rivals.** Rivals order only when your chip beats the bought chips of its class. "Castellan wants 90,000 chips at $24. Margin $900,000. Uses 200 of your wafers." Orders compete with your own phones for wafers. Stop early and you pay 20% of the undelivered value, and the rival complains in a news alert. (you, review; mine: the figures)

**In your phones.** Your chip heads the list on the core bench, with your lettering on its lid. The $4.8m sits on the chip's own page with a bar: "paid back: 212,000 of 300,000 phones". A family tree links each chip to every phone that carries it, yours and rivals'. (review, you)

**Later:** RAM and other parts in the same frame (section 13). (you)

## 7. From locked design to launch day

A first phone takes 60 game days, two minutes at normal speed; later phones take 45 to 75. Five stops interrupt those days, each with a different kind of question that comes from your own design (review; the stops and their figures are mine). Examples: Model One.

| Day | Stop | Kind of decision | Money in the worked launch |
|---|---|---|---|
| 10 | Prototype | a compromise in millimetres, hours or degrees | only for a paid way out |
| 20 | Test lab | when is it ready? | $25,000 test round |
| 30 | Factory sample | fix a fault or ship on time; then the box (section 5) | $120,000 tooling and certification |
| 40 | Price screen | who is it for, at what price? | $15,000 market test, optional |
| 45 | Launch plan | how many, and how loudly? | $1,680,000 stock; $80,000 campaign, charged on day 55 |
| 60 | Launch day | none: watch, then read | none |

Buyer group, price and box can be reopened until the stock order is signed.

### Stop 1: the prototype

The first working phone turns the tightest budget in this design (space, heat, weight or power) into one question. It is never random: the pre-flight sheet already named that budget. Example: the prototype is 0.4 mm thicker than drawn.

| Way out | Keeps | Costs |
|---|---|---|
| Slimmer battery | the 12.0 mm body | half an hour of use |
| Thicker body | the battery | 12.4 mm and 3 g more; the comfort score falls |
| Custom cell | both | $40,000 and 5 more days |

A design with room to spare passes with a tick: the reward for modest specs.

### Stop 2: the test lab

A test round costs $25,000 at an outside lab. Measured figures replace the editor's estimates on a lab sheet. Then come the bugs: the known ones by name ("the camera app freezes") and a range for those still hidden. The sheet ends with a predicted score: 6.6 to 7.6 here. You then choose when the phone is ready. (review)

| Choice | Time and money | Bugs at release | Reliability |
|---|---|---|---|
| Rush | 10 days sooner | eight | 0.8 |
| On plan | none | four | 1.2 |
| Second round | 8 more days, $25,000 | two, and a narrower forecast | 1.6 |

A third round costs the same again. Waiting costs too: fixed costs run on, and a rival may reach the same buyers first. From office level 2 your own test bench runs the second round for the days alone.

### Stop 3: the factory sample

The first phones from the real line arrive, sometimes with a fault. The chance grows with what is new or tight in the design; the pre-flight sheet gave it as the factory risk. Example: one sample in twelve has a gap between glass and frame. (review)

- **Fix it:** $30,000 and 6 more days of retooling.
- **Ship on time:** Reliability loses 0.2, and a reviewer will name the gap.
- **Change the cause:** a matt frame hides the gap at no cost, but the chosen look is gone.

### Stop 4: the price screen

Five buyer cards (section 11) show each group's size this year, the Fit this phone earns with it and its fair price. You pick one. (review)

The price opens at the fair price, beside the rival phones it comes from; a tap opens Compare (you). One control moves the price, and the figures and the forecast answer live. At $240 the shops keep $48, you receive $192, the margin is $72 over the $120 unit cost, and 2,223 units cover the $160,000 of one-off costs so far.

Dearer is not better: $264 means a score of 6.5 and demand of 8,430, against 7.1 and 12,480. Cheaper sells more phones, each for less margin (section 8).

### Stop 5: the launch plan

**Forecast.** With a medium campaign the range reads 10,560 to 14,880 phones. It is a range because the score is still a prediction. A second test round, the market test and, **Later**, a store of your own narrow it.

**Stock order.** You set a number of units, never a share of cash (study). The screen shows unit cost $120, total $1,680,000 for 14,000 phones and cash left $630,000. A line on the forecast band marks 10,000: the sales that pay back the order and every launch cost. Below it stand the rules:

- storage costs $0.30 a phone a week;
- leftovers clear at 40% of unit cost when the shelf life ends;
- a re-order takes 20 days, at least 2,000 units, at $126 each (unit cost +5%).

A bought part's supply limit can cap the order. The button locks after one tap, and an order above a third of your cash needs a press and hold. (study)

**Campaign.** Three cards: small, medium, large (1.5%, 3.5%, 8% of forecast revenue, for +10%, +20%, +30% reach). Each states its forecast before the money goes: medium here costs $80,000 and should add 2,080 phones, $149,760 of margin. The product page later shows the result (review). A campaign multiplies quality: on a weak phone the same card forecasts a loss.

### Launch day

A short reveal, one beat per tap. First come photographs taken from your own 3D design, beside its box, on a dark stage with name, price and "Designed by" you (you). Then the four reviews (section 8). Then the total, 7.1; the clock restarts and week 1 sells 2,022. A playable launch event comes **Later**.

All through, the phone on the workbench is the progress display (section 3): no bubbles, no rising counters. Tapping it opens the job sheet: stage, costs so far, the next stop and a button to shelve the project.

## 8. How scores and sales are worked out

One score from 0.0 to 10.0, built from four named parts, drives sales. Reviews say why, a bad score keeps costing after launch, and every figure adds up by hand (review). The main rules are canon, the finer splits (mine).

### The four parts of the score

| Part | Most | What earns it | What pulls against it |
|---|---|---|---|
| Fit | 4 | The seven engineering scores against what the chosen buyer group wants this year | Better parts add cost, heat and weight |
| Value | 3 | 3.0 at or below the fair price; 0.6 less per 10% above; 0 from 50% above | A lower price adds no points, only buyers at a thinner margin |
| Reliability | 2 | Bugs left at release (1.0, less 0.1 each); heat (0.5 if it holds 90% of its speed, 0.1 less per 5 points below); test rounds (0.2, 0.4, 0.5 for one, two, three) (mine) | Each test round costs days and money |
| Design | 1 | Looks that suit the group (0.4); box and unboxing (0.3); being first with something (0.3) (mine) | A fine box adds unit cost; a "first" means unproven parts |

Model One scores 2.4 + 3.0 + 1.2 + 0.5 = **7.1** (Reliability 0.6 + 0.4 + 0.2; Design 0.3 + 0.2 + 0). Bonuses named elsewhere, such as an award seal (+0.1) or an exclusive chip of your own (+0.2), count inside Design, which never passes 1.0. (mine)

### How Fit is made

The editor gives seven scores from 0 to 100; sixty means nobody complains that year. Each buyer group has a wish for each score and a weight; the weights add up to 100%. (mine)

- Meeting every wish exactly gives Fit 3.0.
- Each point above a wish adds 0.05 x weight, for the first 20 points only.
- Each point below takes off 0.10 x weight: twice as much.

Model One for Everyday buyers:

| Score | Ours | Wanted | Weight | Effect on Fit |
|---|---|---|---|---|
| Speed | 60 | 60 | 10% | 0.00 |
| Screen | 64 | 60 | 15% | +0.03 |
| Camera | 38 | 62 | 25% | -0.60 |
| Battery | 66 | 62 | 20% | +0.04 |
| Build | 56 | 60 | 15% | -0.06 |
| Comfort | 64 | 60 | 10% | +0.02 |
| Extras | 52 | 58 | 5% | -0.03 |
| **Fit** | | | | **3.0 - 0.6 = 2.4** |

The trade-off: a Power-user chip here adds cost and heat but at most 0.10 Fit, because Everyday buyers weight speed at 10%.

### The fair price

The fair price is what rivals charge the same buyer group for the same Fit. A Kumquat phone at $225 with Fit 2.2 and a Halvard phone at $255 with Fit 2.6 put Fit 2.4 at $240 (mine). For a sensible design it is 1.7 to 2.3 times unit cost; Model One costs $120, so 2.0. A wasteful design shows as a low ratio: parts the group does not want raise the cost, not the fair price. Shops keep 20%, so of $240 the company receives $192.

### Four reviewers, four reasons

Each reviewer speaks for one part, names one cause and links to the place where it can be changed (review, you). Reasons are free.

| Reviewer (names mine) | Part | Always names | Links to |
|---|---|---|---|
| Daily Carry | Fit | the weakest spec | its station in the phone lab |
| The Tally | Value | the price gap in per cent | the price screen |
| Bench Nine | Reliability | the fault found | the lab sheet, or a patch |
| Lid Off | Design | what stood out | the brand desk, or the packing line |

After launch each link offers "fix now" (a patch, a price cut) or "fix next time", which opens that place on a copy of the design (mine).

> **Daily Carry: Fit 2.4 of 4.** "A sound phone with one soft spot. The fixed-focus camera blurs every close-up, and everyday buyers put the camera first. Autofocus would cure it, in a thicker phone." Cause: camera 38 against a wish of 62, -0.6. Link: the optics bench.

### From score to sales

**Demand over the shelf life = Reach x Appeal x Price factor.**

- **Reach** = buyers of the group in the region per 16 weeks x your listing share (your share of the shop shelves; 5% for a new brand) x (1 + campaign) + 2 x fans. Model One: 400,000 x 5% x 1.2 = 24,000.
- **Appeal** is the share of reached buyers who buy, with straight lines between these points:

| Score | 3 | 5 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|
| Appeal | 5% | 20% | 50% | 70% | 90% | 100% |

- **Price factor** = (fair price / price) squared, at most 1.5.

Model One: 24,000 x 52% x 1.0 = **12,480 phones**.

**The weekly curve.** Each week sells 85% of the week before, over a shelf life of 16 weeks: week 1 brings 16.2% of all sales and the first eight weeks 78.6%. From a score of 8.0 the shelf life is 24 weeks; the curve runs on and adds about 6% (mine).

**Stock** (section 7). One phone too many loses $72 ($120 less $48 at clearance) plus storage; one too few loses $72 of margin. So order the middle of the forecast; a narrower forecast is worth real money.

### What a bad score costs later

| Later cost | Rule | At 7.1 | At 4.9 |
|---|---|---|---|
| Returns, first 30 days | 3% of units per point below 6.0; each loses $144 ($192 refund less $48 resale) | none | 152 phones, $21,888 |
| Warranty repairs | 2% + 5% x (2.0 - Reliability) of units, at 30% of unit cost ($36) each | 749, $26,964 | 347, $12,492 |
| Fans | units x 3% x (score - 4.0) | +1,161 | +125 |
| Listing share, next product | 5% x score / 7 | 5.1% | 3.5% |

### The worked launch: Model One

**Unit cost, $120:** bought processor $30, screen $22, bought memory $8, storage $10, camera $6, battery $7, body, buttons and antenna $10, speaker $3, Selwick system licence $8, box, charger and manual $5, assembly and factory test $11.

**Before launch** $1,980,000 goes out, at the stops of section 7 and on two month-ends ($30,000 each). The stock order alone takes 73% of the cash: a real bet. On launch day $520,000 is left.

**Sales.** Week 1 sells 2,022 phones; after week 8, 9,808 are sold; after week 16, all 12,480, with 1,520 left in stock.

**The product's own page**

| Line | Amount |
|---|---|
| Received from sales: 12,480 x $192 | $2,396,160.00 |
| Clearance: 1,520 x $48 | $72,960.00 |
| Production: 14,000 x $120 | -$1,680,000.00 |
| Tooling and certification | -$120,000.00 |
| Test round | -$25,000.00 |
| Market test | -$15,000.00 |
| Launch campaign | -$80,000.00 |
| Storage: 79,023 phone-weeks x $0.30 | -$23,706.90 |
| Warranty reserve: 749 x $36 | -$26,964.00 |
| **Product profit** | **$498,449.10** |

Company cash goes from $2,500,000 to $2,848,449: the product profit less five months of pay and rent ($150,000), which stay on the company page. The launch also brings 1,161 fans and 50 research points.

### The same phone at other prices

| Price | Score | Demand | Margin a phone | Demand x margin |
|---|---|---|---|---|
| $192 | 7.1 | 18,720 | $33.60 | $628,992 |
| **$240, fair** | **7.1** | **12,480** | **$72.00** | **$898,560** |
| $252 | 6.8 | 10,231 | $81.60 | $834,850 |
| $264 | 6.5 | 8,430 | $91.20 | $768,816 |
| $360 | 4.1 | 1,413 | $168.00 | $237,384 |

The best score and the best profit sit in the same row. Below fair, extra buyers never make up for the thinner margin. Above fair, the price is punished twice: Value falls and the price factor falls.

### The same phone at other scores

At $240, order 14,000:

| Score | Demand | Left unsold | Product profit | Fans |
|---|---|---|---|---|
| 3.5 | 2,100 | 11,900 | -$1,035,038 | -32 |
| 4.9 | 4,620 | 9,380 | -$668,199 | +125 |
| 6.0 | 8,400 | 5,600 | -$97,494 | +504 |
| **7.1** | **12,480** | **1,520** | **+$498,449** | **+1,161** |
| 8.0 | 16,800 | sold out in week 10 | +$732,813 | +1,680 |
| 9.0 | 21,600 | sold out in week 6 | +$744,813 | +2,100 |

Profit rises with every step, so a bad review is never the best earner. With a cautious order of 4,620 the 4.9 still makes $52,185: the forecast is the protection. The 9.0 leaves 7,600 buyers unserved, so the re-order is the first decision after launch.

### Rules for honest figures

1. "Profit" means money in minus every cost of that product. Revenue is called revenue.
2. One page per product carries every cost. Pay, rent and research stay on the company page.
3. Units sold never exceed units made.
4. Every payment has a label, and the labels add up to the change in cash.
5. Every spending screen shows a forecast range before and the result after, in the same unit.
6. The price screen opens at the fair price and shows where it comes from.

Rules 1 to 5 (review); rule 6 (mine).

**Later:** difficulty modes. Easy, Normal and Hard move the appeal at a score of 5 (30%, 20%, 15%) and the start cash ($3.5m, $2.5m, $2.0m). A 7 sells the same in every mode. (mine)

## 9. After launch: the control room

The benchmark's archive is lovely, but nothing in it can be done (review). Ours keeps the archive and gives every product a job list (you).

### The product shelf and the control room

**Products** opens a long shelf of everything the company has made, each product beside its box. Pick one up and it is the 3D model again: turn it, pull the inside apart, open the box, replay the unboxing film. (you; the box is mine)

Tap a product: it stays large on the left, and its control room opens on the right in five tabs. **Today** has its state and the actions. **Sales** draws weekly sales over the forecast band, with a pin for each action and rival launch. **Quality** has the four score parts, buyer rating, bugs and returns. **Users** has active users, system version and the support date. **Money** is the honest page, with a line for each later action. (review; staging mine)

**Buyer rating** is the score counted again each week with what buyers now know: the real bugs, and today's price against today's fair price. It sets the appeal for later buyers. (mine)

### Actions

Each action shows a forecast range before and the result after. The list is the review's (review), except the special edition. Figures outside the canon are (mine).

| Action | Rule and cost | Trade-off |
|---|---|---|
| Re-order | 20 days, at least 2,000 phones, at unit cost +5% ($126 for Model One) | Catches the tail of a hit; leftovers clear at 40% of unit cost |
| Price change | A cut of 10, 20, 30 or 40% multiplies remaining demand by 1.23, 1.56, 2.04 or 2.78, and costs 1% of fans per 10% | It beats clearance: 20% off still brings $153.60 a phone, not $48. But a cut can take buyers from your own cheaper phone |
| Patch | 10 to 20 days of one engineer. Closes the bugs known so far: +0.2 to +0.5 Reliability for later buyers; remaining warranty faults halve | Early helps more buyers, but few bugs are known yet |
| Feature update | 20 to 40 days of two people: +0.1 to +0.3 Fit for later buyers | Adds 2 to 6 hidden bugs |
| Repair programme | Free repair of one named hardware fault, at 30% of unit cost each ($36) | Without it, each owner left unrepaired costs one fan |
| Recall | For a safety fault: sale stops for 20 days and every phone sent back is replaced. About $1.19m for Model One if 70% of owners respond | Over twice its profit. Waiting risks an incident that ends the sale and costs 10% of all fans |
| Special edition | From week 4: a new colour and box sleeve, for $20,000 and a batch on re-order terms | A third of its buyers would have bought the standard colour |
| End of sale | Any time, and asked when the shelf life ends. Stock clears at 40% of unit cost | Makes room for its successor; kept on at a cut, it is your cheap model |
| End of support | Quiet on the box date. Earlier, it is a broken promise and costs fans equal to 5% of its active users | Saves $0.10 a user a month; owners then leave at 5% a month, not 3% |

**Later:** a bundle with an extra from the box catalogue: fans untouched, but a smaller lift than a price cut.

### Bugs you can see

Bugs are a stock on the Quality tab, not a hidden dice roll. (you; rules mine)

- Two piles at launch. **Known**: found by the test lab and not fixed, each named. **Hidden**: a range that narrows with every test round. Model One ships with 4 known and "1 to 5 more".
- Users find the hidden ones, a quarter of those left each week. If more surface than the middle of the range, each extra open bug takes 0.1 Reliability from later buyers. Every bug a patch closes gives 0.1 back.
- A **hardware fault** is the kind no patch closes: a factory-sample fault shipped on time, or a thin heat margin. It shows as a rising repair rate.

### Going out of date

In the first version every phone runs Selwick, a licensed system from an invented maker (mine; $8 a phone). A new version arrives each September, announced 60 days ahead. Each supported phone then faces one question. (you; rules mine)

- **Adapt:** 15 to 30 days of one engineer, 1 to 4 new hidden bugs, and a phone about 5% slower.
- **Stay:** nothing now. App makers support the current version and the two before. Then key apps drop the phone one by one, each taking 0.2 off the buyer rating.

The out-of-date mark says why: "Runs Selwick 3. The maps app now needs Selwick 5." (review: the benchmark's warning gave no reason)

**The support promise.** The box promises one to four years, set at the software desk: every version adapted and found bugs patched until that date. Business buyers want a long promise; each year costs one more adaptation and a year of upkeep at $0.10 per active user a month. Active users fall 3% a month anyway: about half remain after two years.

### The analysis report

When sale ends, the product files a free one-page report. (you)

- Forecast against result: "Ordered 14,000, sold 12,480. The 1,520 left over cost $109,440 after clearance."
- Three to five lessons, each with a number: "Everyday buyers marked the camera down: Fit 2.4 of 4."

Each lesson becomes a small dated mark in the editor on the control it concerns: the camera dial, the test lab, the price screen (review). Marks grey out after three years, because buyers' wishes move. (mine)

## 10. Research, staff and office

### Research

**A place, not a list.** Research opens six research benches, lit blue, one per field: Silicon, Radio, Display, Optics, Power and heat, Body. Each technology is an object on its bench: a wafer, an antenna, a lens stack. A locked one is a ghost outline with a year tag. As points are paid and days pass, its pieces settle into place; finished, it lights up. Big unlocks such as "Chip design" stand on a blueprint table. (you, mine)

**Held sideways.** One research bench fills most of the screen, over a year rail from 2007 to 2030 with a "today" line. Pinch out for the research map: all six fields on one timeline. A tapped object opens its card: what it gives ("Modem: 3G to fast 3G"), where it is used and what it needs. Locked cards are shown in full. (review; staging mine)

**Prices** (canon): small step, 10 to 20 points at once; new feature, 40 to 80 points and 10 to 20 days; new maker or product type, 150 to 300 points and 30 to 60 days. A research bench runs one card at a time and needs one person, taken off product work. About 120 cards; a well-run company affords two thirds of each year's arrivals. (mine; the two thirds from the study)

**Early or late.** A card can be researched up to two years before its year, at double the points (one year) or triple (two). Until its year the part costs 30% more and adds two hidden bugs to each product carrying it. The reward is being first: up to 0.3 of Design. Waiting is cheaper: 15% off per year after its year, down to 40%. But a phone without it has a weak spot in Fit. (review, study; numbers mine)

**Earning points** (canon): 0.2 a day per person on a project, 0.1 idle; 2 x score at each launch; 10 for taking a rival product apart; more from awards and contract work. Points are never sold and buy technology only. (mine)

**Taking a rival product apart.** Buy it at its shop price and give one person 10 days. It shows its true parts and unit cost in Compare, pays 10 points, once, and takes 20% off one card found inside. (you, review; discount mine)

**Technology by year.** After 2026 the years are forecasts. (mine)

| Year | Arrival | Year | Arrival |
|---|---|---|---|
| 2007 | Finger touch screen | 2019 | Early 5G; periscope zoom |
| 2010 | Early 4G; 45 nm chip | 2020 | Flexible OLED; 5 nm chip |
| 2012 | Four-core chip, 28 nm | 2022 | Variable-rate OLED; 4 nm chip |
| 2013 | Fingerprint unlock | 2023 | Satellite messages |
| 2014 | Eight-core chip, 20 nm | 2024 | 3 nm chip |
| 2016 | Second rear camera | 2026 | 2 nm chip |
| 2017 | Face scan; 10 nm chip | 2027 | Solid-state battery |
| 2018 | Vapour chamber; 7 nm chip | 2028 | 1.4 nm chip |
| | | 2030 | Early 6G |

### Staff

Team strength is canon: the best person counts in full, the second 70%, the third 49%. Four roles use it (numbers mine):

- **Engineer:** builds, sets the pace, patches. Each 10 strength above or below 50 moves development days 5%, at most 25%. An engineer of 40 beside one of 50 makes 78: a 60-day phone takes 52 days.
- **Designer:** finishes body and box. Each 10 strength adds 0.02 Design for looks and box.
- **Tester:** hunts bugs. Each 25 strength finds one more bug per test round.
- **Researcher:** works a research bench, builds nothing. Each 10 skill earns 0.1 points a day; needs the own lab of office level 5.

- **Start.** Three employees at skill 50 cost $8,000 each: an engineer, a designer and one you pick. The founder is you: takes a seat, draws no pay, earns no research points, works in any one role at skill 40. (mine)
- **Skill** runs 20 to 100 and grows 1 point per 30 days on a project; pay follows. Each person has one quirk, a plus with a minus. (review; numbers mine)
- **Pay** (canon): $3,000 + $100 x skill a month, rising with the market; hiring costs one month's pay. A star of skill 100 costs $13,000 and gives 100 from one seat. Two of skill 50 cost $16,000 and give 85, but can split across projects.
- **Energy** falls from 100 by 1 a day on a project, 2 in a rush. Below 30, output drops a quarter; a 10-day holiday refills it. (review; numbers mine)
- **Hiring is an open day.** Each month four or more candidates stand at the office door wearing visitor badges. A badge shows role, skill, quirk, pay, fee and one sentence about your current project: "8 days sooner". Assigning someone shows the change in days, bugs or points before you confirm. (mine)

**Later:** courses, specialities, programmers, business staff, rivals who hire your people away.

### Office

Six levels; names and move prices are (mine), seats and rent canon. Moves cost money, never research points. The next level can be walked through before you pay. (review)

| Level | Seats | Rent a month | Price to move | Ability | What appears |
|---|---|---|---|---|---|
| 1 Garage | 4 | $4,000 | start | one workbench: one project | one room round the workbench |
| 2 Loft | 8 | $15,000 | $300,000 | test bench: the second test round costs days only | a teal test corner |
| 3 Office floor | 16 | $70,000 | $2.5m | second project at once | a second workbench; a room per trade |
| 4 Own building | 32 | $300,000 | $20m | design studio: designers count half as much again | a coral studio |
| 5 Campus | 64 | $1.2m | $150m | own lab: researchers; two cards per research bench at once | a blue lab wing |
| 6 Headquarters | 120 | $5m | $1bn | third project at once | a gallery for the shelves |

**Moving up early.** The founder and three employees fill the Garage's four seats on day one, so a fifth person means the Loft. It adds $132,000 of rent a year, plus pay for each seat you fill: safe after one good launch. The Office floor costs $840,000 a year, more than the worked launch's whole profit, and pays only when two projects run. Moving back down costs one month of the higher rent and loses the ability. (mine)

**Costs keep pace.** Pay, rent, tooling and campaigns rise with a market index, so money keeps its meaning late in the game. (review)

## 11. Buyers, rivals and contracts

The world outside the office moves, by rules you can read. (review)

### Buyers

Each phone is aimed at one of five groups. Each has a face, a wish, its own weights and its own fair price. (review: faces and wishes; figures mine)

| Group and face | Wish | Weighs most | Prices 2007 | Prices 2020 | Share, 2007 to 2020 |
|---|---|---|---|---|---|
| Students: Mina, 19 | "Cheap, lasts all day, looks like mine." | battery, comfort, build | $90–$180 | $120–$280 | 10% to 20% |
| Everyday: Tom, 41 | "Good value, no trouble, a decent camera." | camera, battery, screen | $180–$300 | $250–$550 | 40% to 45% |
| Creators: Ayo, 27 | "The best camera and a true screen." | camera, screen, extras | $280–$420 | $600–$1,100 | 5% to 12% |
| Power users: Rhys, 23 | "Fast, cool and smooth." | speed, screen, battery | $350–$550 | $700–$1,300 | 15% to 10% |
| Business: Farah, 48 | "Lasts all day, locks down, supported for years." | battery, extras, build | $300–$480 | $450–$900 | 30% to 13% |

In 2007 the home region has 1.0m buyers every 16 weeks; Everyday is the canon's 400,000. The market grows about 20% a year, to 10.7m in 2020 (mine). A big group has more rivals and a lower fair price; a small one pays more and forgives less. **Later:** Collectors (materials, design, packaging), and regions with their own tastes.

### Rivals and the Market screen

The prototype's six phone makers live by your rules: the same parts, dates, prices, score and sales curve. (mine, after the study)

| Maker | Character | Aims at | Plan | Favourite answer |
|---|---|---|---|---|
| Castellan | Steel and glass; sets the price for everyone | Power users, Business | a flagship each September | launches up to 60 days early |
| Halvard | Pale, square, calm; never runs hot | Business, Everyday | every 18 months, supported four years | a feature update to its phone on sale |
| Kumquat | Round, orange, cheap, hard to dislike | Students, Everyday | two a year, March and October | cuts its price 10 to 20% within 30 days |
| Lenswright | A camera maker that also takes calls | Creators | each May, round a new lens | copies camera features only |
| Cinderblock | Heavy, loud and fast | Power users | each November, to top the benchmark table | copies your new feature next model |
| Ottoline | Real gold, ordinary chip | Everyday, at a high price | a new edition each December | a special edition; never a price cut |

- **A schedule that adapts.** Launches stand on the Market calendar 60 days ahead. A maker that is losing changes group or launches early, paying for the rush in bugs as you would. (mine)
- **Answers within a year.** When your phone outsells theirs for four weeks in a group they aim at, a maker answers, once per product, and the news says why: "Kumquat cuts its phone from $225 to $199: Model One outsold it." Your fair price falls from $240 to $227, your buyer rating from 7.1 to 6.8. Winning a big group draws fire; a niche stays quiet. (study; rules mine)
- **Product pages.** A rival phone opens on the same page as yours: the 3D model, the spec sheet, price, score and reviews. You can take it apart (section 10). (you, review)
- **Compare.** Your phone, even a draft, stands beside any rival at true size. Between them: seven pairs of bars, ordered by the chosen group's weights, then price, hours and grams. Then a verdict in words: "The Halvard fits Everyday buyers better, 2.6 against 2.4: camera 60 to your 38. Catching up: an autofocus camera, about $6 a phone and a thicker body." (you; last line from the review)
- **News.** No banners. At most one alert a week reaches the Now list: the rival product's picture, price and three strongest points. The rest waits in a weekly digest. (study)
- **Rankings** move each month: market share by group, product of the month and company value, which is cash plus eight times last year's profit. (review; formula mine)
- **Benchmark table.** Bench Nine tests every phone on sale: burst speed, speed held, hours of use, drop height. Topping a column adds 10% reach with Power users while you hold it; a chip pushed for burst loses the next two columns. (review; stake mine)

### The contracts desk

One desk under Company with three drawers, built from one card: who, what, how long, what it pays, what breaks it. (you; drawers after the study)

**1. Work for others**

- A brief names a client, a product, requirement lines in real units, days, pay, points and the fine. Pin it and the lines follow you into the phone lab, turning green when met.
- Development is short: the prototype stop and one test round, paid by the client, whose measured figures judge the lines. The client sells the phone: no stock risk, and no fans. The job takes a workbench, so in the Garage your own phone waits.
- Three new briefs a month: easy, fair and hard for your team. They pay $30,000, $60,000 and $120,000 for about 20, 30 and 45 days, rising with the market index, plus 5, 10 and 20 research points. A fair job earns $2,000 per workbench day; the worked launch earned $8,300. When a rival is the client, its phone will sell against yours.
- Late: pay falls 2% a day, down to half. Walk away: a fine of 20% of the pay.
- **Tutorial.** Northline's brief on day one (section 2) is optional and gentler than a normal easy job: 28 days, and $8,000 on signing on top of the $30,000.
- **Safety net.** When cash falls below three months of fixed costs, the easy job pays half on signing. (figures mine)

**2. Deals for your products**

**First:** parts supply deals and chip orders from rivals (section 6). Talks always show their odds: three rounds, always a counter-offer. (review, study)

| Deal, **Later** | You get | You give |
|---|---|---|
| Exclusive app | +0.2 Fit with one group (mine) | a fee; a rival may outbid you |
| Network deal | Northline orders 30,000 phones up front, +3 points of listing share (mine) | it keeps 25%, not 20%; eight weeks sold nowhere else |

**3. My contracts**

One row per live deal: partner, a bar of days left, what it earns or saves this month, what would break it and the fine. Example: "Quillon, chip supply. 212 days left. Saved $37,500 this month. Breaks below 150,000 chips taken: $9 for each chip short." Thirty days before the end you renew, change the terms or let it go. Finished deals stay in a history. (study)

## 12. Events, awards, look and sound

### Events

The studied games mostly sent notices to close (review). You want choices, and to help after a disaster (you). Three to five events come each year, by four rules.

- **A warning:** 30 to 60 days ahead where the world would know. (review)
- **A choice:** each button shows its cost and a forecast, then its result. Doing nothing is always one. (review)
- **A trace:** an effect you can still point at a year later. (review)
- **A defence first:** nothing strikes before you own the tool against it. (study)

| Seven examples: when and what | Choices | Trace a year later |
|---|---|---|
| **2008, financial crisis:** 20% fewer buyers for four quarters | Sit tight, or hire laid-off engineers at 15% less pay while sales are down | crisis hires keep their low pay (review) |
| **2011 and 2019, new network** at Northline | First: the 2019 modem costs $25 and 1.2 hours of battery, $5 a year later; earns 0.3 Design. Follow: 15% fewer sales | "previous network" mark on old phones (review) |
| **2014, floods in the Ostrel Delta** (invented), a fifth of your home buyers | Give 0.5 / 2 / 5% of cash, or phones at unit cost: trust there +2 / +5 / +10 points for five years, each point +1% reach. Or nothing | a trust band on the Market map; a thank-you letter in the office (you) |
| **2016, battery scare:** all phones sell 15% less for two quarters | Independent test, 3% of cash: a pass cancels the loss. Slower charging by patch: Fit -0.1, half the loss | "tested safe" on your boxes (review) |
| **2021, chip shortage** (section 6) | Pay up, swap chip, delay, or use your own | that maker serves loyal buyers first (review) |
| **2024, repair rule:** from 2027 phones must open without glue | Early: screws now, 0.4 mm thicker. Late: 10 days of retooling | repairs cost 20% of unit cost, not 30% (mine) |
| **2028, earthquake at Tambry Bay** (invented): zoom lenses gone for four months | Lend two engineers for 30 days: supply back two months sooner. Or swap lens | that maker serves you first (review) |

Disaster help pays back slowly, and only if you sell there.

### The awards night

Our awards are the **Yearlights** (name mine). The benchmark had one category, no reason and nothing for second place (review). Ours counts only that year's products with at least 5,000 sold, by printed rules (study).

- **15 December: the shortlist.** A card on the Now list names three nominees per category. Counting runs to 31 December, so the order can still change. (review)
- **The night.** As the year turns, the office dims to a midnight-blue stage. Three nominated products stand as dark outlines. A line of light climbs under each: the judges' figure itself. The first to stop is third place, and that product lights up. Then second. While your line climbs, you may still be first. It lasts 20 to 40 seconds, and a long press skips. (review; staging mine)

| Category | Won by |
|---|---|
| Phone of the year | highest buyer rating on 31 December |
| People's choice | most phones sold |
| Most dependable | fewest returns and repairs per 1,000 sold |
| Design of the year | highest Design part |
| Chip of the year | best speed per watt, bought or your own |
| Comeback of the year | biggest rise over the company's last score |
| Company of the year | most points from the six above (3, 2, 1) |

Each winner gets one sentence from its real figures: "Most dependable 2008: Model Two. Only 30 phones in every 1,000 came back." (mine)

- **First place:** fans +2% (at least 500), listing share x 1.1 for four quarters, 30 research points, and a printed seal worth +0.1 Design on a successor launched within a year.
- **Second place:** fans +1%, 15 points. **Third place:** fans +0.5%, 5 points. (mine)

The trade-off: categories reward things that cost profit. A third test round can win Most dependable, for 8 days and $25,000.

A win puts a lit brass lamp with the year on the office shelf; second and third get dimmer lamps, a nomination an unlit one (review, mine). Then comes the year report, one honest page: money by label, products, share in each buyer group, and what next year brings. (review)

### Look

The prototype was upright, bright and flat; the new look is sideways and deep. (you; mine)

- **Deep stages.** Every place is a dark, saturated room: one light on the product, nothing sharp behind text.
- **A mood per place.** Materials bench: clay red with side light. Display bench: a darkroom lit by the phone's screen. Packing line: brown paper and daylight.
- **The product as hero.** One real 3D model, turned by a finger; the view glides close when a detail changes.
- **Type and colour.** Sentence case, never rows of capitals. Light text on deep colour; "chosen" wears your company colour.
- **The opening stays,** now sideways. Launch day returns to that shot.

### Sound

You love the music (you). In another game it stops, and players complain (study).

- **It never stops.** Music cross-fades between places, plays on through pause and always returns after a show.
- **Three themes.** Design: calm. Launch: a pulse that tightens through the four reviews. Awards: brushes and brass, holding its breath while the lines climb. (review; mine)
- **The decades pass.** Three eras (from 2007, 2015 and 2023), four design tracks each. Fourteen original tracks; the prototype has seven. (mine)
- **A track list** in Settings, with names such as "Warm solder". Two sliders: music and sounds. (review)
- **Sounds as answers** where a picture cannot help: a tap on the back says glass, metal or plastic. (review; mine)

## 13. What comes later

Everything here is **Later**, in the order to add it. Each module brings one new tension. Figures are suggestions (mine).

### The parts workshop comes first

Design parts in the chip designer's frame, starting with RAM in five pages. (you, review)

| Page | You choose | What pulls against it |
|---|---|---|
| Cells | generation, capacity, own or bought cells, grade | the newest is dear, and older chips cannot use it |
| Speed | clock, timings, voltage, tuned profile | voltage buys speed, makes heat and brings returns |
| Kit | one, two or four pieces; error correction | pairs are faster, dearer to box and suit fewer buyers |
| Body | heat spreader shape, height, colour, lighting | a tall piece fits no thin case |
| Test | stress-test length, with an error count | longer costs days; skipping risks a recall |

Storage, screens, batteries, cameras and graphics cards follow the same pattern: four to six choices, one limit, one test. You also buy rivals' own parts as data sheets: Lenswright's camera, at its price, after its own phones are served. (you, review)

The new tension is own it or buy it: an own part pays only at volume, and a rival's part feeds that rival. Own RAM (research card "Memory design": 150 points, 30 days) replaces the $8 bought-memory line.

### The modules after it

| Module | What you do | The new tension |
|---|---|---|
| Your own operating system (you, review) | Build a system from eight function areas, each with a level and upkeep. A major version starts a new bar of real users beside the old ones. Each release is free, paid or licensed to other makers | Users spread over versions: each supported version costs upkeep; ending support costs fans |
| Your own software (you, review) | Make an app in four choices: audience, business model, key feature, and which system gets it first | Exclusive or everywhere: kept to your devices an app sells them; on every system it helps rivals too |
| More devices (you, review) | Add one type every three or four game years, each with one mechanic of its own (below) | Focus or spread: a new type starts at a 5% listing share and takes a project slot from your phones |
| Your own stores (you, review) | Open about ten stores, each a place with three window places and a repair desk; one flagship per region hosts launches. A store keeps the 20% cut on what it sells | Fixed cost: $30,000 to $60,000 a month, the same in a bad quarter |
| Countries and regions (you; mine) | Enter six regions one at a time, each with its own group sizes, fair prices, rules and local rival | One design or local versions: a local version fits local taste, but splits stock and forecast |
| Buying companies (you, review) | A target's page lists what is yours the next day: brand, fans, patents, people, factory, stores and debts. Offer at visible odds; rivals bid too. Then absorb it, keep it as a second brand, or sell its parts | Buy or build: each purchase takes 30 to 60% of cash, and pays back in 3 to 5 years only with a named synergy |
| Factories (you, review) | Build an assembly plant and set its lines: about 4% off unit cost, re-orders in 10 days | Steady volume: a line pays only above about 60% use |
| Playable launch events (you; study) | Pick three headline claims, a venue and the moment to show the price; then answer a journalist | Words become promises: bold claims raise the bar reviewers hold the phone to |
| Loans and shares (mine) | A fixed loan at 0.5 to 0.8% a month; later sell 10 to 40% of the company | Money now, less of the profit later. Nobody has a say in the company (changed by the player, 1 January 2027) |
| A 1980 start (mine, after the study) | Begin with home computers: 50 game years, about ten hours of clock | Your past holds you back: by 2007 you are the old giant |

Each new device adds one mechanic no other has:

| Device | Its own mechanic | What pulls against it |
|---|---|---|
| Tablet | pen and keyboard cover: sofa or work | each accessory is another product to stock |
| Laptop | fan noise; ports share the edge | thin and quiet means slow |
| Watch | days between charges | each sensor costs hours; big cases fit fewer wrists |
| Headphones | fit and seal | a tight seal blocks noise and tires the ear |
| TV | the buyer's room: inches, distance, sound | big sets cost more to ship and break more |
| E-scooter | range against weight | law caps speed by region; brakes face a safety test |

### When each module arrives (placing mine)

| Stage | Game years | Arrives |
|---|---|---|
| Garage | 1 to 3 | **First:** phones, contract work. **Later:** own RAM, at the end |
| Workshop | 4 to 7 | **First:** own processor. **Later:** storage, screens; tablet; first store; second region; launch events |
| Company | 8 to 13 | **Later:** own system and software; laptop, watch, headphones; first purchase |
| Corporation | 14 to 21 | **Later:** TV, e-scooter; more regions; factories |
| Giant | 22 on | **Later:** further devices; end goals |

## 14. The first version

You asked for one or two product types done really well. The first version is phones and your own processors, from 2007 to about 2030, and nothing else.

### Everything marked First

| Area | In the first version | Section |
|---|---|---|
| Clock and saves | 2 seconds a day; free pause, 2x and 4x; five save slots; the "welcome back" recap | 2, 3 |
| Home and screens | The office in 3D over six levels; workbench and shelves; dock, Now list; month-end statement | 3, 10 |
| Phone lab | Nine stations; consequence strip; market band; three depths; "not yet" drawer; pre-flight sheet | 4 |
| Packing line | Box strip; structure, paper, print, inside, contents and warranty; the unboxing film | 5 |
| Parts and processors | Bought parts as data sheets; supply deals with visible odds; the chip designer; grading; three licences; orders from rivals | 6 |
| Development | Five stops; the launch-day reveal | 7 |
| Score and sales | Four score parts; four reviewers; fair price; forecast, stock order and campaign; the honest page | 7, 8 |
| After launch | Product shelf; control room; nine actions; visible bugs; Selwick versions; the analysis report | 9 |
| Research and staff | Six research benches and the research map; about 120 cards; four staff roles; the hiring open day | 10 |
| Market | Five buyer groups; six rivals with plans and answers; Compare; rankings; benchmark table; news alerts | 11 |
| Contracts and safety net | Work for others with Northline's tutorial; "My contracts"; the credit line | 11 |
| Events and awards | Three to five events a year, among them two disasters you can help after; the Yearlights; the year report | 12 |
| Look and sound | Deep stages, the opening kept; music that never stops, in three eras | 12 |

### Everything marked Later

| Area | Later |
|---|---|
| Phone lab and box | Version families; collector's and regional editions |
| Score and after launch | Difficulty modes; the bundle |
| Market and contracts | Collectors as a sixth buyer group; exclusive app deals; network deals |
| Staff | Courses, specialities, programmers, business staff, rivals who hire your people away |
| New modules | The eleven of section 13 in its order, from the parts workshop (own RAM first) to a 1980 start |
| Platforms | Steam, after the Android app |

### Build order

Eight steps (mine), each ending with something you can play and judge. The prototype already has the 3D phone, the parts catalogue, the engineering rules, the box studio with its film, 13 rival phones, a Compare screen, seven music tracks, the recap and the opening.

| Step | Build | You can then play |
|---|---|---|
| 1 The phone lab, sideways | The editor turned on its side in the new look, with stations, consequence strip, market band and pre-flight sheet. The catalogue re-priced to the canon. Safe saves and labelled icons | Design a phone of any year and read its sheet |
| 2 One launch | Clock, money, the five stops, price screen, forecast, stock order, launch day with four reviewers, sales, the honest page | The worked launch of Model One; its figures are the test |
| 3 One year | The office as home screen; the control room with its main actions; analysis report; contract work and the credit line | 2007 to 2009: several phones in a row, and surviving a flop |
| 4 Research and people | The research map and its cards to 2030; staff, hiring, energy; the six office levels | A company that grows over a decade |
| 5 A world that moves | Rivals that plan and answer; the Market screen; events; Selwick versions and the remaining actions | The whole phone game, 2007 to 2030 |
| 6 Awards and sound | The Yearlights, year report and trophy shelf; three eras of music, sounds as answers | The full yearly rhythm |
| 7 Own processors | Chip designer, grading, licences, rival orders; supply deals; shortages | The complete first version |
| 8 Release | Balancing against the economy plan's targets; the Android package | The game as others will meet it |

### Fair play

- **No ads,** anywhere, ever.
- **No purchases inside the game,** and no shop button. Every lock states its reason and what opens it; none asks for money.
- **Several save slots:** five, each with three autosaves and three named saves. Nothing is overwritten without a question.
- **A real pause,** with every menu still open. Pause, 2x and 4x are free.
- **Labels on every icon,** and buttons that say what they do.
- **Reasons are free:** every score and forecast explains itself.

### Open questions for you

| Question | Recommendation |
|---|---|
| 1 The name | Settled: Tech Dynasty, `com.cdtstudios.techdynasty` |
| 2 Is the first version the right size? | Judge at step 5. If it must shrink, move the special edition, the recall and the benchmark table to Later first |
| 3 What follows first: the parts workshop or your own operating system? | The parts workshop, because it reuses the chip designer and gives you RAM quickly |
| 4 Real events on their real dates (the 2008 crisis)? | Yes for technology and world-wide shifts; invented places for disasters |
| 5 How hard should the normal game be? | As in the worked launch: the first order takes 73% of your cash, and one flop is survivable |
| 6 Is the clock right at 2 seconds a day? | Keep it, and test it in step 3: about half an hour of play for an early year |

## 15. Changes since it was approved

27 December 2026, at the end of step 1. The text above stands as you approved it, and the working papers in `docs/design/` too. Building the phone lab moved some rules and figures; where they differ, this list is what the game does. Say so if you want one of them back.

### Rules

| Section | Approved | In the game now | Why |
|---|---|---|---|
| 4, 9 Support promise | one to four years | up to four years until 2020, five from 2021, seven from 2023. Each year after the first adds $1 to a phone | Real promises grew that far. Four years in 2026 would win nobody |
| 2, 11 Northline's brief | 8 hours of use, unit cost at most $75 | 5 hours, at most $105. Days and pay are unchanged | No 3G phone of 2007 lasts 8 hours for $75. Now each of the three answers (bigger battery, Daylight LCD, Minnow 1) is enough alone |
| 8 How Fit is made | seven scores against seven wishes | the same sum, then what a group likes or minds beyond the scores: a price above their purse, real keys, a pen, a fan that can be heard, how long the support lasts | Without it one good phone suited everybody best. The sheet shows each one as a sentence with its points |
| 8 A price above the purse | not mentioned | a phone that cannot be sold for what a group has loses up to 1.2 points of Fit with them. The first tenth too much costs half of that, half as much again costs all of it | Students liked the ordinary phone of 2007 better than Everyday buyers did, and they cannot pay for it |
| 8 Wishes | only those of Everyday buyers were written down | the other four groups have wishes as well, and all of them rise slowly until 2026 | The document left them open |
| 4 What can be built | anything that fits | three more things stop a design: too little memory or storage for that year's Selwick, a radio whose masts have gone (2G after 2019, 3G after 2023), a plug that cannot carry the watts | They would not work in a shop |
| 4 Prices of parts | a part gets cheaper as it ages | the same, but memory is dear in 2025 and 2.2 times as dear in 2026, and storage follows | It happened. The cost page says why |
| 4 Features | each adds days and a little fault risk | every feature now has its own figures, and the sheet adds them up | They were promised without numbers |
| 4 A new phone | last model, class template or blank | the same, and nineteen finished designs to start from. Until you choose, it is aimed at the buyers of its class, or at others who like it clearly better | A quick way in, and good to look at. A new phone should not be told at once that it is for somebody else |
| 4 Three depths | Simple, Detailed, Expert | the middle one is called Full on its button | It has to fit on a small phone |
| 10 A second rear camera | 2016 | two lenses side by side can be made from 2011 and a depth helper from 2014; wide and zoom lenses come in 2016 | The first ones came that early, and did little |
| 14 Rival phones | 13 | 24, from the same six makers | At least two makers are on sale in every year |

| 4 The "not yet" drawer | kept future parts in sight, with their year | gone. The lab shows what exists, and each new year brings a page of news | You found it annoying in 2007, when nearly everything is still to come |
| 2 The start | 1 January 2007 | 2007 is suggested, and any later year can be chosen, with money to match | Some will want to begin with more parts |

| 10 Research | a map of about 120 cards, bought with points | inventions: problems, experiments that can fail, partners, papers to sign, and concept phones that are shown. Ordinary parts come into the shops on their day, for everybody | Your idea, and no other game has it. It is described in `docs/design/15-inventions.md` |
| 7 The test lab | a lab sheet and a choice of when it is ready | also: hold the phone yourself, use it, and break prototypes on the rig. Claims on the box, proved or not, and people who try them | Your ideas. `docs/design/16-hands-on-testing.md` and `17-claims-and-creators.md` |
| 14 Build order | One year is step 3 | inventions and concept phones are step 3, straight after the first launch. The other steps follow in their order, and step 4 keeps staff and offices | It is what makes this game its own |

### A harder game

31 December 2026. You asked for a harder game, "like an actual game". The reviews had shown that sensible play never lost money, that the fair price was the best price nearly always, and that a lazy company grew into hundreds of millions. Every new cause can be seen before the decision, is explained by a tap, and has an answer. Nothing is taken in secret, and nobody is helped in secret either.

| Section | Before | In the game now | Why |
|---|---|---|---|
| 8 What buyers pay | the fair price, for everybody | the reviewers go by the fair price. Buyers have a price of their own: 6% higher or lower for every tenth of a point by which they like the phone more or less. Until you ask them you only see from where to where it may lie | The price is a decision, and asking them tells you something |
| 8 A strong point | only the score | if nothing in the shops is better at what a group cares about most, its people go 8% higher | Dearer is right for a phone that has earned it |
| 8 A better phone beside it | shown for comparison | where a rival does more for a group and costs little more, or less, few pay beyond its price | Cheaper is right beside a good neighbour |
| 11 Groups and prices | all alike | students flee from a dear price and run to a cheap one. Creators, power users and firms forgive more and are not drawn by a bargain. Everyday buyers are as they were | People differ |
| 8 The first phone | like any other | a plain first phone is held against its rivals and nothing else, so at a fair price nobody turns away, and no new phone of a rival takes buyers from it. A daring first phone has no such luck | Nobody expects anything of a new name. This is the kindness for a beginner, and it can be told |
| 8 How sure a forecast is | the same for every phone | wider for a phone with four new parts or more, narrower for people who have had three phones of yours. Tests and asking narrow it, as before | A bet on something new is a bet |
| 11 Rivals | stood in the shops | their phones come out on their days and take up to half of a group in the first week, less every week, for eight weeks. Two months before, a card in the garage and the calendar name the maker and the day. The forecast counts them in from the start | Time, haste and price have a meaning |
| 9 The same phone again | sold as well as the first | people compare it with your phones of the last two years. With nothing new 60% walk past, with six new things nobody does. The price screen says what is new | A lazy copy is not a launch |
| 8 Room in the shops | froze at the share of the opening year, while the market grew 20% a year | the share goes by today's year: more buyers, and as many more shelves to fill | This was most of the way to hundreds of millions |
| 8 Fans | all of them came to every launch | a fan looks for a phone about every nine months, so a launch meets those who began to look since the last one. Every month 2 in 100 move on | Launching every seven weeks sold each fan several phones a year |
| 3 Pay and rent | one figure for ever | the garage looks after its first model and 15,000 phones by itself. Every further model, and every further 10,000 phones, takes one person for two years, at $10,000 a month in 2007. The start of a development says so, and the calendar shows the new sum | Growth has its price, in one plain figure |
| 3 Bills in later years | grew as fast as the cost of a phone | pay, tools and tests grow more slowly: 1.3 times by 2012, 1.7 times from 2018 | What is left on a phone does not grow with its parts, and all opening years should be alike |
| 7 A late launch | 0.8% of the shops a day | the same for five days, then 2% a day. A day early wins 1.4% | Shops hold a place for a while. A rush and "on plan" have their day now |
| 7 A campaign | worked alike for every phone | everyday buyers and students hear it, others have read about the phone already. It does more for a phone with a strong point, and little for one that people have seen. A large one costs 6.5% of the forecast, not 8% | None, small, medium and large are each right somewhere |
| 7 A fault at the factory | shipping cost 0.2 points, mending 6 days and $30,000, changing the cause nothing | shipping costs 0.4 points, mending 4 days and $30,000, changing the cause 6 days and $10,000 for new papers | Changing was right nearly always, because it was free |
| 7 The prototype | the tightest of four budgets, always 4% too tight | twelve kinds of trouble: too much inside, too thick, too warm, too short a day, a weak signal behind metal, a camera that rattles, a screen dimmer than promised, stiff keys at the side, stiff buttons under the screen, a speaker that buzzes, too heavy, a frame that bends. How bad it is follows from the phone: what is new, dense, thin or fancy brings more. One phone in three passes | You read "0.5 mm thicker" nearly every time |
| 7 The same story twice | could happen | the next prototype has another trouble if one is nearly as bad, and neither the bugs nor the factory repeat what the prototype has shown | A story is told once |

The worked launch of section 8 holds to the cent. It is the first plain phone of a company, so none of this touches it.

Measured with players who know only what the screens show, over four opening years. Whoever accepts everything loses money on about one phone in four. After three years about three in four still have money of their own, and after five the bank has stopped them all. Whoever wants everything at once owes the bank within two years. Whoever reads every screen and works out the best of it seldom loses, about one phone in sixty, has four to five times the money after three years and ten to thirty times after ten. `hard.test.ts` keeps it so.

How step 2 fills the gaps in sections 2, 7 and 8 is in `docs/design/13-step-2-one-launch.md`.

### Order agreed on 29 December 2026

1. The important findings of the reviews, and a harder game, with a dev mode to test it (`docs/design/25-dev-mode.md`).
2. The phone held upright, tested with the hands (`docs/design/16-hands-on-testing.md`).
3. A first Android app: the same code wrapped with Capacitor, full screen, real buzzing, saves in the app. Tried on a cheap phone as well.
4. Inventions, partners and papers to sign (`docs/design/15-inventions.md`), then a session for new ideas.
5. After the launch, with people who film phones (`docs/design/17-claims-and-creators.md`), and the steps that follow.

Photo mode (`docs/design/18-photo-mode.md`) comes after the Android app, as an extra that never affects how the company does.

Old phones that come back, leaks and the setting for surprises are in `docs/design/19-events.md`. Leaks come with the inventions; old phones are parked, perhaps for version 2. More rivals and their feelings are the heart of version 2: `docs/design/20-more-rivals.md` and `docs/design/21-version-2.md`.

Android comes out first, then Steam, and iPhone once the game earns its yearly fee. There is one code for all of them. You already have a Google developer account and have made other games and apps.

**Since 2 January 2027.** Jobs 1 and 2 are done, and the first Android app of job 3 is built and waits for your word on it. What follows is built in this order, which you chose: the new look (the garage, the row of buttons, designing a phone, the repairs), then inventions, which are job 4, then Phone History, the launch show, making it, and the world around you. It is Part 4 of `docs/design/30-the-list.md`. Job 5 keeps its place.

### Agreed on 1 and 2 January 2027

None of this is built yet. The new screens are drawn as pictures first and talked through with you (`docs/design/31-new-screens.md`), and only then built. The full list, which you checked line by line, is `docs/design/30-the-list.md`.

| Section | Approved | Agreed now | Written in |
|---|---|---|---|
| 1, 14 What the first game holds | phones and your own processors | phones only. Your own processors come in version 1.5 | `24-updates.md` |
| 1, 14 How it is paid for | pay once, no ads, ever | the Android game is free. An advert only plays because you chose to watch it, for a small reward. None pops up, none is needed for research, and nothing that helps a company can be bought. Whether there is one purchase for good, and what Steam costs, is open | `26-money-and-leaderboards.md` |
| 2 The start | $2,500,000 and one way to begin | three settings, with three options each: money, equipment, and how kind the other companies are. And a hardcore start with an achievement of its own | the list, 1 to 3 |
| 14 Difficulty modes | Later | they are those three settings, in the first game | the list, 1 |
| 3 The dock | six buttons in a column at the right: Create, Products, Research, Team, Market, Company | a row along the bottom that grows. A button turns up when there is something behind it, and says what it was earned with. Places that belong together share a button, with tabs along the top | the list, 5 to 9 |
| 3, 9 One phone's pages | Job sheet, Hold it, Its page, Its box and Compare, each a button | one Phone History button: a gallery of your phones in 3D, year by year, where any of them can be switched on and used | the list, 6 and 35 to 39 |
| 3, 10, 12 Research points | in the top bar, paid for cards, given by awards | there are none. Inventions cost money, people and weeks | `15-inventions.md` |
| 10 Where inventing happens | six research benches | a screen of its own behind a button called **Inventions**: the wall of problems, the bench and the safe. It is apart from designing a phone | `15-inventions.md`, the list, 48a |
| 4 The features place | Features wall | Features. "The wall" means the wall of problems only. This one is built: the name is changed in the game | `31-new-screens.md` |
| 4 The sheet's warnings | each with a one-tap fix | no one-tap fixes. You fix it yourself | the list, 20 |
| 4 The consequence strip | exact figures that flash after every input | while you choose, estimates in real units, give or take a little, and for the battery by use: left alone, a normal day, flat out. No bars that rise live. The exact figures come with the prototype | the list, 15 |
| 4 The market band | on every dial while designing | in the prototype phase: each part is behind, level with or ahead of the phones in the shops | the list, 16 |
| 4 Three depths | Simple, Full, Expert | the switch goes, and everything is as in Full | the list, 14 |
| 4 Pages and text | every spec in sight | few choices on a page, things that belong together on one, a name, a price and one line, and an "i" for the rest. What a choice does shows on the phone for a moment | the list, 12 to 14 |
| 4 Looks | patterns, one logo | big designs for the back, stone as a material, a logo for each line, buttons that you drag to where you like, and a back that you make yourself. A covering over the shell and a case that you design come in 1.1 | the list, 17, 18 and 21a |
| 7 The factory sample | a card with three answers | you look at the parts one by one and find the cause, which is really there in that phone. Then you mend it by hand, send the batch back or find another supplier | the list, 23 and 24 |
| 7, 13 The factory | your own, Later | you visit somebody else's in 3D in the first game: set the speed, take phones off the line, and choose quick, balanced or thorough testing. Your own comes in 2.2 | the list, 25 and 26 |
| 7, 13 Launch day | a reveal that you watch; a playable show Later | a show in the first game: three things to show and their order, and when to reveal the price. What you say is a promise. Cities and things going wrong on stage come later | the list, 28 to 30 and 68 |
| 7 The campaign | none, small, medium or large | you make your own adverts, or the game makes a good one. TV, magazines, billboards and the internet reach different people, and the same advert wears out | the list, 54 to 56 |
| 10 Staff | courses and specialities Later | training and specialities in the first game. Training takes a person off the phone for some weeks | the list, 40 to 42 |
| 10 The office | six levels that you move between | one building in 3D, cut open, with a room for each team that grows by itself. How seats and rent follow from that is open | the list, 43 |
| 11 News | alerts in words | news with pictures and filters. It shows the real phone and says what it means for you | the list, 49 and 50 |
| 12 Events | three to five a year, as notices | they come to the garage door, good and bad, always with a choice, and can be set to often, now and then or off. An investor takes a share of the profit and never tells you what to do | `19-events.md` |
| 12 The awards night | lines of light; lamps on the shelf | it builds up all through December. Somebody opens an envelope, you give a short speech, and you put the trophy on the shelf yourself. Trophies are for awards night only. Small achievements and quests give stickers | the list, 59 to 61 |
| 13 When each module arrives | by the five growth stages | by version, one kind of device to each large one | `24-updates.md` |

What we leave out for good: diamonds or any second kind of money, anything to buy that helps a company, adverts that pop up, gambling, and paying to learn why a score is what it is.

### Figures

The worked launch of section 8 still holds: the middle phone of 2007 costs $120.13 and has Fit 2.4 for Everyday buyers. Its scores moved by up to three points: speed 61, screen 66, camera 39, battery 64, build 56, comfort 64, extras 55.

| Example, all on the 2020 middle template | Approved | Now |
|---|---|---|
| The consequence strip | 13.1 hours, 175 g, 8.4 mm, 37 °C, speed held 100%, space 43 of 52 cm³, $235 | 13.6 hours, 176 g, 8.5 mm, 36 °C, speed held 100%, space 46 of 49 cm³, $242 |
| Matching the Bunker's 8,000 mAh | +$5, +66 g, a body of at least 10.3 mm, 26 hours | +$5, +61 g, at least 11.1 mm, 26 hours |
| Battery 4,000 to 5,000 mAh | 3.3 hours, +16 g, not below 8.2 mm | 3.3 hours, +16 g, not below 8.8 mm |
| Refresh 60 to 120 Hz | 1.4 hours, +$3 | 1.3 hours, +$3 |
| Anvil 8 for Tern 70 | +$50, 44 °C, 90% of speed held | +$58, 43 °C, 95% |
| Vapour chamber for that chip | +$3, +6 g, 250 mAh less room | +$2, +4 g, 150 mAh less room |
| 108 MP main lens | +$23 | +$21 |
| Early 5G in 2019, then 5G in 2020 | +$25 and 1.2 hours, then +$5 | +$28 and 1.1 hours, then +$8 |

The ordinary phone of 2020 now carries 4,150 mAh and better cooling than the template you saw, which moves most of these a little. Chips on sale in 2020 number 15 that are new or nearly new, not 8, and older ones can still be bought for less.
