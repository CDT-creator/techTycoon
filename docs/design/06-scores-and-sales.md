## How scores and sales are worked out

**Read this first.** This paper belongs to the plan as it was first approved. What has changed since stands in section 15 of `docs/GAME_DESIGN.md` and in `30-the-list.md`, and those count where they differ.

One score from 0.0 to 10.0, built from four named parts, drives sales. Reviews say why, a bad score keeps costing after launch, and every figure adds up by hand (review weaknesses 1, 2 and 4). All **First** unless marked **Later**; the finer splits are (mine).

### The four parts of the score

| Part | Most | What earns it | What pulls against it |
|---|---|---|---|
| Fit | 4 | The seven engineering scores against what the chosen buyer group wants this year | Better parts add cost, heat and weight |
| Value | 3 | 3.0 at or below the fair price; 0.6 less per 10% above; 0 from 50% above | A lower price adds no points, only buyers at a thinner margin |
| Reliability | 2 | Bugs left at release (1.0, less 0.1 each); heat (0.5 if it holds 90% of its speed, 0.1 less per 5 points below); test rounds (0.2, 0.4, 0.5 for one, two, three) (mine) | Each test round costs days and money |
| Design | 1 | Looks that suit the group (0.4); box and unboxing (0.3); being first with something (0.3) (mine) | A fine box adds unit cost; a "first" means unproven parts |

Model One, the phone in the worked launch below, scores 2.4 + 3.0 + 1.2 + 0.5 = **7.1** (Reliability 0.6 + 0.4 + 0.2; Design 0.3 + 0.2 + 0).

### How Fit is made

The editor gives seven scores from 0 to 100; sixty means nobody complains that year. Each buyer group has a wish for each score and a weight, and the weights add up to 100%. (mine)

- Meeting every wish exactly gives Fit 3.0.
- Each point above a wish adds 0.05 x weight, for the first 20 points only.
- Each point below takes off 0.10 x weight: a weak spot costs twice what a strong one gains.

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

The fair price is what rivals charge the same buyer group for the same Fit. The price screen opens at it and shows the rival products behind it: a Kumquat phone at $225 with Fit 2.2 and a Halvard phone at $255 with Fit 2.6 put Fit 2.4 at $240 (mine). For a sensible design it is 1.7 to 2.3 times unit cost; Model One costs $120, so 2.0. A wasteful design shows as a low ratio: parts the group does not want raise the cost, not the fair price. Shops keep 20%, so of $240 the company receives $192.

### Four reviewers, four reasons

Each reviewer speaks for one part, names one cause and links to the place where it can be changed (review, you). Reasons are free, and reviews stay on the product's page.

| Reviewer (names mine) | Part | Always names | Links to |
|---|---|---|---|
| Daily Carry | Fit | the weakest spec | that place in the editor |
| The Tally | Value | the price gap in per cent | the price screen |
| Bench Nine | Reliability | the fault found | the test bench, or a patch |
| Lid Off | Design | what stood out | looks, or the packing line |

After launch each link offers "fix now" (a patch, a price cut) or "fix next time", which opens that place in the editor on a copy of the design (mine).

> **Daily Carry: Fit 2.4 of 4.** "A sound phone with one soft spot. The 2-megapixel fixed-focus camera blurs every close-up, and everyday buyers put the camera first. Autofocus would cure it, for more money and a thicker phone." Cause: camera 38 against a wish of 62, -0.6. Link: the optics bench.

> **Bench Nine: Reliability 1.2 of 2.** "It keeps cool, holding 85% of its speed. But we met four faults in a week, the worst a frozen camera app. One test round was not enough." Cause: four bugs left at release, -0.4. Link: plan a patch.

### From score to sales

**Demand over the shelf life = Reach x Appeal x Price factor.**

- **Reach** = buyers of the group in the region per 16 weeks x your listing share (5% for a new brand) x (1 + campaign) + 2 x fans. Model One: 400,000 x 5% x 1.2 = 24,000.
- **Appeal** is the share of reached buyers who buy, with straight lines between these points:

| Score | 3 | 5 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|
| Appeal | 5% | 20% | 50% | 70% | 90% | 100% |

- **Price factor** = (fair price / price) squared, at most 1.5.

Model One: 24,000 x 52% x 1.0 = **12,480 phones**.

**The weekly curve.** Each week sells 85% of the week before, over 16 weeks: week 1 brings 16.2% of all sales and the first eight weeks 78.6%. From a score of 8.0 the shelf life is 24 weeks; the curve runs on and adds about 6% (mine).

**Stock.** Before the order the game shows a forecast range, here 10,560 to 14,880 phones; a second test round, a market test and later a store narrow it. You order a number of units and pay unit cost for each. Storage costs $0.30 per phone per week. Leftovers clear at 40% of unit cost when the shelf life ends. A re-order takes 20 days, at least 2,000 units and 5% more per unit.

One phone too many loses $72 ($120 less $48 at clearance) plus up to $4.80 of storage; one too few loses $72 of margin. So order the middle of the forecast; a narrower forecast is worth real money.

### What a bad score costs later

| Later cost | Rule | At 7.1 | At 4.9 |
|---|---|---|---|
| Returns, first 30 days | 3% of units per point below 6.0; each loses $144 ($192 refund less $48 resale) | none | 152 phones, $21,888 |
| Warranty repairs | 2% + 5% x (2.0 - Reliability) of units, $36 each | 749, $26,964 | 347, $12,492 |
| Fans | units x 3% x (score - 4.0) | +1,161 | +125 |
| Listing share, next product | 5% x score / 7 | 5.1% | 3.5% |

### The worked launch: Model One

**Unit cost**

