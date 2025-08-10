# Architecture Overview

This document provides a high‑level overview of the codebase structure and the
main flows through the game.  The refactor aims to separate concerns and make
it obvious where new functionality should reside.

## Module responsibilities

| Folder                 | Responsibilities                                                                                                                 |
|------------------------|----------------------------------------------------------------------------------------------------------------------------------|
| `src/core`             | Generic helpers such as random number generation, clamping, formatting and a lightweight event bus.                              |
| `src/config`           | Game constants (timings, pricing multipliers, board events), device definitions and part catalogues.                             |
| `src/state`            | Definition of the serialisable game state, default values, migrations, selectors and persistence to `localStorage`.              |
| `src/simulation`       | Pure functions implementing the game mechanics: quality computation, pricing bands, velocity, production, sales and board logic. |
| `src/features`         | Higher‑level domain logic broken into sub‑features (assembly, sales, production, employees, effects, reviews).  Each feature     |
|                        | exports functions or classes that operate on state and emit events.                                                             |
| `src/ui/components`    | Stateless UI primitives (modal, grid layout, progress bar, dock buttons) used across screens.                                    |
| `src/ui/screens`       | Top‑level views (Build, Shop, Research, Market, Press, Team/Office, Settings).  Each view binds to state and events.             |
| `src/ui/theme.css`     | Shared CSS variables and responsive rules.                                                                                       |
| `src/app`              | Application entry point.  Wires together state, simulation and UI; sets up ticking and routing.                                  |

## Event flow

The game uses a lightweight event bus to decouple modules.  The key events are:

* **`dayTick`** – Triggered every `dayLengthMs` milliseconds.  Causes
  production progress, sales and state updates.  Emitted from
  `src/simulation/nextDay.ts` and consumed by the UI to update counters and
  display toasts.
* **`weekTick`** – Emitted when the day counter crosses a multiple of
  `Config.weekLength`.  Advances the board and applies market effects.
* **`batchCreated`** – Fired when a new production batch is queued.  Consumed
  by the production screen to refresh the in‑production list.
* **`batchFinished`** – Fired when a production batch completes and moves to
  sales.  Consumed by the sales screen to list the new batch.
* **`employeeHired`**, **`employeeTrained`**, **`employeeFired`** – Produced by
  the employees feature.  Consumed by UI to update team stats.

Other modules can register additional events via the bus.  For example, a
research feature could emit `deviceUnlocked` to notify the Build screen that a
new device is available.

## Mermaid diagram

Below is a simplified diagram showing the major modules and event flows.  Boxes
represent modules or state, and arrows denote the direction of data or
notification flow.

```mermaid
flowchart TD
  subgraph Config & State
    Config[Config]
    State[(State)]
  end

  subgraph Simulation
    quality[Quality]\n(sweetSpot, demand)
    velocity[Velocity]\n(dailyVelocity)
    production[Production]\n(produceDay)
    sales[Sales]\n(sellDay)
    board[Board]\n(weekAdvance)
  end

  subgraph Features
    assembly[Assembly]
    employees[Employees]
    reviews[Reviews]
  end

  subgraph UI
    components[Components]
    screens[Screens]
  end

  subgraph App
    app[App Entry]\n(main.ts)
  end

  Config -->|constants| quality
  Config --> velocity
  Config --> production
  Config --> sales
  State --> quality
  State --> velocity
  State --> production
  State --> sales
  quality --> velocity
  velocity --> sales
  production --> app
  sales --> app
  board --> app
  assembly --> production
  employees --> production
  production -->|batchFinished| sales
  reviews --> screens
  app -->|event bus| screens
  screens --> components
  app --> State
  app --> Simulation
  app --> Features
```

The App entry point initialises the state, sets up the simulation tick, and
constructs the UI.  Simulation functions operate strictly on plain data and
return the mutated state.  Features coordinate between the simulation and
higher‑level domain logic (e.g. creating batches, hiring employees).  The UI
listens for events emitted by the App and renders the appropriate screens.