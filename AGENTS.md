# Agent Instructions

These instructions apply to every human or AI contributor, including Google AI Studio.

## Read before editing

Read these files in order:

1. README.md
2. docs/PROJECT_BRIEF.md
3. docs/DECISIONS.md
4. docs/ARCHITECTURE.md
5. The relevant domain document
6. docs/OPEN_DECISIONS.md when a task touches an unresolved area

The documentation describes the intended project architecture. The current source code is only a bootstrap shell; do not assume that planned systems already exist.

## Non-negotiable boundaries

- Babylon.js is the selected world and presentation runtime. Do not replace it with Phaser, PixiJS, Godot, or another engine.
- React owns application UI and complex interfaces, including the in-world desktop and its apps, dialogue, menus, inventory, and overlays.
- Babylon owns world rendering, scene presentation, spatial interaction, cameras, lighting, and animation.
- The simulation is engine-agnostic TypeScript. Never import Babylon, React, DOM, Canvas, or WebGL types into simulation/domain modules.
- The intended simulation authority is one dedicated Web Worker. UI and renderers send commands and consume bounded read models; they do not mutate canonical state directly.
- Inochi2D must sit behind an Away-owned character presentation adapter. Do not spread Inochi-specific APIs through gameplay code.
- A Place is data and authored presentation, not an engine Scene.
- The 2D visual-novel mode remains a first-class presentation option. Do not force every background, character, or scene into 3D.
- Do not introduce continuous open-world movement, WASD traversal, city navmeshes, or street pathfinding by default. Such a change requires an explicit decision.

## Simulation and domain rules

- Keep one canonical truth for time, location, needs, relationships, inventory, schedules, travel, and world events.
- Separate why and when a character acts from how an action is visibly presented.
- Prefer explicit domain systems and small, typed contracts over generic behavior DSLs or GOAP frameworks.
- Use deterministic seeded randomness where randomness affects reproducibility or saves.
- Avoid magic numbers. Name and centralize tuning values.
- Keep off-screen simulation meaningful without requiring every NPC to be rendered.
- Every physical item must be carried, stored, placed in the world, in a store, in a parcel, consumed, discarded, or otherwise have an explicit terminal state.
- Use bounded queries and projections. Do not broadcast full simulation snapshots every tick.

## Content and presentation rules

- Use stable IDs for characters, places, views, anchors, stations, activities, items, and visual assets.
- Gameplay definitions must not contain renderer-specific object references.
- Resolve visual IDs through an asset resolver or presentation adapter.
- Keep authored content separate from runtime state.
- Do not use player-facing labels such as fake OS or fake internet. Refer to the in-world desktop, computer, browser, and online services.
- The in-world browser must never expose or navigate the player's host browser.
- Preserve contextual interaction conventions: right-click is contextual; local desktop files require double-click; web interactions use single-click.
- Never use a colon character in code identifiers, paths, package names, or save keys. Normal punctuation in player-facing prose is fine.

## Engineering standards

- Use TypeScript strict mode. Do not weaken compiler settings to make a task pass.
- Prefer cohesive modules. Avoid giant files and avoid splitting logic into meaningless one-function files.
- Do not create empty packages, speculative abstractions, placeholder systems, or unused dependencies.
- Do not add a backend, authentication, analytics, multiplayer service, or paid dependency unless the task requires it and the user approves.
- Keep the app bootable after each meaningful change.
- Add tests for deterministic domain logic as soon as that logic is introduced.
- Update the relevant docs when an accepted architectural or product decision changes.
- Do not silently resolve an open decision. Ask the user or record a clearly labeled proposal.

## Required verification

Before finishing a code task, run:

- npm run lint
- npm run typecheck
- npm run build

If a command cannot be run in the current environment, state that clearly and do not claim it passed.

## Working style

- First inspect the existing code and relevant documentation.
- Keep each task bounded to the requested outcome.
- Before a broad change, provide a short implementation plan and identify the main files that will change.
- Preserve unrelated user changes.
- Do not rewrite working systems just to match a preferred style.
- Summarize changed behavior, files, verification, and any remaining limitations.
