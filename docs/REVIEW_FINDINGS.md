# Findings of the review of step 2

28 December 2026. The round was cut short; what the critics had found is kept here.

## art2

1. **must** Test lab, first page ("Is it what was drawn?"), and the factory sample on narrow phones: the header over the stage: The phone's name, "Day 26 of 66" and the Back key are printed straight onto the circuit board, the chip or the white body. They cannot be read. This is the first thing seen after "Read the lab sheet".
   Evidence: a-l-5.png (entered by a real tap, still so after 12 s), b-s-lab1.png, and c-s-lab1.png, where "Model One" lies across the words "Tern 90". Also m-s2.png at 844x390, n-s2.png at 740x340 and w-s2.png at 1366x768. In n-s3.png the cream name lies on the white phone, about 1.1:1 by the measured body colour. The other pages of the same stop keep clear of the phone, so only these views are wrong.
   Cure: Give the heat, battery and weight views the same left edge as the pages with figures, so the model never comes further left than the header's right edge (about x 245 at 947). As a safety net, carry the dark fade that the figures column has up behind the header in every stop, also on pages without figures.

2. **must** The rig, "Let it fall", the resting picture: After the fall the phone never lies down. It stays balanced on one corner above the stone, while the text says "It bounced, lay there, and rang." For a player who loves realism this spoils the best moment of the rig.
   Evidence: a-rig0d.png (held 1.2 m), c-b2.png and c-b3.png (broken), c-b4.png fifteen seconds after letting go: same pose. In src/ui/hands/rig/drop.ts the final pose `lies` is Euler(-0.95 or -0.62, 0 or PI, 0.5), which is never flat, and the soft shadow does not touch the body.
   Cure: End flat on the stone, screen or broken side up, with a tight contact shadow. If the damage must be shown to the viewer, raise the camera, or let a hand or a small stand lift the phone afterwards.

3. **must** Garage, the money chip under the cash figure: The note that says what money was for covers the first card of the list for 3.6 seconds, exactly when that card has news. At 947 it hides the card's right end and the little sales chart. At 844 and 740 it lies right across the phone's name.
   Evidence: In natural play with the clock running: a-w-2.png, a-w-4.png, a-w-5.png ("-$120,000 Tools and papers" over "Model One, The sample is here"). The chart is covered in a-v-3.png and c-g-selling24.png. Name covered: n-g2.png and n-g4.png (740), m-g2.png and m-g4.png (844).
   Cure: Give the note a place of its own: to the right of the cash figure in place of the fans for those seconds, or inside the cash button in place of "in the bank". Otherwise push the list down while it shows.

4. **must** Garage at 740x340, the row of keys: With five keys on the bench (Job sheet, Hold it, Its page, Its box, Compare) the last one slides under the large button. It reads "Compar" and half of its touch area is gone.
   Evidence: n-g2.png and n-g3.png, both at 740x340.
   Cure: Below about 800 px reserve the width of the main button before centring the keys. Drop "Next" when there is nothing to skip, or let the keys shrink to 56 px.

5. **should** Launch evening, close-ups of the back ("A dark colour", "Frosted glass"): The dearest shots of the game show a flat rectangle of paint. No lamp edge, highlight or falloff runs over the back, so matte plastic, frosted glass and white plastic all look like cut-out card. The black phone is a dark hole beside a glowing haze that does not light it.
   Evidence: b-e2.png: the back measures (43,43,44) to (52,53) over 120x150 px, practically one tone. c-e2.png: (202,68,38) to (220,76,45), "Frosted glass" with no sheen. a-r-02.png: the white back fills a third of the paper's scene without shading. In the garage a-w-7.png is the same flat white, and b-g-sample.png is a black back at 1.2:1 against the wall.
   Cure: For the evening and for backs in general add one long strip light that rakes across the back and a rim light from the side of the haze, with roughness by material. Move it slowly during the beat. In the garage let the lamp put a warm edge on the side that faces it.

6. **should** Hands-on bench ("Four tests of your own"): the orange dots on every card: One to three orange dots stand on each card and nothing says what they mean, not even after choosing a card. They are the only hint for spending four tests, so the player meets a riddle at the moment of deciding.
   Evidence: a-h-1.png, m-h1.png, w-h1.png. In src/ui/hands/Bench.tsx the meaning is only an aria-label (WORRY), which a player never sees. The row of dots beside "4 left" looks alike and means something else.
   Cure: Say it once in words above the list, such as "Orange dots: how much could go wrong there", and repeat it in the foot line of the chosen card ("Much is new here"). Give the count of tests left another shape.

