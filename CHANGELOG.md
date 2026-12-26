# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/)
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] – 2025‑08‑10

### Added

* Initial modularisation of the PC Tycoon Lite browser game.  The monolithic
  HTML file has been split into a fully typed TypeScript project with a
  clear folder structure.  Core logic lives under `src/simulation/`, state
  management under `src/state/` and UI under `src/ui/`.  An event bus has
  been introduced for communication between modules.
* A Vite configuration and npm scripts for development, building, previewing
  and testing.  TypeScript configuration with strict type checking.
* ESLint and Prettier configuration via package scripts to enforce code
  quality and formatting.  Although these tools are included in
  `package.json`, they may need to be installed by running `npm install`.
* Unit tests for core simulation functions (see `tests/unit/`).  An example
  Playwright smoke test skeleton is provided in `tests/e2e/`.
* Comprehensive documentation: this `CHANGELOG.md`, `README.md` for quick
  start and project overview, `CONTRIBUTING.md` for contributor guidelines
  and `ARCHITECTURE.md` with a Mermaid diagram of modules and event flows.

### Changed

* Game logic has been extracted into modules but retains behaviour parity
  with the original PC Tycoon Lite pass 4 build.  Any discovered bugs have
  been addressed in the modularised codebase.  Notable fixes include:
  - **Create Batch bug**: the original build silently failed to create a
    production batch when state fields were missing from an older save.
    A migration now ensures that arrays such as `batches` and `inventory`
    are always present when loading a save game.
  - **Employee search scaling**: candidate generation now properly scales
    candidate attributes with the allocated budget and clamps values to
    prevent unrealistic speed or failure rates.
  - **Pause behaviour**: time auto‑advance now respects the `pauseInMenus`
    setting consistently across screens and can be toggled in the Settings
    view.
  - **Responsive UI**: minimum tap targets have been increased on mobile
    breakpoints and modal sizing adapts to the viewport height.

### Removed

* The inline CSS and JavaScript from the original HTML file are no longer
  present.  They have been extracted into `src/ui/theme.css` and multiple
  TypeScript modules.

## [Unreleased]

### Fixed

* `index.html` now lives at the project root, so `npm run build` succeeds and
  the dev server responds at `/`.
* The game log and reviews record entries again.  `defaultState()` no longer
  carries empty functions that hid the real methods on `State`.
* Modals are no longer covered by the top bar and dock on small screens, so
  the close button can always be reached.
* Dock items are real buttons again and can be used from the keyboard.
* The R&D modal stays open after funding research or unlocking a device.
* The end‑to‑end tests build the app first, so they work on a clean checkout.