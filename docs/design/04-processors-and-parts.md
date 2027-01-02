## Designing your own processor, and buying parts

**Read this first.** This paper belongs to the plan as it was first approved. What has changed since stands in section 15 of `docs/GAME_DESIGN.md` and in `30-the-list.md`, and those count where they differ. Changed most: one's own processors come in version 1.5, not in the first game.

You can buy a chip or, from the workshop stage, design your own. Buying is quick and safe. Making is slow and dear, and pays only at volume.

### Part A: buying parts

**A bought part is a data sheet:** fixed specs, a price and a supply limit (chips the maker can ship you each month). To tune a spec you make the part yourself. (mine) **First**

The prototype's six chip makers each have a character, so no chip is simply the best:

| Maker | Good at | Gives up |
|---|---|---|
| Shorewell | lowest price | speed |
| Eastmere | low power | graphics |
| Quillon | balance, fair price | any strong point |
| Tolvane | most cores | heat, battery life |
| Lucerna | graphics | price, heat |
| Halden | fast, cool cores | dearest, scarce |

The prototype prices chips at about a third of the canon ($11 against $30 for the mid chip of 2007) and should be re-priced to match. (mine)

**Supply deals.** At list price you take any number up to the limit and promise nothing. A deal trades a promise for a discount. (review: the idea; mine: the rules) **First**

- Promise a volume over 12 months: 5% off from 50,000 chips, 10% from 150,000, 15% from 500,000.
- Take fewer and you pay 30% of the list price for each chip not taken. The screen shows the break-even before you sign. Example: 150,000 Quillon chips at $27 instead of $30; below 112,500 taken, list price was cheaper.
- The trade-off: cheaper chips and first place in the queue, against a year tied to one maker.

**Counter-offers show their odds.** A slider runs down from the offered price and a figure moves with it: "$27: 90%. $26: 60%. $25: 30%." You get three rounds. A refusal never ends the talks: the maker answers with its own figure and its mood cools one step, which lowers the odds of later deals. Two studied games gave one try on a hidden roll; we never do. (review: the fault; mine: the fix) **First**

**A shortage** is an event, announced 30 to 60 days ahead. One maker's list price rises 1.5 to 2 times and its supply limit halves for 6 to 12 months. Deal holders keep their price and are served first. Without a deal, the order screen caps your run at the chips left. You choose: pay up, swap to another maker's chip (the pre-flight sheet shows what changes), delay, or use your own chip. (mine) **First**

### Part B: the chip designer

The research card "Chip design" opens it for 250 points and 45 days. It uses the phone editor's frame: the chip large on one side with its lid off, controls on the other, the consequence strip, and a market band on every dial against this year's bought chips. Its place in the lab: the clean room, lit amber. (mine) **First**

**Die area** is the size of one chip in square millimetres. Chips are cut from a round silicon disc, the wafer, and the foundry (the chip factory) charges per wafer. A smaller die means more **chips per wafer**: 60,000 divided by the die area. **Yield** is the share of those chips that work. Cost per good chip = wafer price / (chips per wafer x yield) + $2 for casing and test. (mine)

| Page | Choices | On the chip picture | What pulls against it |
|---|---|---|---|
| 1 Cores | number (in 2012: 1 to 4), fast or small, clock in GHz | each core is a block on the die | a fast core adds 8 mm² and 0.5 W; most apps use two, so the fourth adds little |
| 2 Graphics | graphics units, 1 to 6 | blocks in a second colour | 6 mm² each; only Power users pay for them |
| 3 Memory and modem | most RAM supported (GB), cache (KB), modem built in or separate | cache as a fine grid; the modem as a block, or a second small chip beside | built in costs 12 mm² of die and saves the phone a separate modem, board space and power, but ties the chip to one network generation |
| 4 Node and foundry | process node (in 2012: 45, 40 or 28 nm); Highmoor Silicon or Brackwell Fab | the die shrinks; a wafer map lights the good chips and darkens the bad | a newer node halves the area and cuts watts by a third, but wafer and one-off cost are dearer, early yield is low and few wafers are free. Highmoor has the newest node and a queue; Brackwell is a node behind, cheap and never full |
| 5 Power target | watts at full load (in 2012: 1.0 to 3.3 W) | a heat glow on the die | more watts give more speed, but the phone needs more cooling and loses hours, and fewer chips pass the test |
| 6 Looks and name | lid, colour, logo, lettering, a two-part name | the lid closes with your lettering on it | nothing; free play |

(review: pages and conflicts; mine: figures, for 28 nm) **First**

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

On the canon phone this chip would cut unit cost from $120 to $104 and lift the margin from $72 to $88. But a run of 14,000 would save only $224,000: no garage project. With workshop runs of 60,000 to 400,000 it pays back in one to two years. In year two the yield reaches 80% and the cost falls to $11. Highmoor frees only 300 wafers a month at first: 135,000 chips, which caps your run. (mine)

**Grading.** A test sorts the good chips. Here 60% hold 1.5 GHz and become the Sorrel 1 (an example name). The other 40% hold only 1.2 GHz and become the cheaper Sorrel 1 Lite, for a Students phone or for sale. You set the cut: at 1.6 GHz the top model is faster, but only 35% pass. (review: the idea; mine: the figures) **First**

**Three licences.** The screen shows this chip's numbers before you choose; its page shows the results after. (review: idea 5; mine: the figures) **First**

| Licence | You gain | You give up |
|---|---|---|
| Exclusive | +0.2 Design on your phones that carry it, because nobody else has it | all chip income; your own phones must repay the $4.8m |
| Exclusive for a year | the bonus for 12 months, then sales | the best selling year; an older chip sells for less |
| Open sale | a forecast of 150,000 to 250,000 chips a year at $24: $1.5m to $2.5m of margin | the bonus; rival phones gain Fit, so your fair price in that buyer group falls about 3% |

**Orders from rivals.** Rivals order only when your chip beats the bought chips of its class. "Castellan wants 90,000 chips at $24. Margin $900,000. Uses 200 of your wafers." You may counter, with the same visible odds. Orders compete with your own phones for wafers. Stop at a contract's end with six months' notice and the rival only grumbles. Stop early and you pay 20% of the undelivered value, the rival complains in a news card, its phone slips and its mood sours later deals. (you, review; mine: the figures) **First**

**In your phones.** Your chip heads the phone editor's chip list, as a data sheet like a bought one. In the pulled-apart view its lid carries your lettering and logo. The phone's cost page shows the chip at $14. The $4.8m sits on the chip's own page with a bar: "paid back: 212,000 of 300,000 phones". A family tree links each chip to every phone that carries it, yours and rivals'. (review: idea 4; you) **First**

### Later: one parts workshop

The same workshop later makes RAM first, then storage, screens, batteries, cameras and graphics cards. Each follows the chip's pattern: four to six choices, one limit, one test, grades and a licence. You will also buy finished parts from rivals, not only sell to them. (you) **Later**
