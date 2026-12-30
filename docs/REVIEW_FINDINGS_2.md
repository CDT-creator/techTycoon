# Step 2 review · CDT-creator/techTycoon

`claude/bold-noether-9adde9` · [`a153fdc`](https://github.com/CDT-creator/techTycoon/commit/a153fdc4fb24c972082fb1920fe88f1a08daaa7b) · **25 new findings** · 14 must · 11 should

**Reproduction setup** — Touch checks used Chrome mobile emulation at 947 × 332 CSS pixels. On Windows, the browser checks used an external Vite configuration to resolve the three component imports in finding 2. Timings are from desktop Chrome.

For seeded cases, use `startGame` and `untilStop` in [src/business/testing/play.ts:25–51](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/business/testing/play.ts#L25-L51) with `answerOnce` in [src/business/testing/play.ts:88–91](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/business/testing/play.ts#L88-L91). Unless stated otherwise, start in 2007 with a Middle phone for Everyday buyers. Choose the second prototype answer when needed, then On plan. Accept a clean sample or choose Fix. Use $240 and a Medium campaign.

- For `model1`, use `signed({ ...template(year, tier, '01-01'), aim: 'everyday' }, 'model1')`.
- For `m2`, `m4`, `m6` and `m7`, set the corresponding `id` on `middle(2007)` from [src/business/testing/phones.ts:20–26](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/business/testing/phones.ts#L20-L26). Display names in the examples use Model One.

## 1. **must** Importing a save code loses the entire trading history

**Repeat** — Launch a phone, place an order for a second model and open Your companies from the company sign. Choose Save code, then Use a save code in an empty slot. Paste the code and confirm. In a ten-year run, the 1 January 2017 save held $874,831,203.15 and 58 launches. The imported slot offered Opening day and $2,500,000. The import kept all 59 designs and the diary entry for 467,000 phones, but lost that order, the calendar, cash and products. The original slot was intact.

**Cause** — [src/ui/home/saveCode.ts:9–13](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/home/saveCode.ts#L9-L13) omits `business`. The round-trip test at [src/state/business.test.ts:370–378](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/state/business.test.ts#L370-L378) bypasses the encoder entirely.

**Cure** — Share the local save serializer, including the packed business, version and settings. Test `saveCode → readCode → addGame` with a sale and an active order. Continue to accept older codes without a business.

## 2. **must** Conflicting filenames block startup and builds on Windows

**Repeat** — On a case-insensitive Windows volume run `npm ci`, `npm run typecheck` and `npm run dev`. Open the site. TypeScript reports TS1261, TS1149 and missing exports. Chrome shows a blank page because `Cartons.ts` has no export named `Cartons`. The default browser test command also stops at the build.

**Cause** — [src/ui/home/garage/Garage.tsx:19–28](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/home/garage/Garage.tsx#L19-L28) imports `Cartons` and `Going`. [src/ui/project/Lab.tsx:21](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/project/Lab.tsx#L21) imports `Pins`. For all three, a lowercase `.ts` module shares the component’s filename stem. The resolver finds it before the `.tsx` component.

**Cure** — Give the helpers and components distinct names, update all import sites and run the build on Windows.

## 3. **must** The order button can charge for 11,900 phones while showing 3,600

**Repeat** — Use seed 1, `m7`. On “How many?”, type `3600` over the suggested 11,900 and hold the order button directly, without pressing Done. The order is for 11,900. To see the label change, repeat with `m2`. Start holding the original order, then tap the ruler with another finger 100 ms later. The button changes to 3,600 for $432,468. The debit is $1,429,547.

**Cause** — [src/ui/lab/DialTyped.tsx:31–37](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/lab/DialTyped.tsx#L31-L37) commits an edit on blur. The timer at [src/ui/project/market/Press.tsx:31–42](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/project/market/Press.tsx#L31-L42) retains the earlier quantity captured by [src/ui/project/Plan.tsx:78–87](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/project/Plan.tsx#L78-L87) even as the label updates.

**Cure** — Finish the edit before accepting a hold. Cancel a pending hold if the quantity, campaign, cost or eligibility changes. Require a fresh hold on the displayed terms.

## 4. **must** Dragging off a hold button still buys or liquidates stock

**Repeat** — On the Medium plan for 11,900 phones, press “Hold to order” at about (777, 302). After 140 ms slide to (537, 182) and keep the finger there past 1.1 seconds. The order goes through before the finger lifts. On the Sales page after week one, the same gesture on “Hold to sell off” liquidated all 9,605 remaining phones. Rotating to portrait during an order also let it complete behind the turn-phone prompt.

**Cause** — [src/ui/project/market/Press.tsx:35–46](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/project/market/Press.tsx#L35-L46) and [src/ui/project/market/Press.tsx:57–60](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/project/market/Press.tsx#L57-L60) rely on a leave, lift or cancel event. With implicit touch capture the finger can leave the button without generating a leave event.

**Cure** — Track the initiating pointer and check its position against the button bounds on movement. Cancel on exit, lost capture, page hiding or a change of orientation that covers the control.

## 5. **must** Comparing a rival silently replaces the player’s price

**Repeat** — Use seed 1, `m4`. On the first visit to “At what price?”, leave the $240 ruler untouched. Tap the centre of the $160 Zest ticket, then go Back. The saved price is $160. The projected $532,000 profit has become an $80,000 loss.

**Cause** — [src/ui/project/market/PriceShelf.tsx:70–90](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/project/market/PriceShelf.tsx#L70-L90) stops only the rival’s pointer-down event. [src/ui/kit/useSlide.ts:71–78](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/kit/useSlide.ts#L71-L78) treats the unmatched lift as a tap on the ruler. [src/ui/project/market/usePricing.ts:26–29](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/project/market/usePricing.ts#L26-L29) saves it.

**Cure** — Accept moves and releases only for a pointer that started on the ruler. Clear its ID on release or cancellation. Test comparing a rival before the first drag.

## 6. **must** Two idle price screens keep overwriting the same save

**Repeat** — Use seed 13, `model1`. Open the same slot at “At what price?” in two tabs. In A type $235, press Done and wait for sync. In B do the same with $250. Stop touching both. A stays at $235 and B at $250. The newest slot record alternated between those prices from revision 17 through revision 22 without a conflict prompt.

**Cause** — [src/state/keeper.ts:521–530](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/state/keeper.ts#L521-L530) follows the other tab’s save while keeping the screen open. [src/ui/project/market/usePricing.ts:23–29](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/project/market/usePricing.ts#L23-L29) retains the last local preview and writes it again whenever the incoming price differs.

**Cure** — Save only on a local edit or release. Clear the preview once saved and invalidate it on a remote update. Test that both tabs converge and idle revisions stop increasing.

## 7. **must** The game accepts a stock order without securing its recovery copy

**Repeat** — Use seed 13, `model1`. Order 11,900 on day 51, launch on day 66 and order 2,000 more on day 73. Restore the newest “Before ordering” copy. It returns to day 51 with no products, undoing the launch and trading week as well as the reorder.

The same guarantee fails on a first order under storage pressure. Save at the day 51 plan with both slot records populated. Set `FakeDrawer.limit` to `drawer.size + 1300`, order 20,000 with no campaign, save and reopen. The new order persists with no warning. Only the signing copy remains.

**Cause** — [docs/ARCHITECTURE.md:321–324](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/docs/ARCHITECTURE.md#L321-L324) promises a copy before every stock order. [src/state/business.ts:237–253](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/state/business.ts#L237-L253) skips the backup for reorders and proceeds on first orders even when [src/state/keeper.ts:442–451](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/state/keeper.ts#L442-L451) cannot store it. [src/ui/home/garage/goBack.ts:7–15](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/home/garage/goBack.ts#L7-L15) restores whatever matching copy remains.

**Cure** — Give both order paths one commit step. Validate the order, make and verify the protected copy, then post the debit. On failure, keep the order open and explain how to free space. Check that undo restores the exact pre-purchase date, products and balance.

## 8. **must** Immediate clearance lets a false claim escape refunds and fan losses

**Repeat** — Use seed 3, `model1`. Claim a 2.3 m fall and order 5,700. On 29 March, after 5,683 sales, choose Insist → Stand by the box. Keep time paused and open Its page → Sales → Sell off the rest. Clearing the last 17 leaves 529 fans, zero refunds and $148,385.91 profit. Letting the sale run instead produces 322 returns costing $46,351.90, 180 fans and $104,445.12 profit. The comparison screen attributes the $43,941 difference to storage and repairs. The deferred penalties can also be skipped after Own up or Say nothing.

**Cause** — [src/business/trials/claims/index.ts:125–140](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/business/trials/claims/index.ts#L125-L140) stores the consequences. [src/business/sale/week.ts:109–124](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/business/sale/week.ts#L109-L124) first applies them in the next sales week. [src/business/decide.ts:237–257](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/business/decide.ts#L237-L257) can close the sale before that week.

**Cure** — Settle the one-time returns, repairs and fan changes for existing buyers when the player answers. Update both the tally and the books so the next week charges only new changes.

## 9. **must** A reorder can push debt $195,267 beyond the credit limit

**Repeat** — Use seed 13. Launch 1,000 of `model1` with Medium. On 16 March 2007 start a second Middle phone, `model2`, using that day’s parts. Set the retail price to $240. On 1 May choose Large and order 23,500 phones. The plan shows debt of $942,987 after the campaign. Immediately order 2,000 more of `model1`. The screen accepts the order and shows $995,267 owed. On 10 May the $200,000 campaign bill takes debt to **$1,195,267** against a $1,000,000 limit. No month-end charge intervenes.

**Cause** — [src/business/decide.ts:181–196](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/business/decide.ts#L181-L196) stores the campaign cost but charges only production on signing. The reorder preview at [src/business/sale/again.ts:38–43](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/business/sale/again.ts#L38-L43) and the check at [src/business/decide.ts:218–223](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/business/decide.ts#L218-L223) both use the full remaining credit. [src/business/launch.ts:85–87](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/business/launch.ts#L85-L87) then collects the campaign in full.

**Cure** — Reserve the campaign cost when signing. Subtract unpaid commitments from available funds in both the preview and the purchase check. Release the reservation when the actual bill posts. This example leaves only $57,013 available for the $252,280 reorder.

## 10. **must** Closing yesterday’s paper in another tab dismisses an unseen launch

**Repeat** — Use seed 13, `model1`. Start development on 24 February 2007 using that day’s Middle template and order 10,000 for a 1 May launch. Open the 30 April “Dressed for dinner” paper in both tabs. Dismiss it in A, run at 4× and leave Launch day waiting. In B tap Back to the garage on the old paper. Both tabs lose the launch prompt. The phone is on sale and neither tab has shown the launch film.

**Cause** — [src/ui/home/news/NewsScreen.tsx:26–35](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/home/news/NewsScreen.tsx#L26-L35) remembers the old headline. [src/business/advance.ts:201–205](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/business/advance.ts#L201-L205) removes the first event in the current queue without checking which one the player saw.

**Cure** — Pass the displayed event’s identity to the acknowledgement action. Remove only a matching event, and close or refresh a stale paper when another tab advances the queue.

## 11. **must** Repair costs turn the low forecast’s $5,190.90 profit into an $8,170.85 loss

**Repeat** — Start in 2018 with seed 4, `model1`, Top for Everyday. Take the second prototype answer, On plan and the clean sample. Choose $493, no claims or market research, Large and 9,700 phones. The three projected profits are $5,190.90, $7,388.10 and $8,756.10. Demand is exactly the low estimate of 12,855. All 9,700 sell, yet the final result is a loss of $8,170.85.

**Cause** — [src/business/outlook.ts:107–120](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/business/outlook.ts#L107-L120) varies the review score by bug count. [src/business/price/answers.ts:47–55](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/business/price/answers.ts#L47-L55) uses middle reliability in every case. At the low end that is 0.8 instead of 0.5, budgeting for 728 repairs when [src/business/sale/week.ts:109–110](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/business/sale/week.ts#L109-L110) charges for 873.

**Cure** — Derive reliability and score from the same bug count for each scenario. Feed both into the existing sales calculation and check that the low case reproduces this sale to the cent.

## 12. **must** Removing the port hides a plug claim that can still cost the company

**Repeat** — Use a 2020 Middle phone with wireless charging, seed 3, `model1`. In the box editor choose Print → claims → The plug and set 20,000 insertions (`value: 20`). Return to Battery → Port → No port. Reopen claims. The plug row and removal control are gone, but the line still uses one of the three places. Launch for Everyday buyers at $419 with 15,200 units and Medium. It adds 4.5% to reach and triggers a challenge in week one.

**Cause** — [src/ui/lab/stations/powerSums.ts:17–26](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/lab/stations/powerSums.ts#L17-L26) changes the port and leaves the box alone. [src/ui/hands/claims/ClaimsDesk.tsx:147–152](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/hands/claims/ClaimsDesk.tsx#L147-L152) hides the row, while [src/business/trials/claims/kinds.ts:108–115](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/business/trials/claims/kinds.ts#L108-L115) still returns the saved line to the simulation.

**Cure** — Remove incompatible lines as part of the undoable hardware edit, or keep them visible for removal and block orders until corrected. Check existing saves too.

## 13. **must** Shelving a project crashes the test bench in another tab

**Repeat** — Open a company at the first lab in two tabs. In A tap Hold it and stay on “Four tests of your own”. In B choose Job sheet → Shelve the project → Yes, shelve it. As soon as the save reaches A, the page says “Something went wrong”. `trialsLeft` tries to read `waits` on a null project.

**Cause** — [src/state/keeper.ts:267–273](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/state/keeper.ts#L267-L273) retains the screen because the design still exists. [src/ui/hands/HandsOn.tsx:17–27](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/hands/HandsOn.tsx#L17-L27) picks the bench only on mount. [src/ui/hands/Bench.tsx:45–52](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/hands/Bench.tsx#L45-L52) assumes a live project on every render.

**Cure** — Check for an open project with the same design before rendering the bench or rig, including after sync. Return to the garage or the ordinary held phone if that project has gone away.

## 14. **must** Back during a rig test takes the money and skips the bug check

**Repeat** — Enable motion. Use seed 1, `m6` at the first lab. Choose Hold it → Let it fall → Take it to the drop tower. Keep the 1.2 m corner drop, tap Let go and use browser Back during the fall. The game spends $4,000, leaves all four tries and keeps “Forgets its card” hidden. Completing the same drop costs another $4,000, finds the bug and leaves three tries.

**Cause** — [src/business/trials/rig.ts:131–139](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/business/trials/rig.ts#L131-L139) charges the prototype and records evidence at the start. [src/ui/hands/rig/OnTheRig.tsx:80–99](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/hands/rig/OnTheRig.tsx#L80-L99) calls `tryOut` only when the animation finishes. Leaving the screen breaks that sequence. With WebGL disabled, [src/app/studio.tsx:77–80](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/app/studio.tsx#L77-L80) never installs the animation callback. The paid test stays at “Nobody breathes.”

**Cure** — Commit the payment, evidence, attempt and bug result together when the test starts. Present the recorded result immediately when 3D is unavailable. Back, reload and reduced motion should all give the same outcome.

## 15. **should** The claims desk forecasts sales at $240 after the player chose $360

**Repeat** — Use seed 3, `model1`, with a proved 1.5 m fall claim. Set the price to $360, choose Medium and open How many? The plan shows 1,000–1,800 buyers, rounded from 1,007–1,802. Tap What the box claims. Without changing a line, the forecast becomes 10,497–14,791.

**Cause** — [src/ui/hands/claims/ClaimsDesk.tsx:56–62](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/hands/claims/ClaimsDesk.tsx#L56-L62) always prices the forecast at fair value ($240 here) with Medium. The plan at [src/business/plan.ts:51–56](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/business/plan.ts#L51-L56) uses the chosen price.

**Cure** — Use `priceNow` for the current job in both places. Carry the selected campaign into the desk and label any assumptions used before the player chooses one.

## 16. **should** Selling more than the stated break-even quantity can still lose money

**Repeat** — Use seed 3, `model1`, with no claims or campaign. Price says 2,018 phones to break even. Type 2,050 on the order screen. It says 2,038 “to get it all back”. All 2,050 sell. The sale loses $2,233.22 after $4,432.92 in repairs and $133.80 in storage. Even the middle outcome on the same plan predicts that loss.

**Cause** — [src/business/price/answers.ts:63–76](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/business/price/answers.ts#L63-L76) divides initial spend by gross margin. [src/business/plan.ts:111–125](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/business/plan.ts#L111-L125) divides upfront costs by receipts. Neither includes the running costs used in the profit calculation, yet [src/ui/project/market/planFigures.ts:82–90](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/project/market/planFigures.ts#L82-L90) tells players they keep everything sold after that point.

**Cure** — Calculate net break-even from the same sales simulation as profit and show when the order cannot reach it. If the gross figure is kept, label it as recovery of upfront spending and name the costs still due.

## 17. **should** A front page can cancel the stockout pause at 4×

**Repeat** — Use seed 1, `m4`. Begin development on 16 February 2007. Order 1,000 with Medium for launch on 23 April. Run at 4× through 30 April. The first week sells out on the day “Dressed for dinner” arrives. Dismiss the paper. The calendar runs into May and the main button offers a new phone. Pause manually and it offers Order more.

**Cause** — [src/business/advance.ts:127](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/business/advance.ts#L127) signals a stockout. [src/app/clock.ts:48–53](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/app/clock.ts#L48-L53) skips the pause when a separate question or article is waiting. [src/ui/home/garage/next.ts:75–79](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/home/garage/next.ts#L75-L79) only offers restocking when paused.

**Cure** — Preserve a stockout or bank pause even if another event needs attention on the same day. After the last article or question, keep the clock stopped until the player restarts it.

## 18. **should** Two short touches skip the launch film and swallow the next tap

**Repeat** — On the second launch, touch two different spots in the hall, one finger just after the other. Lift both within 300 ms of the first contact, well short of the 650 ms hold. Wait a second. The game jumps to the papers. Tap The Tally once and the first review stays open. A second tap works.

**Cause** — [src/ui/launch/film/useHold.ts:29–50](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/launch/film/useHold.ts#L29-L50) replaces the timer ID on the second touch, leaving the first timer running. When that timer fires, [src/ui/launch/film/useHold.ts:12–25](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/launch/film/useHold.ts#L12-L25) waits to suppress a lift that has already happened. The next deliberate tap gets suppressed instead.

**Cure** — Associate the timer with a single pointer. Ignore extra presses or cancel the entire hold on multitouch. Suppress only the click from the pointer that completed a valid hold and remove the listener on cancellation or unmount.

## 19. **should** An order can draw on credit without triggering the bank pause

**Repeat** — Use seed 13, `model1`. Run at 4× into the day 51 plan with $2,325,000. Order 20,000 at $120.13 each with no campaign. Cash falls to −$77,600. The garage shows the debt but skips the bank pause and its warning. In the touch run the date advanced to day 54 without further input.

**Cause** — [src/business/advance.ts:82–84](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/business/advance.ts#L82-L84) looks for first entry into debt only during a daily tick. [src/state/business.ts:35–46](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/state/business.ts#L35-L46) posts decisions between ticks. The next day both balances are already negative, so the pause specified in [docs/ARCHITECTURE.md:196–199](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/docs/ARCHITECTURE.md#L196-L199) never fires.

**Cure** — Detect the transition into debt when committing any change to the books. Notify and pause once on crossing zero, including on a purchase.

## 20. **should** Restoring an active sale can show a fictitious final loss

**Repeat** — Use seed 1, `m4`. Keep a named copy after the first sales week. Open Its page, sell off the rest, let the End page open and go Back. Restore the named copy in the same tab without reloading and reopen Its page. Week 2 of 16 shows 9,605 still in stock, yet “The end of Model One” reports a sellout and a final loss of $1,220,933.10. There is no End tab for this active sale.

**Cause** — [src/ui/product/page.ts:16–17](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/product/page.ts#L16-L17) caches the last page by design ID. [src/ui/product/ProductPage.tsx:40–43](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/product/ProductPage.tsx#L40-L43) restores `end` without checking whether the sale is closed in the restored game.

**Cure** — Validate the remembered page against the current sale. Fall back to Sales for a live product and clear or scope the cache on restore and slot changes.

## 21. **should** A removed trackball still lowers reliability and appears in a review

**Repeat** — Use seed 7, `model1`. Replace Call keys with Trackball before signing. At the factory choose “A round button instead of the ball”. Launch and read Bench Nine. It counts five bugs and says “The trackball rolls on after the thumb has stopped.” The shipped phone has a round button, yet the obsolete fault still costs 0.1 reliability points.

**Cause** — [src/business/bugs/features.ts:36](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/business/bugs/features.ts#L36) restricts `ballRolls` to a trackball. [src/business/decide.ts:130–139](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/business/decide.ts#L130-L139) swaps the design but leaves that hidden bug in place. [src/business/launch.ts:21–34](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/business/launch.ts#L21-L34) scores every remaining bug.

**Cure** — On a factory redesign, remove open and hidden bugs that no longer apply according to `chancesOf` in [src/business/bugs/index.ts:35–41](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/business/bugs/index.ts#L35-L41). Update the bug estimate before generating the forecast, score and reviews.

## 22. **should** Reduced motion runs the entire bend animation before showing the result

**Repeat** — Enable reduced motion, use a 2026 Top phone and select Bend it → 130 kg → Press. Profile the work before the verdict. The game runs 103 animation steps in one synchronous call. Replaying that loop with the same model in desktop Chrome took 738 ms in the latest run and 2.66 seconds in an earlier run. The player sees none of the intermediate frames.

**Cause** — [src/ui/hands/rig/OnTheRig.tsx:95–99](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/hands/rig/OnTheRig.tsx#L95-L99) calls [src/ui/hands/rig/play.ts:108–111](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/hands/rig/play.ts#L108-L111), which loops until the animation ends. [src/ui/hands/rig/bend.ts:43–60](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/hands/rig/bend.ts#L43-L60) transforms every vertex and recomputes bounding spheres as the bend changes.

**Cure** — Give the rig a direct path to the final pose and damage state. Apply the deformation once and emit the same verdict once, without stepping through the film.

## 23. **should** Display refresh rate changes the speed of the simulated phone

**Repeat** — Use a 2026 Middle phone. Open Measure it and start the test. In a browser harness, use a 320 × 180 canvas and drive `Machine.tick` with frame timestamps 1/60 second apart, then repeat at 1/120 second. Time from the start tap until the app load returns to zero. The same 5.9-second sequence took about 3.5 seconds at 60 Hz and 5.9 seconds at 120 Hz.

**Cause** — [src/ui/hands/hold/machine.ts:195–215](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/hands/hold/machine.ts#L195-L215) passes the entire elapsed interval to the app but advances the previous timestamp by only one target frame. The next callback counts part of the interval again. [src/ui/hands/hold/machine.ts:233–237](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/hands/hold/machine.ts#L233-L237) feeds the same extra time into heating.

**Cure** — Separate the timestamp of the last simulation update from the next drawing deadline. Account for each interval only once. Compare elapsed test time and heat under identical input at 60, 90 and 120 Hz.

## 24. **should** A change in viewport height restarts an unfinished hands-on test

**Repeat** — On a 2026 Middle phone, choose Hold it → Measure it → Open the tape measure. Tap the phone to start. About 650 ms later, resize from 947 × 332 to 947 × 389 without rotating. The test returns to its start screen. The work counter resets to zero and the app load drops from 1 to 0 without a result.

**Cause** — [src/ui/hands/hold/Held.tsx:41–61](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/hands/hold/Held.tsx#L41-L61) disposes of the entire `Machine` when either pixel dimension changes. [src/ui/hands/hold/Held.tsx:79–83](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/hands/hold/Held.tsx#L79-L83) also replaces the canvas.

**Cure** — Keep the simulation alive across viewport changes. Resize or rebind its drawing surface, preserving the active app, elapsed work, temperature and pending test result.

## 25. **should** The garage offers “Undo the last order” to a company that never ordered

**Repeat** — Open in 2007 and advance time without starting a phone. Dismiss the papers as they appear. On 31 July 2015, pay, rent and interest exhaust the available credit. The main button offers Undo the last order. Tapping it says “There is no copy from before an order here” and opens Settings.

**Cause** — [src/ui/home/garage/next.ts:62–66](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/home/garage/next.ts#L62-L66) always chooses the undo action at the credit limit. [src/ui/home/garage/words.ts:89](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/home/garage/words.ts#L89) promises it before [src/ui/home/garage/goBack.ts:7–14](https://github.com/CDT-creator/techTycoon/blob/a153fdc4fb24c972082fb1920fe88f1a08daaa7b/src/ui/home/garage/goBack.ts#L7-L14) checks whether a copy exists.

**Cure** — Check for a restorable copy when choosing the main action. Otherwise offer an available earlier save or a direct route to Your companies with a way to start again.
