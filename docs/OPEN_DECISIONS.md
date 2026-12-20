# Open Decisions

These topics are intentionally not frozen. Coding agents must not invent final answers. When implementation depends on one of them, present a concise proposal and ask the user.

## World and narrative

- Exact calendar display and pacing: simple day numbering versus months, years, and a fully displayed calendar.
- Exact school-term and graduation pacing.
- Final town name, district names, map layout, and initial place roster.
- Final protagonist background, character roster, relationship arcs, and chapter structure.
- Which locations are available at the start and how new places are discovered.

## Presentation and characters

- Exact Inochi2D-to-Babylon integration: overlay, textured plane, or native renderer.
- Which characters remain 2D puppets in the world and whether any require 3D locomotion.
- Per-location presentation mode and camera/view requirements.
- Final visual style, asset dimensions, lighting targets, and animation budget.

## Technology and production

- Audio implementation and authoring workflow.
- Content authoring tools and schema-validation approach.
- Minimum supported browsers and target-device performance budgets.
- Local save storage implementation and long-term backup/export behavior.
- Whether cloud sync is ever needed; it is not a prerequisite for the initial game.
- Any native desktop or mobile packaging beyond the browser target.

## Rule for agents

Do not fill these gaps with invented lore, dates, names, schedules, character biographies, or technical dependencies. Keep uncertain values configurable and label proposals as proposals until approved.