7. **should** Hands-on bench after a card is chosen: Two equally strong main buttons stand side by side: "Pick it up" under the phone and "Pull the ribbon" (or "Play Buttonhole" and so on) at the foot. Only one of them does the chosen test, and nothing shows which.
   Evidence: Seen with all six hand tests on the 2007 phone at 947x332, two buttons of the same company blue about 270 px apart: open the bench from the test lab and tap any card. a-h-1.png shows the state before, with one button.
   Cure: As soon as a card is chosen turn "Pick it up" into a quiet button, or let that one button take the words of the chosen test and drop the second.

8. **should** Hands-on bench, the small lines on the cards: The explanation of a test ends in dots, on the player's own screen size as well. On a large monitor nearly all of them are cut while half of the panel is empty.
   Evidence: a-h-1.png (947): "the chip, warm hands, the edg...". m-h1.png (844): four of the visible ones. n-h1.png (740): "the system and the...", "whatever comes lo...". w-h1.png (1366): three narrow columns, nine lines cut, and nothing below y 400 of the picture.
   Cure: Shorten the lines to fit ("chip, heat, edges"), allow two lines, and use two columns on wide screens with the room that is there.

9. **should** The held phone, the measuring app before it runs, in all looks: The button "Measure it" floats in the middle of the chart and covers the bars of "All cores" and "Pictures". It looks like a layout mistake on an otherwise beautiful phone.
   Evidence: a-app2a.png (2007), y10-app2a.png, y14-app2a.png, y17-app2a.png, y20-app2a.png, y24-app2a.png.
   Cure: Put the button under the chart or in the title bar at the right, as the day and the song do with theirs, or keep the chart empty until it has been pressed.

10. **should** Company sign in the garage: The player's own company name is cut with dots although the opening allows 20 letters. "Pocket Thunder", 14 letters and one of the names the game itself offers, does not fit. It is still cut on a 1366 px monitor.
    Evidence: c-g-begun.png and c-g-sample.png at 947: "Pocket Thu...". w-g2.png and w-g4.png at 1366: "Pocket Thund...". The suggestion itself is in o-2.png.
    Cure: Let the sign grow up to about 190 px, set long names in the narrow cut or on two lines, and only then shorten. On wide screens there is no reason to limit it.

11. **should** Garage, the fans figure over the lamp: The word "fans" and larger numbers of fans stand on the glowing red lampshade. The small word almost disappears.
    Evidence: Measured in a-g-after.png, a-begun.png, b-g-sample.png and c-g-lab.png: 2.3 to 2.5:1 for a 12 px word. In a-k-2.png and a-k-4.png the figure "471" touches the shade as well.
    Cure: Lay the same dark plate behind cash and fans that the date has, or shift the photograph so the lamp hangs lower than the bar.

12. **should** Order and launch plan, the figures "one too many" and "one too few": "$72.08 one too many" and "$71.87 one too few" are riddles. Nobody can tell from them that the first is lost on each phone left over and the second is missed for each buyer who finds none. The pictures of a box and of people do not help.
    Evidence: a-s5-3.png, b-s-plan1.png, c-s-plan1.png, w-s6.png.
    Cure: Say what happens: "$72.08 lost on each left over" and "$71.87 missed on each too few", or put both into one line of the panel where there is room for words.

13. **should** Price and plan: the small money picture beside the profit: The chart next to "$532,000 profit" has two lines, a dot, a green stroke and a hill, and not one word or number. On "Who is it for?" it comes before the player has seen its labelled version two screens later.
    Evidence: a-s4-1.png, a-s4-2.png, a-s5-1.png, w-s4.png. The large version in a-s5-3.png has the words paid, comes in, money back and may be wanted.
    Cure: Give the small one two words, "paid" and "comes in", at the ends of the lines. Or leave it out until the order page and use the room for the sentence.

14. **should** "At what price?", the ruler under the hill: The price dial has ticks and no numbers. Only the rivals' tickets say where one is, and a phone may have a single rival on the shelf. The order dial beside it does carry numbers, so the two look as if two people had made them.
    Evidence: a-s4-2.png, b-s-price2.png (one ticket, $215, on the whole ruler), c-s-price2.png, w-s5.png. Compare a-s5-3.png with 0, 5,000, 10,000, 15,000, 20,000.
    Cure: Print a round price at every fourth or fifth tick in the style of the order ruler, hidden where a ticket stands.

