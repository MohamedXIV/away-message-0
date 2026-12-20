# Accepted Decisions

This file records decisions that coding agents must treat as authoritative. A change requires an explicit user decision and an update to this file.

## D-001 — Repository identity

The active implementation repository is away-message-0. Keep the repository, package, internal identifiers, and save namespace consistent with that identity. The working display title may differ. Never use a colon in code identifiers, paths, package names, or save keys.

## D-002 — Web application foundation

Use Vite, React, and strict TypeScript. Use npm as the package manager. Do not introduce Next.js or a server-rendering framework without a demonstrated requirement.

## D-003 — Unified presentation runtime

Babylon.js is the selected world and presentation runtime. Do not add Phaser or PixiJS as a second primary renderer. Babylon is selected for flexibility across illustrated 2D scenes, sprites, 2.5D, isometric 3D, and perspective/full 3D.

The engine choice does not dictate the art style. Keep 2D VN presentation first-class.

## D-004 — React owns complex interface experiences

React owns the in-world desktop, applications, dialogue UI, menus, inventory panels, settings, and other complex interface experiences. Babylon GUI may be used for spatial or world-attached controls when justified, but it does not replace the React application UI.

## D-005 — Simulation is canonical and engine-agnostic

The simulation is the single source of gameplay truth. It must not depend on Babylon.js, React, DOM, Canvas, or WebGL. The intended runtime authority is one dedicated Web Worker. Renderers and UI send commands and read projections; they do not mutate simulation state directly.

## D-006 — Authored places, not a continuous open world

The town is one simulated world organized into districts and places. Presentation is built from authored spaces, views, focus views, anchors, stations, and interactions. Do not add WASD traversal, continuous streets, city navmeshes, or open-world pathfinding by default.

## D-007 — Character rendering is replaceable

Inochi2D is the planned foundation for expressive 2D puppets, especially in VN and close-up presentation. Integrate it through an Away-owned adapter. Do not couple character domain data to Inochi-specific APIs. The exact Babylon integration technique remains open.

## D-008 — Data-driven content and replaceable art

Gameplay definitions and authored content use stable semantic IDs. Visual IDs resolve to assets through a presentation-side resolver. Replacing procedural or temporary art must not require changing simulation rules, save data, or interaction semantics.

## D-009 — Local-first foundation

The game must be able to boot and run its core local experience without requiring a cloud backend, account, or paid service. Persistence should be versioned and designed for migration. Any future sync or backend is an additive capability, not a prerequisite for the simulation.

## D-010 — No generic behavior framework

Use explicit systems for needs, schedules, obligations, relationships, intent, travel, activities, venue operations, and world events. Do not introduce a generic GOAP planner or a broad behavior DSL as the default architecture.

## D-011 — Physical item continuity

A physical item must have a meaningful location or terminal disposition. Ownership alone is not enough. Items may be carried, stored in containers, placed at world anchors, held by stores, contained in parcels, consumed, or discarded.

## D-012 — Player navigation and contextual input

Right-click is contextual throughout the in-world experience. Local desktop files require double-click. Web interactions inside the simulated browser use single-click. The in-world browser never navigates the host browser.
