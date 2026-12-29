# Architecture

## High-level shape

Away Message is one web application with separate interface, presentation, simulation, content, and persistence responsibilities.

- React application shell
  - Desktop and in-world applications
  - Dialogue, menus, inventory, settings, and overlays
  - Mounts and coordinates the world presentation
- Phaser 4.3 presentation runtime
  - Authored place and view rendering
  - Normal-mapped 2D lighting, GPU cone spotlights, unified filter stack, and atmospheric particles
  - Cameras, parallax, focus zoom, spatial hotspot zones, and visual effects
  - Character presentation adapters
- Simulation runtime
  - Engine-agnostic TypeScript domain systems
  - One dedicated Web Worker as the intended canonical state owner
  - Commands, events, and bounded read projections
- Content and asset layer
  - Stable semantic IDs and validated authored definitions
  - Visual asset manifests and asset resolution
- Persistence layer
  - Versioned local saves
  - Explicit migration boundaries

## Dependency direction

The simulation must not import from the presentation, React, or browser layers.

The presentation may consume read-only simulation projections and send semantic interaction commands. It must not decide gameplay outcomes.

React may mount the Phaser runtime and display its state, but React component state is not canonical simulation state.

Content definitions describe places, characters, items, activities, and visual references. They do not instantiate Phaser objects directly.

## Intended runtime communication

The simulation worker is the only writer of canonical simulation state.

- Commands request state changes, such as starting an activity, moving an item, choosing a destination, or interacting with a station.
- Events report meaningful domain outcomes, such as an item being moved, a character arriving, a shift beginning, or a relationship changing.
- Queries return bounded, read-only projections for the player HUD, current place, nearby characters, desktop applications, and other UI needs.

Use serializable message contracts. Do not pass Phaser objects, DOM nodes, functions, or class instances across the worker boundary.

Do not broadcast a complete world snapshot every frame or every tick. Publish targeted changes and bounded projections; reserve full snapshots for explicit save, restore, or diagnostics.

## Source boundaries

The initial source tree is intentionally small:

- src/app — application composition and React UI
- src/presentation/phaser — Phaser 4.3 engine lifecycle, surface map synthesis, and lit world stage

Introduce additional folders only when a real implementation requires them. The intended future boundaries are:

- simulation — domain systems, worker protocol, simulation host
- content — schemas, definitions, registries, and validation
- characters — semantic character contracts and presentation adapters
- persistence — save schema, serialization, and migrations
- shared — small cross-boundary contracts that genuinely need to be shared

Do not create a package for every domain concept. Keep the first implementation as a coherent application until independent reuse or tooling justifies workspace packages.

## Worker ownership

A dedicated worker should own the authoritative simulation state and its update loop. The main thread owns rendering, React UI, input collection, audio playback, and visual interpolation.

The worker protocol must be bounded, versionable, serializable, and deterministic where possible. Worker startup and shutdown must be explicit. Do not introduce a second simulation owner in React or Phaser.

## Persistence

Save data must represent semantic simulation state, not renderer state. Do not serialize Phaser scenes, game objects, cameras, React component state, or runtime object references.

Version the save schema from the beginning. Migrations should be explicit and testable. Local persistence is the initial requirement; cloud sync is not.