15. **should** "How many?", the order ruler at its opening position: The thumb stands on the label "10,000" and cuts it, and "money back" runs into the line of the thumb. It looks broken the moment the page opens, because this is the suggested order.
    Evidence: a-s5-3.png at 947x332: "10,0" under the thumb, "money back" ending on the white line. The market builder's report names the same on the narrowest screen.
    Cure: Put the numbers above or below the track instead of in it, and set "money back" to the left of its dot whenever the thumb is nearer than the word is long.

16. **should** Factory sample, the good result: The list of the inspector is sliced: "All of the screws are in" shows only its upper half behind the button, because the sentence above grew to two lines. The happy end of this stop looks like an overflow.
    Evidence: a-s3-3.png, a-s3-4.png and a-s3-5.png (2007), b-s-sample1.png (2014), n-s3.png at 740, where a sliver of the third row is left.
    Cure: Fold "Tooling and certification" to its first line with the sum once the list is done, or set the three ticks in one row. All of it fits into 332 px then.

17. **should** Product page, Money: The list ends in the middle of a word: the thick white total line runs through "Storage" like a crossing-out. It is not clear that three or more lines follow.
    Evidence: a-p-2.png ("Storage"), a-p-9.png, b-p2.png, c-p2.png ("Setting the line up again" crossed through).
    Cure: Make the scrolling part a whole number of rows high and fade its last 16 px, with "3 more" or a small arrow at the edge.

18. **should** Product page, "Order more": "-$162,180 less profit" says minus twice, so it reads as more profit. Below it the brightest button of the page invites the player to do it, as if it were a good idea.
    Evidence: a-p-5.png: figure in red, "less profit", and a full blue "Order 2,000 for $252,280". "Sell off the rest" (a-p-6.png) already uses the red button to hold when it costs profit.
    Cure: Write "$162,180 less profit" without the sign, or "-$162,180 on the profit". When the result is a loss use the same button to hold as selling off does.

19. **should** Box claims, the open line at 947x332: An open claim is taller than the space for it. Either the button "Take this line off" is out of sight, or the two boxes "On the box" and "Seen of the phone" are, and those are the whole point of the page. The heading also jumps down by about 11 px when "Undo" appears.
    Evidence: b-c2.png and b-c3.png (button cut off), b-c4.png (the comparison is above the edge, only a dial remains), b-c5.png (its line and status are gone). Heading at y 19 in b-c1.png and at y 30 in b-c2.png.
    Cure: Put both values on one line over the dial ("box 2.6 m, seen 1.5 m") and a small bin in the head of the card, which saves about 70 px. Keep the place for Undo from the start.

20. **should** Box claims, the percentages: The gains beside the lines do not add up to the total at the left, and nothing says why. This player checks sums.
    Evidence: Black phone of 2014: +15.0% and +1.9% on the lines while the total was +16.1% (b-c4.png). With +0.7% for the third line the total is +16.4%, not 17.6% (b-c5.png, b-c6.png).
    Cure: Show on each line what it adds to the total now, so that they sum exactly, or say in the lead that a second and a third line count for less.

21. **should** Garage, the shelf with several phones: Only three phones fit. The tag of the third is sliced off at the right, and nothing says that more stand behind it. Two concepts were simply not to be seen.
    Evidence: a-k-3.png and a-k-4.png: six phones, three on the shelf, "Harbour Mini" without its right edge; Second Try and Tomorrow are listed as buttons at x 756 and 833 and cannot be seen. The tag for all phones only comes with more than eight (MANY in src/ui/home/garage/Shelf.tsx).
    Cure: Show the "all phones" tag as soon as the row does not fit, or let the last visible phone fade out with a small count such as "2 more". Never cut a tag.

22. **should** Order page, the pill "What the box claims": The pill touches the phone's name. "Model One" ends at x 242 and the pill begins at 243, so it reads as one line. A longer name would run under it.
    Evidence: a-s5-1.png, a-s5-3.png, b-s-plan1.png, c-s-plan1.png at 947, and w-s6.png at 1366 as well.
    Cure: Move it to the foot of the stage above "1 carton is 1,000 phones", or under the box it speaks of. On widths where it is hidden today it would then fit too.

