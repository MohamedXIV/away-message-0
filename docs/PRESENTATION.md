# Presentation and Rendering

## Phaser 4.3 is the shared runtime, not an art-style mandate

Phaser 4.3 ("Arrakis") is the selected world and presentation runtime (superseding Babylon.js by explicit user decision). Use it for high-craft illustrated 2D and 2.5D visual-novel scenes:

1. Illustrated visual-novel scenes — cohesive neutral-albedo single-plate rooms and districts paired with OpenGL 2D architectural normal maps, real-time dynamic lights, GPU cone spotlights, pixel-locked sky/window masks, and camera-locked portal swaps (closed/open doors).
2. Atmospheric 2D effects — Phaser 4.3 unified filters (`Glow`, `ColorMatrix`, `Vignette`), additive practical emitters, sunbeam dust motes, rain particles, and smooth camera focus zoom/parallax.
3. Interactive spatial hotspots & expressive characters — lightweight coordinate hotspot zones aligned to single-plate landmarks plus cohesive 2005 cel-shaded character portraits behind an Away-owned presentation adapter.

Keep 2D VN presentation first-class and avoid forcing illustrated scenes into heavy 3D geometry or floating furniture cutout layers.

## React and Phaser responsibilities

React owns the complex interface layer:

- In-world desktop and its applications
- Browser, messaging, email, files, and settings
- Dialogue boxes, choices, menus, inventory panels, and overlays
- Accessibility-friendly interface controls and text

Phaser 4.3 owns the spatial presentation layer:

- World and place rendering (`WorldStageScene`)
- Cameras, dynamic lights (`LightsManager` + GPU cones), normal maps, particles, and unified GPU filters
- Spatial hotspot zones and world interactions
- Camera-locked door portal swaps and visual transitions

Do not rebuild the full desktop or dialogue UI inside Phaser.

## Character presentation

Inochi2D is the planned technology for expressive 2D puppets and VN close-ups. It must be integrated through an Away-owned character presentation contract.

The game should request semantic actions such as expression, motion, outfit, or appearance changes. Inochi-specific parameter names and WASM details belong inside the adapter.

The exact Phaser integration method is still open (transparent 2D overlay or custom WebGL texture inside Phaser). Do not assume one is already implemented or expose the choice throughout gameplay code.

## Presentation must not own gameplay

A renderer may animate a character walking to a seat, but it must not decide whether the seat is available or whether the character should visit the venue. It consumes simulation intent and presentation data.

Camera, lighting, animation, and visual effects must not change canonical simulation state.
