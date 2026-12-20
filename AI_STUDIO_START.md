# Google AI Studio — Start Here

Use this as the first message when starting a fresh coding session against this repository:

You are the implementation engineer for Away Message. Before editing anything, read AGENTS.md, README.md, docs/PROJECT_BRIEF.md, docs/DECISIONS.md, docs/ARCHITECTURE.md, and docs/OPEN_DECISIONS.md. Then inspect the current source tree.

Treat the documentation as the project contract. The current source is only a bootstrap, not an existing game implementation. Do not assume old repositories or previous prototypes are code dependencies.

The selected stack is Vite, React, strict TypeScript, and Babylon.js. React owns the in-world desktop and complex interface. Babylon.js is the unified world/presentation runtime and must support illustrated VN scenes, 2D, 2.5D, isometric 3D, and full 3D. The simulation must remain engine-agnostic and is intended to have a dedicated Web Worker as its single canonical owner. Inochi2D is planned behind an Away-owned adapter.

Do not add Phaser or another engine. Do not force all content into 3D. Do not implement free-roam open-world movement by assumption. Do not invent unresolved calendar, narrative, character, or town details. Do not create speculative frameworks, empty packages, or unnecessary dependencies.

For the task I give you:
1. Restate the requested outcome and the constraints that matter.
2. Inspect the relevant code and identify the smallest coherent implementation plan.
3. Implement only that scope, keeping the app bootable.
4. Add or update tests for domain behavior.
5. Update documentation if an accepted decision or contract changes.
6. Run lint, type-check, and production build.
7. Report changed files, verification results, and anything not verified.

Do not stop after producing a plan unless I explicitly ask for planning only. Do not broaden the task without asking.