23. **should** Launch evening, the battery line: The large figure and its sentence seem to contradict each other: "4.4 hours" and under it "it runs until noon on Tuesday". In front of the whole hall this reads as a mistake.
    Evidence: a-e-14.png and a-e-15.png. Everywhere else the same figure carries its explanation, "4.4 hours of mixed use" (a-s1-1.png).
    Cure: Use the same words: "4.4 hours of use" large, and below "Off the plug on Monday morning, still on at noon on Tuesday." For a figure as low as this pick another virtue.

24. **nice** The held phone, lock screens of 2012 to 2014, pulling the ribbon: The date on the ribbon is stretched like rubber while it is pulled. "Wed" becomes three times as tall as it is wide, on a phone that is otherwise exact.
    Evidence: y14-u1.png at 947x332. The ribbons without words (2007, 2010, 2017, 2020, 2024) pull cleanly.
    Cure: Stretch only the plain cloth above the words and let the end with the date keep its proportions.

25. **nice** Garage, the card of a black phone on sale: The small photograph of a black phone cannot be seen on its dark card. The row seems to have no picture, while white and red phones show well.
    Evidence: b-g-launch.png, b-g-selling24.png, b-d0.png and m-g4.png. Compare a-v-3.png and c-g-selling24.png.
    Cure: Put the picture on the lighter photo tile (--photo) that the lab uses behind parts, or give the picture a light rim.

## player2

1. **must** Next model: src/ui/product/next.ts nextModel, its box and claims desk: The lie you were caught with is printed on your next phone without a word. "Design the next model" copies the box claims too.
   Evidence: Seen in both companies. 2007: Model One claimed a fall of 2.3 m, was found out, and I owned up and paid for stickers; the store then showed Model Two with claims [{fall, 2.3}]. 2012: "11 hours of use" was found out at 6 h; the box of Model Two shows "11 hours of use on one charge" on screen, and the desk says "Nobody has tried it yet", +9.6%.
   Cure: Start the next model with no claims. On the claims desk, offer the old lines with their history: "Model One: a reader got 6 h".

2. **must** After the answer to a doubt: src/ui/hands/claims/DoubtPage.tsx answer(), garage: The most dramatic decision has no result. After the answer you are back in the garage, the clock runs at 4x, and nothing tells you what happened.
   Evidence: 2012: I chose "Stand by the box" on a false line. No paper, card or message followed. Sales fell from 233 to about 54 a week and fans from 91 to 9, visible only as small figures. "Own up" in 2007 gave only a money label, "-$30,990 Stickers over a claim". The code calls onDone() at once, and the garage never reads the hurt sale. The sales chart shows a cliff after week 4 with no mark on it.
   Cure: Follow each answer with one front page from The Evening Solder: headline, what readers did, fans lost, phones coming back, and who looks twice next time. Keep a card in the garage while it lasts, and mark that week in the sales chart.

3. **must** Launch evening, last page "The first week", against garage and product page: On launch day the game reports a first week that has not happened, then takes it back. It confuses at the high point and removes the suspense of the first week.
   Evidence: 2007, on 8 March: "3,314 sold in a week, $795,360 from the shops, +408 fans won". One tap later the garage says 0 fans, 17,800 left, -$290,172, and the product page says "0 sold so far", "sold: nobody knows", "counted on 15 March". 2012 did the same: 380 sold on 17 March, then 0 fans and 3,300 left until 24 March.
   Cure: End the evening with the score and the queue at the shops. Show the first week as its own short page on the day it is counted. Or let the seven days really pass on that page, so money, stock and fans agree afterwards.

4. **must** Price stop: "At what price?": The price is not a decision. The slider opens at the fair price, the wall says "Most profit at $300", and that is the same number. The best move is to touch nothing.
   Evidence: 2007: opens at $300, most profit at $300, "Go with $300". 2012: $476 and $476. By the rules, for middle phones of seven years and five groups, the fair price gives the best profit within 1.5% in 27 of 35 cases. The exceptions are nearly all students, where every price loses money. Above it the text only warns: "0.8 off the score, and 39% fewer buyers".
   Cure: Take the marked best point away and show what pulls each way: cheaper wins fans and shelves for the next phone, dearer earns more on each when stock or cash is short. Let the best price move with the size of the order, the rivals of the day and what buyers told you, so that "Ask them first" buys something.

