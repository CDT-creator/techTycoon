# PC Tycoon Lite — Modular Edition

This repository contains a **modularised** and **hardened** version of the original
single–file browser game _PC Tycoon Lite_.  The goal of this refactor is to
improve maintainability, discoverability and testability while preserving the
original game play.  We have extracted the inline styles and scripts into a
proper project structure, introduced TypeScript for improved developer
experience, and added a small testing harness.

## Quick start

1. Install dependencies (requires Node ≥ 18):

   ```bash
   npm install
   ```

2. Run the development server:

   ```bash
   npm run dev
   ```

   Visit <http://localhost:5173> in your browser.  The app will reload when you
   change files.

3. Build a production bundle:

   ```bash
   npm run build
   npm run preview
   ```

4. Run the test suites:

   ```bash
   npm run test       # all tests (unit + e2e)
   npm run test:unit  # unit tests only
   npm run test:e2e   # end‑to‑end tests
   npm run typecheck  # ensure TypeScript types are sound
   npm run lint       # run ESLint
   npm run format     # auto‑format the codebase
   ```

## Project tour

```
src/
  core/         Generic helpers (math, events, formatting)
  config/       Game constants, device/part definitions
  state/        State shape, load/save, migrations
  simulation/   Pure logic: quality, pricing, velocity, sales, production
  features/     Feature modules such as assembly, sales, production, employees
  ui/
    components/ Reusable UI primitives (modal, dock, grid, progress bar)
    screens/    Individual screens (Build, Shop, Research, Market, Team, Press, Settings)
    theme.css   Shared variables and responsive rules
  app/          Application entry point and routing
public/
  index.html    Thin shell; loads the app entry point
tests/
  unit/         Pure unit tests for simulation and state
  e2e/          End‑to‑end smoke tests using Playwright
```

*The original monolithic HTML file is preserved at `pc-tycoon-lite_employees_build_fixed3.html` for
reference only; it is not used by the modular code.*

### How ticks work

The game operates on discrete **days** and **weeks**.  A day tick triggers
production progress and sales.  A week tick advances the board and applies
random market effects.  Ticks are driven by `dayLengthMs`, which defaults to
`3000` ms (3 seconds) but can be customised in the settings.  See
`src/simulation/nextDay.ts` for details.

### Saving and loading

State is serialised to `localStorage` under the key `pctycoon_modular`.  When the
app starts it attempts to load any existing save and migrates old save games to
the latest state shape.  Use the Save and Load buttons in the top bar to
persist or restore your progress manually.

## Adding a new feature

1. Identify the domain of your feature.  If it deals with pure logic (e.g. a
   new sales algorithm or pricing model) place it under `src/simulation/`.  If
   it manipulates state or handles persistence, `src/state/` might be more
   appropriate.  For UI or view concerns create a new screen under
   `src/ui/screens/` and export any reusable elements from
   `src/ui/components/`.

2. Define any new configuration data in `src/config/`.  For example, adding a
   new device type should involve updating `devices` and providing default
   part definitions.

3. Create TypeScript interfaces in the relevant module.  Avoid reliance on
   `any`; prefer explicit types.  If your feature must subscribe to game
   events, use the lightweight event bus in `src/core/events.ts`.

4. Write unit tests.  Place tests for pure functions in `tests/unit/` and
   integration tests in `tests/e2e/`.  Use Vitest for units and Playwright
   for e2e.

5. Document the feature in this README and update `CONTRIBUTING.md` with any
   coding conventions or patterns you introduced.

## License

This project is provided for educational purposes.  See the original game
copyright for further details.