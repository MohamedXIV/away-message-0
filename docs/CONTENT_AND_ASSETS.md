# Content and Asset Pipeline

## Content is data

Places, districts, views, anchors, stations, characters, items, activities, dialogue, and visual references should be represented by validated authored data.

Do not hardcode world content into Babylon scene construction or React component trees. Renderer code should load and present content definitions.

## Stable semantic IDs

Use stable IDs for gameplay and content references. A save should refer to a place, character, item definition, anchor, or visual ID — not a filename, URL, Babylon mesh name, or array position.

Do not rename IDs casually after they have been used in saves or content references.

## Visual resolution

Use the pipeline:

Semantic visual ID → Asset Resolver → presentation-specific asset

The same semantic content can resolve to an illustrated background, sprite, puppet, GLB model, material, animation, or another approved representation.

Changing an asset or presentation mode should not require rewriting simulation logic or save data.

## Asset families

The project may use:

- Illustrated 2D backgrounds and transparent layers
- Sprite sheets and texture atlases
- Inochi2D puppet assets
- GLB/glTF models and animation clips
- Materials, textures, normal maps, and environment assets
- UI artwork, icons, and typography
- Music, ambience, and sound effects

Do not require every item to have a 3D model. Choose the cheapest asset form that supports the authored views in which the item is meaningfully visible.

## Runtime loading

Keep asset manifests and loading policy separate from gameplay state. Support lazy loading of place-specific assets. Release renderer resources when appropriate and avoid loading the entire town's visual content at once.

The simulation may know about every place and character while the renderer loads only the content needed for the current presentation.