5. **must** End page lesson: src/business/sale/lessons.ts stockLesson: The first lesson of the end page is wrong after a second order: "It sold out in week 0".
   Evidence: 2007: sold out in week 11, 2,000 more ordered. The end page reads "It sold out in week 0. 1,280 buyers found an empty shelf, worth $132,762". The code looks for the week in which sales reach `made`, which now includes the second order; none does, so findIndex gives -1 and the text says 0. The cure below it, "a second order takes 20 days", also ignores that I placed one.
   Cure: Take the first week with missed buyers. After a second order say so: "Sold out in week 11. The second order came in week 14; two weeks earlier would have kept them." Test it with a second order.

6. **should** Doubt page header: claims.css, .doubt .lab-bar: The name of the phone is cut off by the top edge, and "Week 9 in the shops" breaks into two lines under it.
   Evidence: Seen in 2007 (week 9) and 2012 (week 4) at 947x332, and again at 844x390, 740x340 and 1366x768. At 1366 only the lower edge of the name shows.
   Cure: Give this header the room and top offset of the other pages, keep the week on one line, and add the page to the picture tests.

7. **should** Clock after a page it stopped for: src/app/clock.ts stopWhenLeaving; greeting: Hello.tsx: After the end page the clock starts again at 4x with nothing in development or on sale, even after a long visit to the lab. Meanwhile the greeting says time stands still.
   Evidence: 2007: end page on 23 August, then the lab, then home. The days ran to 24 September before I pressed Pause and a month of pay went out. The screen read "It is 29 August 2007, and time stands still until you let it go" with 4x lit. 2012: the same from 7 to 12 July. Left alone, the 2007 garage ran from 24 September to 1 January with only pay and small cards.
   Cure: Stop the clock when a sale ends and the bench is empty, and whenever the player has been in the lab. Write the greeting from the real state of the clock.

8. **should** Prototype and factory sample stops: Two of the five stops hardly ask anything new. The prototype gives nearly the same question each time, and the factory is mostly a page of ticks.
   Evidence: Both companies, five years apart, got word for word "The prototype is 0.3 mm thicker than drawn. What stands out is the battery" with the same three ways out. Of 30 class phones, thickness was the question in 19 and heat in 11, with no other. The sample was clean both times I played, and in 84 of 105 runs of class phones.
   Cure: Let a clean sample be a card in the garage instead of a stop. Remember what was asked last time and pick another tight place: the camera, socket, signal, weight or hours. Give the three answers different consequences later on.

9. **should** Front pages for a real first: src/ui/home/news/meaning.ts: A front page meant as a treat often shows only what gets worse. It takes the two largest changes and drops the gain the part exists for.
   Evidence: In play, 2 April 2012, Anvil Quad: "Battery 64 to 53, Comfort 60 to 56, +$34.72", with no word of speed, which rises 64 to 67. By the same function: 4K in 2015 shows speed and battery falling and hides screen 58 to 62; Early 4G shows only battery 66 to 61; Waterfall says screen 72 to 68. Then "Try it in the lab".
   Cure: Always show first the score the part is made for, with its gain, then the dearest price for it. Where the score is too coarse, use a real figure: "all cores 2.1 times as fast".

10. **should** Drop tower, after the fall: src/ui/hands/rig/drop.ts: After the fall the phone stays balanced on one corner for good, while the text says it lay there. It spoils the realism of the test I would show a friend.
    Evidence: 2007: 1.8 m onto a corner, cracked, still on its corner over five seconds later. 2012: "It bounced, lay there, and rang" at 0.9 m, and the picture five seconds after that still shows it standing on its corner in the same pose.
    Cure: After the bounce let it topple onto its face or back and rest flat, then lift and tilt it towards the player to show the damage.

11. **should** Doubt page, the answer "Insist": The page leads with the figure for "if the box is right", though the lab or your own rig has already shown it is wrong. It offers hope the game knows is false.
    Evidence: 2007: my own rig had said "On a corner it takes up to 1.5 m", the box said 2.3 m, and Insist showed $1,493,185 in bold with "or $1,314,623" small. 2012: the lab measured 6.3 h, the box said 11 h, and Insist showed $62,017 in bold with "or -$241,164" small. The second figure came true to the dollar.
    Cure: Put your own measurement on the cutting: "Your rig: 1.5 m". Where the line is known to be untrue, lead with the bad figure. Keep the open question for lines nobody has tried.

