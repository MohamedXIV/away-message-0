# Open Decisions

These topics are intentionally not frozen. Coding agents must not invent final answers. When implementation depends on one of them, present a concise proposal and ask the user.

## World and narrative

- Exact school-term and graduation pacing (numeric days paired with weekdays and continuous 1 real second = 1 in-game minute pacing are accepted in D-013).
- Final town name, district names, map layout, and expanded place roster beyond the initial Home -> Neighborhood -> School progression accepted in D-015.
- Final protagonist background, character roster, relationship arcs, and chapter structure.
- How additional locations beyond the initial Home -> Neighborhood -> School progression are discovered and unlocked.

## Presentation and characters

- Exact Inochi2D-to-Babylon integration: overlay, textured plane, or native renderer.
- Which characters remain 2D puppets in the world and whether any require 3D locomotion.
- Secondary per-location presentation modes and camera/view requirements beyond the primary 2D visual-novel mode accepted in D-014.
- Final visual style, asset dimensions, lighting targets, and animation budget (structured placeholders behind the asset resolver are used initially per D-014).

## Technology and production

- Audio implementation and authoring workflow.
- Content authoring tools and schema-validation approach.
- Minimum supported browsers and target-device performance budgets.
- Local save storage implementation and long-term backup/export behavior.
- Whether cloud sync is ever needed; it is not a prerequisite for the initial game.
- Any native desktop or mobile packaging beyond the browser target.

## Rule for agents

Do not fill these gaps with invented lore, dates, names, schedules, character biographies, or technical dependencies. Keep uncertain values configurable and label proposals as proposals until approved.
