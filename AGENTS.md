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
7. Living Engineering Memory & Salvage Knowledge Base (Google Drive):
   https://docs.google.com/document/d/1mFvXs1H3J6Lr8FCrQrYkk1Uz9czDuPgJwM_ZuZpwMoQ/edit
   (Shared Workspace Folder: https://drive.google.com/drive/folders/1NVS9b9F9XQXE0hAkQYkRwUGHUnTKUpjC)

Always update the Google Drive Knowledge Base whenever new architectural lessons, salvage decisions, or anti-patterns are discovered so future sessions never lose context or repeat past mistakes.

The documentation describes the intended project architecture. The current source code is only a bootstrap shell; do not assume that planned systems already exist.

## Non-negotiable world & product laws

- **Physical Proximity Law (Zero Magic Access):** Players must NEVER magically access a computer, shop, bed, storage container, or world facility from afar.
  - **Computers:** Never add global hotkeys (such as `F2` or `Alt+R`) or floating HUD buttons that open the PC from anywhere. A computer can ONLY be used when physically at a real computer station (such as your assembled Home Desk PC, or a public terminal at the Library or Internet Cafe where you log into your online accounts just like real life).
  - **Shops & Facilities:** Never allow buying from a shop unless the player is physically inside that shop interior. Every facility interaction must be grounded in physical presence at its authored place/space/station.
- **Full-Screen Game-First UX (Zero Developer Dashboards):** Every player-facing screen must look and feel like an authentic, full-screen (`100vw x 100vh`) 2005 2D Visual Novel and Life-Sim game. Never ship stacked developer toolbars, debug cards, or dashboard layouts.
- **Deep Systems, Not Shells:** Do not ship thin placeholder stubs and declare a feature complete. Salvage the deep systemic design from legacy `away-message` (Spatial Presence/Anchors/Venues, modular mutable props, Multi-OS evolution `orion48..70`, spatial/ambient audio with FMOD-ready adapter seam, clean single-writer kernel, Ink narrative) and `orionos` (Virtual PC filesystem/Software Registry/RAM-CPU-downloads simulation, progressive Fake Internet with bandwidth allocator, 5-layer character intelligence & Reality Envelope) WITHOUT inheriting legacy architectural mistakes (`LegacyFacade` inheritance, renderer authority leaks, global PC shortcuts, or hardcoded home IDs).

## Non-negotiable boundaries

- Phaser 4.3 is the selected world and presentation runtime (superseding Babylon.js by explicit user decision). Do not replace it with Babylon.js, PixiJS, Godot, or another engine.
- React owns application UI and complex interfaces, including the in-world desktop and its apps, dialogue, menus, inventory, and overlays.
- Phaser 4.3 owns world rendering, normal-mapped 2D lighting, GPU cones/filters, scene presentation, spatial interaction, cameras, particles, and animation.
- The simulation is engine-agnostic TypeScript. Never import Phaser, React, DOM, Canvas, or WebGL types into simulation/domain modules.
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