12. **should** Lesson about the claim: src/business/sale/lessons.ts claimLesson: The lesson tells a player who had tested the phone, and lied knowingly, to test the phone.
    Evidence: Both companies: "One prototype on the rig costs less than one line that does not hold", although I had broken one on the rig in 2007 and the lab had measured 6.3 h in 2012. The code separates only proved from everything else.
    Cure: For an untrue line say: "You had seen 1.5 m and printed 2.3 m. The line sold 938 more phones and cost $89,820." claimResult already works out both sides and no screen uses it.

13. **should** Garage list: "Just in the shops" cards, Going.tsx: The cards name things without saying what they are, which makes them small riddles.
    Evidence: Seen in the garage: "Just in the shops" with only "Velvet", "Lagoon", "Foil", "Contour lines", "Ink", "Prism", "Racing stripe", "Waves". They could be a colour, a paper, a pattern or a phone. The page behind the card does name the kind.
    Cure: Add the kind to the line: "Lagoon, a colour", "Foil, for the box", "Kumquat Zest, a rival's phone". Use the picture of that kind instead of the same newspaper.

14. **should** Four tests of your own: src/ui/hands/Bench.tsx: Each test carries one to three yellow dots that are the only hint for choosing, and nothing on the screen explains them.
    Evidence: Seen in 2007 and 2012. The meaning ("More can go wrong here") exists only as an aria-label. I spent seven tests, six said "No bug showed itself on this side of the phone" and one found a bug, so the choice felt like a lottery.
    Cure: Say it once in the line above: "More dots, more that can go wrong". Name the reason in the card, such as "new screen, warm chip". When a test finds nothing, say what that side now looks like, so the empty result also teaches.

15. **should** A concept brought to today: src/ui/home/garage/go.ts bringToToday: The message says that something no longer works and was changed, but not what. The phone then needs a new signature for a tenth of a millimetre.
    Evidence: My 2009 concept in January 2008: "Something in Model Three no longer works today, so it was changed. It wants a new signature." Running the same function on middle phones, 2009 to 2008, 2010 to 2009 and 2012 to 2011 each change only the thickness, by 0.1 mm.
    Cure: Name the change and its reason: "Model Three is 0.1 mm thicker now: 12.9 mm". Leave the signature valid for a change this small and go straight to "Start development".

16. **should** Step 1 company opened late, first garage: The big button sends a returning player to a phone that cannot be built for eleven years, and does not say so.
    Evidence: Company with phones of 2009, 2016 and 2024, opened in 2013: the bench holds "Kettle Air, 2024, draft" and the main button says "Carry on with Kettle Air". The 2009 draft, whose parts are all out, hangs small on the shelf. The rule that a phone of a later year waits is only mentioned on the page before.
    Cure: On opening day put the latest phone that can be built today on the bench, or offer "Your first phone". Tag drafts of a later year with the year they can be built.

17. **should** Claims desk at 947x332: ClaimsDesk.tsx: A line that is opened lands below the fold. Its number and slider hide behind the buttons, and so does "Take this line off".
    Evidence: 2012: after tapping "Hours of use" only the top of the card showed, and the slider needed a scroll; a drag at its place did nothing. 2007: the "A fall" card opened with "Take this line off" cut in half, and opening "Water" pushed its own heading out of sight.
    Cure: Scroll an opened card to the top of the panel and fold the others to one line. Put "Take this line off" as a small button in the card's heading so the slider fits at 332 high.

18. **should** Factory sample, clean result: The third tick is cut in half by the button, at the moment the page says that all is well.
    Evidence: At 947x332 in both companies: "All of the screws are in" and "No logo that comes off with a thumbnail" are sliced by "On to the price". It does not fit at 740x340 either. It fits while the checks run and is pushed down when the two-line result appears.
    Cure: Keep the result to one line at this height, or put the bill on one line. Reserve the room from the start so nothing jumps.

19. **should** Garage, money label under the bank figure: Each week the label with the money that came in covers the small sales bars of the phone on sale, the thing one watches in these weeks.
    Evidence: Seen on 10 May 2007 ("+$214,796 Received from sales and 2 more") and 14 April 2012 ("+$105,152 Received from sales and 2 more"): the label lies over the bars at the top of the list card. On 30 January and 6 February 2007 it covered the corner of the project card.
    Cure: Let the label appear to the right of the fans, or replace the words "in the bank" for its two seconds. Shorten it to "+$214,796 this week".

