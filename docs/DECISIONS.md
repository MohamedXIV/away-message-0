# Accepted Decisions

This file records decisions that coding agents must treat as authoritative. A change requires an explicit user decision and an update to this file.

## D-001 — Repository identity

The active implementation repository is away-message-0. Keep the repository, package, internal identifiers, and save namespace consistent with that identity. The working display title may differ. Never use a colon in code identifiers, paths, package names, or save keys.

## D-002 — Web application foundation

Use Vite, React, and strict TypeScript. Use npm as the package manager. Do not introduce Next.js or a server-rendering framework without a demonstrated requirement.

## D-003 — Unified presentation runtime

Phaser 4.3 ("Arrakis") is the selected world and presentation runtime (explicitly adopted by user decision, superseding Babylon.js). Do not add Babylon.js, PixiJS, or a second primary renderer. Phaser 4.3 is selected for its native WebGL 2D dynamic lighting (`setLighting(true)` + normal maps + GPU cone spotlights), unified filter pipeline (`Glow`, `ColorMatrix`, `Vignette`), GPU particles, and first-class illustrated 2D visual-novel fidelity.

The engine choice does not dictate the art style. Keep 2D VN presentation first-class.

## D-004 — React owns complex interface experiences

React owns the in-world desktop, applications, dialogue UI, menus, inventory panels, settings, and other complex interface experiences. Phaser 4.3 owns the spatial world stage, lighting, filters, particles, and world hotspot zones, without replacing the React application UI.

## D-005 — Simulation is canonical and engine-agnostic

The simulation is the single source of gameplay truth. It must not depend on Phaser, React, DOM, Canvas, or WebGL. The intended runtime authority is one dedicated Web Worker. Renderers and UI send commands and read projections; they do not mutate simulation state directly.

## D-006 — Authored places, not a continuous open world

The town is one simulated world organized into districts and places. Presentation is built from authored spaces, views, focus views, anchors, stations, and interactions. Do not add WASD traversal, continuous streets, city navmeshes, or open-world pathfinding by default.

## D-007 — Character rendering is replaceable

Inochi2D is the planned foundation for expressive 2D puppets, especially in VN and close-up presentation. Integrate it through an Away-owned adapter. Do not couple character domain data to Inochi-specific APIs. The exact Phaser integration technique remains open.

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

## D-013 — Calendar display and real-time clock pacing

Display days as a numeric day counter paired with days of the week (for example, Day 1 — Monday). The world clock runs in continuous real time at a Sims 4-style base time scale of 1 real second per 1 in-game minute (60x), kept configurable through named simulation tuning constants.

## D-014 — Primary presentation mode and cohesive single-plate neutral-albedo workflow

2D visual-novel presentation with normal-mapped dynamic lighting is the primary presentation mode built on Phaser 4.3, while preserving semantic view/focus presets and replaceable art packs per place. Rooms and districts are authored as cohesive, hand-inked 2005 neutral-albedo single plates (with camera-locked plate swaps reserved strictly for architectural portals such as bedroom and front doors), retiring layered floating furniture cutouts in favor of per-location architectural normal maps, pixel-locked sky/window masks, GPU cone spotlights, and coordinate hotspots. Implement structured, semantic-ID-keyed assets behind the presentation-side resolver so future artwork and Inochi2D puppets can replace them without changing simulation or save contracts.

## D-015 — Roadmap execution order and initial place progression

Execute implementation sequentially following docs/ROADMAP.md (M1 through M7). For M3 initial world authoring, progress places in this order: Home, then Neighborhood, then School.

## D-016 — Endless Senior Year sandbox and recurring exam ranking loop

Away Message runs as an endless sandbox set during the player's senior year of high school without a hard graduation endpoint. Academic pacing is driven by a recurring exam cycle—a Midterm Exam roughly every 2 to 3 in-game weeks followed by a larger Major Exam—producing a Student Ranking that meaningfully affects mood, social appeal, reputation, and relationship opportunities.

## D-017 — AI-ready dialogue seam with 100% offline playability

Design narrative and dialogue contracts from Day 1 to support an optional AI realization layer over simulation-approved semantic utterance plans, while guaranteeing the entire game remains 100% playable offline through deterministic authored/symbolic fallbacks. The choice of narrative authoring tool (for example, inkjs versus structured JSON/storylet catalogs) remains open until M5.

## D-018 — English-only for initial versions with localization-ready IDs

Build player-facing text and dialogue generation in English only for the initial versions to keep compositional dialogue and authoring focused. Reference player-facing strings through stable content IDs rather than embedding prose in simulation logic so additional languages can be added cleanly later.

## D-019 — Point-buy character creation and lightweight data-driven extensibility

Define the rules and contracts for a CK3-inspired point-buy character creation system upfront (content catalogs expand later):

- **Point budget:** Configurable starting budget (default 10 points) spent across core attributes (`intellect`, `charm`, `appearance`, `composure`, `savvy`), positive/negative traits (with mutual-exclusion rules and a trait cap), and optional high-school starting perks.
- **Visual unlocks:** Portrait and appearance elements support optional `unlockRule` conditions (for example, higher `appearance` or specific traits unlocking extra portrait/styling elements), validated deterministically in pure simulation code (`validateCharacterDraft`) with automatic fallback if requirements are removed.
- **Lightweight extensibility (aligned with D-010):** Keep attributes, traits, perks, and visual options in mergeable data registries, compute effective stats through a small source-attributed modifier resolver (`{ sourceId, stat, op, value, expiresAt? }`), and express unlock/eligibility checks via a bounded set of typed condition objects rather than a broad custom scripting DSL.

## D-020 — Independent Motel Residence & Cross-Cultural Cozy Town (Alderbrook)

The protagonist lives independently as a high-school senior in **Cedarway Motel (Room 206)** paying a canonical **weekly motel lease ($140/week, 7-day billing cycle)** enforced by the engine-agnostic simulation and physical proximity rules. The town (**Alderbrook**) is a cozy, nostalgic cultural blend (neither strictly Japanese nor strictly American), anchoring core places including Cedarway Motel, Alder Ave. Transit Stop, Cedar Corner Market, Lantern & Steam Café, and Alderbrook High & Ridge Library.

## D-021 — Configurable Multi-Layer 2D PBR-Lite Pipeline & Spritesheet/Rapier2D Stage Motion

Scene plates and foreground occluders (such as Lantern & Steam Café's oak window table) use original de-lit neutral albedo paired with synthesized **normal**, configurable **height** (parallax/relief), **ambient occlusion**, and **emissive** channels (`SurfaceMaterialConfig`). Ambient motion combines 8-frame procedural spritesheets (candle flame, boiling kettle steam, tea steam, window rain glints) with presentation-only **Rapier2D** hanging prop chains (trailing ivy vines, curtain hems).

## D-022 — Layered 2.5D Spring-Bone Character Puppet Behind CharacterPresentationAdapter

Characters render via `LayeredCharacterPuppet` behind `CharacterPresentationAdapter` (preserving the drop-in seam for Inochi2D `.inx` puppets). Puppets support reactive expression switching (`neutral`, `smile`, `shy`, `thoughtful`, `focused`, `surprised`, `tired`), procedural blinking, breathing, talking cadence, pointer gaze tracking, ambient scene tinting, and damped spring-bone secondary motion for hair locks, woven scarves, cardigans, and hairpins.

