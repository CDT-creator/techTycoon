# Review brief for step 2

For an outside reviewer (Codex or a person). Review branch `claude/bold-noether-9adde9`. Read `README.md`, `docs/ARCHITECTURE.md` and `docs/design/13`, `16` and `17` first. Report problems only, change nothing: at most 25, worst first, each with steps to repeat it, the file and line, and a cure. Mark each **must**, **should** or **nice**.

The game is played sideways on an Android phone at 947x332 CSS pixels. `npm install`, `npm run dev`, `npm test`, `npm run test:e2e`.

## Already found

`docs/REVIEW_FINDINGS.md` holds what a first round found before it was cut short: the look, the player's view and part of the money. Do not report those again. Spend the time on the points below that it did not reach, above all 2, 3, 4 and 8.

## To review

The first launch was built and tested by its authors, but nobody else has looked at it.

1. **Money.** Do the figures agree between price, launch plan, first week, product page, bank and month? Is there a trick that always wins (cheapest phone, tiny order, rushing, lying on the box)? Can one bad launch be survived? Profit of a first launch varies about fourfold with the opening year.
2. **Saves.** A save of step 1 (commit `dece5c1`) opened in this version. Reloading at every stop and in the middle of launch day. Two tabs. A company after ten years: size and speed.
3. **Touch.** Quick double taps, holding too short or too long ("Hold to order", "Hold to sell off"), Back at every moment, turning the phone in the middle of the launch film.
4. **The clock.** Does it ever run behind a question, stick, or skip a day at 4x?
5. **Claims on the box.** Proved, guessed and untrue; being found out and all three answers. "Insist" on an untrue line can end below the forecast.
6. **Clarity.** Would somebody who has read nothing know what to do next at every stop?
7. **Words.** Reviews (`src/business/words/`), bugs and news: grammar, repeats, contradictions with the figures.
8. **Speed and leaks.** 3D things and timers in `src/ui/hands`, `src/ui/launch`, `src/ui/project`.

## Known, no need to report

- Sounds were never listened to. Real speed on a phone is not measured.
- `src/three/phone/inside.ts`, `board.ts` and `model.ts` are too long.
- At 740 px wide the stage of the price and plan screens is small.
- Inventions, partners, content creators, staff and research are later steps (`docs/design/15`, `17`).