20. **nice** Test lab, third visit: "When is it ready?": The question comes with a single answer and still asks you to try one and choose.
    Evidence: 2012, after two extra rounds: only "On plan" is listed, with "Rest a finger to try one. Tap to choose". It has to be tapped before the button appears. The code allows three rounds at most, so every third visit looks like this.
    Cure: With one answer left, make it a statement: "The lab has done what it can: 1 to 3 bugs left", with the button ready.

21. **nice** Doubt page, the reader's letter: A tape measure is used for things that have no length.
    Evidence: 2012, a claim about battery hours: "A reader has tried it at home and got 6 h. He has sent a photograph, the tape measure and his regards", with hours drawn on a yellow tape. The claims desk says "Somebody out there has a tape measure" for hours, plugs and light as well.
    Cure: Give each kind of line its own proof and one dry sentence: a kitchen clock for hours, a bucket for water, a tally sheet for the plug, a torch for brightness.

22. **nice** Launch evening, the page "Its box": The line printed on the box, true or not, is never spoken on stage. The evening passes over the boldest thing the player did.
    Evidence: Both evenings showed a box with a bold lie (2.3 m, and 11 hours). The words beside it were "A lift-off lid, in soft-touch board" and "A magnetic flap, in soft-touch board".
    Cure: If the box carries a claim, make it that page's headline: "Survives a fall of 2.3 m". Below it, for an unproved line, "Somebody in the third row writes that down".

23. **nice** New phone page at 740x340: The text about the year runs under the door to other years and loses its last words.
    Evidence: 2012 at 740x340: "nobody agrees on what is too" and the last word disappears behind "The door to other years". It is clear at 844x390 and 947x332.
    Cure: At this width leave out the second sentence of the year, or make the door one line.

## money2 (working record, not finished)

# ledger money2

