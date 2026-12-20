# Implementation Roadmap

This roadmap organizes dependencies and major systems. It is not a demand to build one giant vertical slice. Work can be delivered in small, independently verifiable increments.

## M0 — Repository foundation

- Project identity and coding-agent instructions
- Product and architecture documentation
- Vite, React, TypeScript, and Babylon bootstrap
- Lint, type-check, and production-build commands
- Basic GitHub Actions validation

Status: established by the initial foundation commit. Run the commands in the target environment to verify them there.

## M1 — Application and presentation runtime

- Define lifecycle ownership for Babylon engine and scenes
- Establish the world host and presentation-mode contracts
- Add scene and place loading boundaries
- Define input routing between world and React UI
- Add asset resolution and disposal rules
- Keep illustrated VN scenes and 2D rendering first-class

## M2 — Simulation foundation

- Define serializable command, event, and query contracts
- Introduce the dedicated simulation worker as canonical owner
- Add shared world clock and deterministic tick policy
- Define bounded read models for UI and current world presentation
- Establish versioned save and migration contracts
- Add deterministic tests

## M3 — World and place model

- Town, district, place, space, view, focus, anchor, and station definitions
- Authored place presentation and interaction contracts
- District map and place navigation
- Bus stops, lines, fares, schedules, and travel continuity
- Venue operations and affordance availability

## M4 — Physical life and activities

- Item instances and location invariants
- Containers, carried items, and visible placements
- Shops, stock, purchases, bags, parcels, delivery, and pickup
- Jobs, shifts, stations, and place-bound activities
- Player interactions with authored world objects

## M5 — Character and narrative systems

- Character profiles and appearance contracts
- Inochi2D runtime adapter and authoring integration
- Dialogue, expressions, reactions, and relationship effects
- Routines, obligations, intent, appointments, and social encounters
- NPC presence and activity presentation

## M6 — In-world desktop

- Desktop shell and window management
- Local files and installed applications
- Browser and authored websites
- Messaging, email, and social services
- Hardware limits, startup, shutdown, and system utilities

## M7 — Production and optimization

- Repeatable 2D, puppet, and 3D asset pipelines
- Place authoring and validation tools
- Performance budgets for low-end browser and mobile devices
- Loading, memory, save migration, and accessibility passes
- Production audio and visual polish

Milestones are dependency guides. Do not implement future systems merely because they appear here; follow the user's current task and keep the project bootable.