| Part | Cost |
|---|---|
| Processor, bought | $30 |
| Screen | $22 |
| Memory, bought | $8 |
| Storage | $10 |
| Camera, lowest level | $6 |
| Battery | $7 |
| Body, buttons, antenna | $10 |
| Speaker | $3 |
| Operating system licence | $8 |
| Box, charger, manual | $5 |
| Assembly and factory test | $11 |
| **Unit cost** | **$120** |

**Money out before launch**

| Day | Item | Amount | Cash after |
|---|---|---|---|
| 0 | Start | | $2,500,000 |
| 20 | Prototype and stress test | -$25,000 | $2,475,000 |
| 30 | Tooling and certification | -$120,000 | $2,355,000 |
| 30 | Pay and rent | -$30,000 | $2,325,000 |
| 40 | Market test | -$15,000 | $2,310,000 |
| 45 | Production: 14,000 x $120 | -$1,680,000 | $630,000 |
| 55 | Launch campaign, medium | -$80,000 | $550,000 |
| 60 | Pay and rent; launch | -$30,000 | $520,000 |

The order takes 73% of the cash, on the hopeful side of the forecast: a real bet.

**Sales, at $192 received per phone** (every week: `economy.md`, 5.4)

| Week | Sold | Stock left | Received so far |
|---|---|---|---|
| 1 | 2,022 | 11,978 | $388,224 |
| 2 | 1,719 | 10,259 | $718,272 |
| 3 | 1,461 | 8,798 | $998,784 |
| 4 | 1,242 | 7,556 | $1,237,248 |
| 5 | 1,056 | 6,500 | $1,440,000 |
| 6 | 897 | 5,603 | $1,612,224 |
| 7 | 763 | 4,840 | $1,758,720 |
| 8 | 648 | 4,192 | $1,883,136 |
| 9 to 16 | 2,672 | 1,520 | $2,396,160 |
| **All 16** | **12,480** | **1,520** | **$2,396,160** |

**The product's own page**

| Line | Amount |
|---|---|
| Received from sales: 12,480 x $192 | $2,396,160.00 |
| Clearance: 1,520 x $48 | $72,960.00 |
| Production: 14,000 x $120 | -$1,680,000.00 |
| Tooling and certification | -$120,000.00 |
| Prototype test | -$25,000.00 |
| Market test | -$15,000.00 |
| Launch campaign | -$80,000.00 |
| Storage: 79,023 phone-weeks x $0.30 | -$23,706.90 |
| Returns | $0.00 |
| Warranty reserve: 749 x $36 | -$26,964.00 |
| **Product profit** | **$498,449.10** |

Company cash goes from $2,500,000 to $2,848,449: the product profit less five months of pay and rent ($150,000), which stay on the company page. The launch also brings 1,161 fans and 50 research points.

### The same phone at other prices

| Price | Against fair | Score | Demand | Margin a phone | Demand x margin |
|---|---|---|---|---|---|
| $192 | -20% | 7.1 | 18,720 | $33.60 | $628,992 |
| $228 | -5% | 7.1 | 13,828 | $62.40 | $862,867 |
| **$240** | **fair** | **7.1** | **12,480** | **$72.00** | **$898,560** |
| $252 | +5% | 6.8 | 10,231 | $81.60 | $834,850 |
| $264 | +10% | 6.5 | 8,430 | $91.20 | $768,816 |
| $360 | +50% | 4.1 | 1,413 | $168.00 | $237,384 |

Launch costs are the same in every row, so the best score and the best profit sit in the same row. Below fair, extra buyers never make up for the thinner margin. Above fair, the price is punished twice: Value falls and the price factor falls. At $360 with the 14,000 order the launch loses $993,656.

### The same phone at other scores

At $240, order 14,000:

| Score | Demand | Sold | Left | Returns | Product profit | Fans |
|---|---|---|---|---|---|---|
| 3.5 | 2,100 | 2,100 | 11,900 | 158 | -$1,035,038 | -32 |
| 4.9 | 4,620 | 4,620 | 9,380 | 152 | -$668,199 | +125 |
| 6.0 | 8,400 | 8,400 | 5,600 | 0 | -$97,494 | +504 |
| **7.1** | **12,480** | **12,480** | **1,520** | **0** | **+$498,449** | **+1,161** |
| 8.0 | 16,800 | 14,000 by week 10 | 0 | 0 | +$732,813 | +1,680 |
| 9.0 | 21,600 | 14,000 by week 6 | 0 | 0 | +$744,813 | +2,100 |

(Reliability taken as 0.6, 0.9, 1.0, 1.2, 1.5 and 1.8.) Profit rises with every step, so a bad review is never the best earner. With a cautious order of 4,620 the 4.9 still makes $52,185: the forecast is the protection. The 9.0 leaves 7,600 buyers unserved, worth $547,200 of margin, so the re-order is the first decision after launch.

### Rules for honest figures

1. "Profit" means money in minus every cost of that product. Revenue is called revenue.
2. One page per product carries every cost. Pay, rent and research stay on the company page, and the product page says so.
3. Units sold never exceed units made. A re-order is a second, visible line.
4. Every payment has a label, and the labels add up to the change in cash.
5. Every spending screen shows a forecast range before and the result after, in the same unit.
6. The price screen opens at the fair price and shows where it comes from.

Rules 1 to 5 (review); rule 6 (mine).

### Difficulty modes (Later)

| What moves (mine) | Easy | Normal | Hard |
|---|---|---|---|
| Appeal at a score of 5 | 30% | 20% | 15% |
| Start cash | $3.5m | $2.5m | $2.0m |
| First forecast width, in score points | 0.6 | 1.0 | 1.4 |
| Clearance, share of unit cost | 50% | 40% | 30% |

A 7 sells the same in every mode; only weak products fall softer or harder. The score rules, the reasons and the honesty rules never move, and each mode's card lists its numbers before you choose.
