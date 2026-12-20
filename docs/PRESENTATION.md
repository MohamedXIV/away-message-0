# Presentation and Rendering

## Babylon.js is the shared runtime, not an art-style mandate

Babylon.js is the selected world and presentation runtime. Use it as a flexible renderer for multiple presentation modes:

1. Illustrated visual-novel scenes — authored background art, layered effects, expressive character presentation, and dialogue.
2. 2D scenes — sprites, atlases, frame animation, layers, parallax, particles, and camera movement.
3. 2.5D scenes — layered artwork, depth, planes, selective 3D props, and composited characters.
4. Isometric 3D — real geometry and lighting with an authored isometric camera.
5. Perspective 3D — rooms, interiors, objects, and other scenes where real spatial depth adds value.

A single place may use more than one mode when that serves the scene. Do not convert a strong illustrated VN scene into 3D without a clear artistic or gameplay reason.

## React and Babylon responsibilities

React owns the complex interface layer:

- In-world desktop and its applications
- Browser, messaging, email, files, and settings
- Dialogue boxes, choices, menus, inventory panels, and overlays
- Accessibility-friendly interface controls and text

Babylon owns the spatial presentation layer:

- World and place rendering
- Cameras, layers, lights, shadows, particles, and post-processing
- Spatial picking and world interactions
- 3D objects, animation, and spatial audio integration points
- 2D sprites and textured planes when used inside a world scene

Use Babylon GUI only when a control genuinely belongs in 3D space. Do not rebuild the full desktop or dialogue UI in Babylon GUI.

## Character presentation

Inochi2D is the planned technology for expressive 2D puppets and VN close-ups. It must be integrated through an Away-owned character presentation contract.

The game should request semantic actions such as expression, motion, outfit, or appearance changes. Inochi-specific parameter names and WASM details belong inside the adapter.

The exact Babylon integration method is still open. Possible approaches include a transparent 2D overlay, a textured plane inside a Babylon scene, or a native Babylon renderer. Do not assume one is already implemented or expose the choice throughout gameplay code.

If later gameplay requires characters to turn and move freely in 3D, evaluate a separate 3D character representation. Do not discard the 2D puppet pipeline by assumption.

## Presentation must not own gameplay

A renderer may animate a character walking to a seat, but it must not decide whether the seat is available or whether the character should visit the venue. It consumes simulation intent and presentation data.

Camera, lighting, animation, and visual effects must not change canonical simulation state.