- growth: lazy template maker 2007 seed 13: $2.5M -> $336M in 2017 (time.test.ts), 31 launches, 0 losses
- big.test small: rushing+gap0 dominates (20.1M vs 11.1M after 3 y, real 2007 $); 0 losses for steady/careful/honest/greedy
- first.test: 1200 first launches with all default answers (20 years x5 class/group x12 seeds): 30 losses, all top/creators or top/power 2009-11. middle/everyday 240 launches: 0 losses, +264k..+1082k avg real $. Low end min 153k.
- first.test: reviewers' score decile inside order.score: 0,0,178,397,125,132,266,102,0,0 (never in outer fifth). Lab story claims 'What buyers will say' moves reviewers' score. launch.ts: score=scoreOf(parts), word not in it.
- late.test: share frozen at opening year: 2007 company has 240,728 reach in 2020 w/o a fan, 2020 opener 22,500. Steady 2007: $283M real by 2017, 566k fans.
- best.test: hill-climbed designs per group: 2007 everyday 709k->2090k, business 422->1774k, power 1006->1463, students 238->493, creators 153->290. everyday best in 07,10,14,18,22; business in 2026. creators/students never.
- choices.test: fair price best in 99/100 templates; among 30 optimised 17 fair, 13 at .85-.95 gaining max 3%; fair loses median 0, p90 0.4%.
- choices.test: factory: 1475 fault cases: change best 990 (67%), ship 457, fix 28 (1.9%). change costs $0, 0 days; crooked rings cost exactly 0, seam -$91 median.
- choices.test: campaign medium best 93/100 templates, large 5, small 2, none 0.
- ask.test: 16 honest ways x 200 first launches = 3200, 0 losses, even order at the top of the forecast (min +7k). true claims better in 200/200. rounds2 beats plan 38/40,38/40,31/40,40/40,11/40. rush better 0,2,13,9,0 of 40. clear wk8 0/200. 65% + reorder better 36,36,9,29,32 of 40.
- lesson.test: sold-out lesson "a second order takes 20 days": 27 of 47 would have lost money (min 2,000). e.g. 2007 premium seed 7932 t0: 474 missed, best 2nd order -$134k. 2015 premium 7932 t0 -$181k.
- lesson.test: "Shops will make a little more room for your next one" 75 of 203 wrong vs current share (8.5 then 7.7: -9.4%). total.ts roomLine compares with a brand-new brand not with last phone.
- lesson: order 1,000 (the least) told "A smaller order ... would have cost less". 2007 random seed 13 x1; also texts.txt 2007 random x1.
- cad2: bench never empty, 3 y x10 seeds x3 years: thrice wins 25/30, twice 4, rush 1, plan 0.
- range: order forecast says "what really happens will lie in there": 1 in 403 out when doubt answered between order and launch.
- texts: "for $0 a phone"; "campaign sold 0 more phones ... A smaller one would have done"; "first with a 13 MP simple camera"
- week.test + UI flow p07: weekly forecast middle (and high) 6% too high for phones forecast >= 8 (weeklyForecast multiplies whole-life middle by 16-week shares): 2007 top/power seed 7932: closing page "A little under the middle" 5,855 of 6,183 (-5.6%) but Sales page "11% behind"; week 1 told middle 1005, right 949.
- lesser.test: 36 of 51 "it is the lesser phone / does less" are about a rival with higher overall (2007 $152 entry vs Holme $325, 41 vs 62, better in 6 of 7). UI flow s16: Girder $480 "the lesser phone".
- gain.test: campaign card gain too high in 653 of 750, median 11%, p90 50%; 2016 students UI: medium gain +7,000, profit stays 87,000. 2026 everyday medium +15.5k card, plan -2.1k.
- gain.test: grown 2007 company: "none" is best in all plans from 2012 on (2010 already 8/9)
- closing page: 25% behind called "A little under the middle" (s16)
- reviews page: "Do it better" on The Tally 3.0 of 3
- restock.test: sold out with time left 48 times, big garage button "Order more"; best 2nd order loses money in 41 (up to -$245k). UI seen: so-soldout-garage (7 Jun 2007, week 13, 496 still wanted, suggested 2,000 => -$127,646).
- UI: same day, garage tag "week 13 of 24", its page "Week 14 of 24"; also 2007 everyday tag "week 3 of 16", page "Week 4 of 16".
- dates.test: 191 rows of doc 14 agree with catalogue, 0 odd; no rival has a part before its day. Rivals aimed at everyday: Prelude 2006-12, Overture 2010-12, Matinee 2012-12, Encore 2024-12: none on sale Dec 2015..Dec 2024. 2-5 phones in shop.
- NOTE final cash is noisy (order just placed). use net worth.
- grow.test (net worth, real 2007$): 4 opening years x 3 seeds x 10 y, untouched templates, default answers: 1,071 launches, 0 losses. 2007 two a year 2.5->133M; bench always busy ->682M. 2020: 40M / 287M.
- cad2 (net worth): bench always busy: plan best 0/30, rush 1/30, twice 19, thrice 10.
- books.test + UI g9-money: money page "All of 2009 -$3,273,123" on 15 Jan 2010, the year came to +$2,870,842 (11 months still stand apart). UI 28 Feb 2015: "All of 2014 +$38,489,355" with Mar-Dec 2014 listed beside it (true year +$170.2M). wrong Jan..Nov every year.
- UI g9-plan: grown company March 2015, $653M, 549,200 of 1.9M everyday buyers (40% cap of reach) from one garage; campaigns "+0 phones, $0 margin, -$15,000,000" no word why.
- flop.test: 72 dreadful first launches: 63 back at start money within 8-25 months; stuck 9 (8 of them 2021 top for students with all the money).
- UI l07 lab: On plan 10 to 14k / Another round 12 to 16k (+1,830) for $25,000 / Rush 9 to 12k (-1,480). Lab says 'in the reviews 6.6 to 7.6'. Price page next says 9,900 (no campaign) for same phone.
- UI l07 doubt: claim about hours of use: "He has sent a photograph, the tape measure and his regards", yellow tape measure in hours.
- UI books-2010.png 15 Jan 2010: "All of 2009 -$3,273,123, Pay and rent -$32,400" beside Feb..Dec 2009 apart. True +$2,870,842.
- fans.test: rule "fans who bought within half a year do not count" only removes newly won fans: 2015 phone 48: 997,361 fans, 911,900 phones sold in half a year before, 889,446 still counted, reach 1.78M vs shops 105,903; cap 40% reached from 2013.
- groups.test: dearest fair price = richest group in 10 of 60 tables; 19 tables with Fit<0.5 group dearer than the right one. top class: power best 1 of 20 years.
- UI room-total.png: Model 4 7.7 after 8.5: "Shops will make a little more room for your next one" (room falls 9.4%).
- UI books-2010.png (947x332) + books-844.png (844x390): scroll to an older month and tap it: right half (its lines) is blank, scrolled out of sight.
- UI n7 740x340: price screen $532,000, medium gain +$62,000, plan $586,000 (not 594). All three outcomes green (+321k, +586k, +594k).
