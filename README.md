# Away Message

**Working display title:** Away Message: Prologue  
**Repository, package, and save namespace:** away-message-0  
**Status:** Project foundation. Gameplay systems are not implemented yet.

Away Message is a character-driven life simulation set in a small town in 2005, during the player's senior year. It combines school, part-time work, relationships, social life, physical places and objects, and an in-world desktop with its own online services. Its presentation can move between illustrated visual-novel scenes, 2D and 2.5D compositions, isometric 3D, and full 3D.

The project is deliberately not locked to one visual style. Babylon.js is the shared world and presentation runtime; React owns complex interface experiences; the simulation remains independent of both.

## Start here

1. Read AGENTS.md.
2. Read docs/PROJECT_BRIEF.md and docs/DECISIONS.md.
3. Read docs/ARCHITECTURE.md before changing system boundaries.
4. Read docs/OPEN_DECISIONS.md before filling in unspecified design details.
5. Use AI_STUDIO_START.md when opening a fresh Google AI Studio coding session.

## Tech stack

- React 19 and TypeScript
- Vite 8
- Babylon.js 9 as the unified presentation and world-rendering runtime
- React for the in-world desktop, apps, dialogue, menus, inventory, and overlays
- A dedicated Web Worker as the intended owner of canonical simulation state
- Inochi2D behind an adapter boundary; integration is planned, not yet implemented
- Local-first persistence with versioned saves

The 2D visual-novel presentation is a first-class mode. Choosing Babylon.js does not mean every scene or character must be 3D.

## Run locally

Requirements: Node.js 22.12 or newer and npm.

- Install dependencies: npm install
- Start development: npm run dev
- Type-check: npm run typecheck
- Lint: npm run lint
- Production build: npm run build

The initial repository does not include a lockfile. Run npm install once, then commit the generated package-lock.json so local and CI installs become reproducible.

## Repository map

- src/app — React application shell
- src/presentation/babylon — Babylon engine lifecycle and world host
- docs — product, architecture, simulation, world, art, and roadmap decisions
- AGENTS.md — mandatory instructions for coding agents
- GEMINI.md — short entry point for Gemini-based tools
- AI_STUDIO_START.md — reusable Google AI Studio kickoff prompt

Additional source modules should be introduced when their first real implementation is needed. Do not create empty placeholder packages or a monorepo prematurely.

## Project rules

- Simulation state is canonical. Renderers and UI are projections of it.
- Simulation code must not depend on Babylon.js, React, or browser rendering APIs.
- A place is authored world content, not a Babylon Scene class.
- Physical items must always have a meaningful location or terminal disposition.
- Keep content data-driven and visual assets replaceable through stable IDs.
- Do not add a second game engine without an explicit architecture decision.
- Do not invent unresolved story, calendar, character, or world details. See docs/OPEN_DECISIONS.md.
