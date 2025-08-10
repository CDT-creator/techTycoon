# Contributing Guidelines

Thank you for your interest in contributing to **PC Tycoon Lite — Modular
Edition**!  We welcome improvements, bug fixes and new features.  Please read
these guidelines to make it easy for us to review and merge your changes.

## Coding standards

* **TypeScript first** – Prefer `.ts` files and explicit types.  If you need
  dynamic structures or generics, use TypeScript’s advanced type system rather
  than falling back to `any`.  When TypeScript is not feasible, document
  shapes with JSDoc comments.
* **Pure vs. impure** – Keep business logic pure and side–effect free in
  `src/simulation/`.  UI updates, DOM manipulation and persistence should live
  in `src/ui/` and `src/app/`.
* **Small functions** – Decompose large functions into small, composable units.
  Each function should have a single responsibility.
* **Avoid magic numbers** – Centralise tunables in `src/config/` or as local
  constants.  This makes balancing easier and improves readability.
* **Descriptive names** – Variables and functions should communicate their
  intent.  Avoid abbreviations unless they are common domain terms (e.g.
  `rep` for reputation).
* **Defensive programming** – Validate user input and guard against null or
  undefined values.  Provide helpful error messages rather than silently
  failing.

## Commit style

Follow the [Conventional Commits](https://www.conventionalcommits.org/) scheme
for your commit messages.  A typical message looks like:

```
feat(employees): add training bonuses

New hires now receive a temporary productivity bonus when trained.  This change
adds a `bonusUntil` field to the employee record and applies it in the
simulation.
```

Use the `feat:` prefix for new features, `fix:` for bug fixes, `docs:` for
documentation changes, and `refactor:` for code reorganisations.

## How to add a new device type

1. Update `src/config/index.ts`:
   * Add a new entry in `Config.devices` with a unique `key`, a human‑readable
     `label` and a list of `slots` required for the device.
   * Define new `parts` with unique `id`s.  Ensure that each part references
     the new device `key` and an appropriate `slot`.  Provide default `price`,
     `q` (quality) and `tier` values.

2. Extend state:
   * Add default slot upgrades in `defaultState().partUpgrades` for your
     device’s slots.
   * Ensure any migrations include the new device fields if necessary.

3. Expand simulation logic if the new device changes pricing bands or demand
   modifiers.  See `src/simulation/quality.ts` and `src/simulation/pricing.ts`.

4. Update the UI:
   * Modify the Build screen (`src/ui/screens/BuildScreen.ts`) to include the
     new device in the device selector.
   * Provide appropriate imagery or icons for the device if desired.

5. Write tests covering the new device’s behaviour in the simulation and UI.

## Contact

If you have questions or need clarification on these guidelines, please open an
issue or start a discussion on the project tracker.