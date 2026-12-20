# World Model

## World hierarchy

The intended authored world hierarchy is:

Town → District → Place → Space → View → Focus

- **Town** is the single simulated world.
- **District** groups places geographically and socially.
- **Place** is a semantic location such as a home, diner, school, library, shop, bus stop, or workplace.
- **Space** describes a functional area within a place.
- **View** is an authored visual composition shown to the player.
- **Focus** is a closer view or interaction context for a specific object, station, character, or area.
- **Anchor** is a semantic position where an item, character, or interaction can appear.
- **Station** is a functional point used by venue operations, such as a counter, desk, kitchen station, seat, or register.

A Place is data plus presentation. It is not a Babylon Scene class and must not inherit from renderer types.

## Place depth

Not every place needs the production depth of the player's primary room.

Use flexible content tiers:

- Hero — several authored views and deep physical interaction
- Major — one or more living views with selected focus views
- Normal — one strong view and a few meaningful interaction areas
- Light — a compact scene with limited interactions
- Contextual — a minimal presentation for a service or event

These are production guidelines, not rigid engine types. A place can be promoted later without changing its stable ID or existing save references.

## Districts and transport

The town is one simulation, presented through districts. Bus routes and stops connect districts and places. A bus trip is a real simulation activity with origin, destination, departure, duration, route, and arrival.

Do not reduce travel to arbitrary teleportation. Presentation may summarize or transition through a trip, but the simulation must preserve travel time and continuity.

NPCs use the same travel truth as the player. Off-screen characters can be in transit and can arrive at destinations without being rendered continuously.

## Living venues

A venue exposes available operations and affordances based on its current state.

Examples include:

- Coffee service requires an available worker, stock, and a working machine.
- A seat can be occupied or free.
- A shop can sell only stock it actually has.
- A workplace role can be active only when the assigned worker is present and the shift is valid.

The venue graph describes what can happen at a place. It does not replace a character's goals, needs, intent, or planning.

## Player presentation

The baseline is authored place navigation, not continuous city traversal. The player chooses places, enters composed views, focuses on objects or people, and performs contextual interactions.

Do not add WASD movement, street collision, city navmeshes, or NPC street pathfinding without an explicit change to the game design.
