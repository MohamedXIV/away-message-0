# Simulation Contract

## Canonical truth

The simulation owns gameplay truth for:

- World time and calendar progression
- Player and NPC location, presence, and travel
- Needs, routines, schedules, obligations, and goals
- Relationships, social knowledge, and world events
- Activities, jobs, venue operations, and commerce
- Physical items, containers, parcels, and ownership
- Progression and save state

React and Babylon display projections of this truth. They do not own a parallel version of it.

## Character life model

Character behavior is separated into distinct responsibilities:

- Life Matrix — routines, needs, obligations, relationships, goals, and time pressure
- Intent — what a character is currently trying to accomplish and why
- Activity planning — selecting a feasible activity and place
- Venue operations — what a place can currently offer
- Visible execution — the renderer presents arrival, sitting, working, ordering, talking, and other actions

The simulation decides why and when. The world model decides what is available where. The renderer decides how the result looks and moves.

Do not turn the venue graph into a character brain. Do not replace these explicit systems with a generic GOAP planner or broad behavior DSL.

## Off-screen continuity

The world continues when a place is not visible. NPCs can work, travel, wait, attend appointments, shop, meet others, and return home without requiring a rendered actor for every minute.

Use coarse simulation where appropriate, but preserve semantic outcomes and travel continuity. When a location becomes visible, its presentation is reconstructed from the current simulation projection.

## World time

Use one shared world-time authority. The current design direction is an elapsed world-minute clock from which date, weekday, time of day, season, and events can be derived.

The exact calendar presentation and pacing are unresolved. Do not hardcode a year length, school-term length, or days-per-month until the user decides them. See OPEN_DECISIONS.md.

## Physical items

An item is an instance with a stable identity and a current location or terminal disposition.

Valid location concepts include:

- Carried by a character, in a hand, pocket, or bag
- Inside a container such as a drawer, wardrobe, fridge, shelf, or parcel
- Placed at a world anchor
- Held in store stock
- In transit or contained in a delivery parcel
- Consumed, discarded, or otherwise terminal

The player's bag is a container, not a separate ownership-only inventory system. Buying an item does not make it magically appear at home; represent pickup, carrying, delivery, placement, and use as appropriate to the activity.

## Determinism and saves

Use seeded randomness for outcomes that must be reproducible. Avoid hidden nondeterministic behavior in simulation rules.

Persist semantic state only. Saves must be versioned and migrated explicitly. Renderer state, Babylon objects, and React component state are not save data.

## Worker protocol

The intended model is one dedicated simulation worker as the single writer.

- Commands are explicit and validated.
- Events represent meaningful outcomes.
- Queries return bounded read-only projections.
- Messages are serializable and versionable.
- Full snapshots are explicit operations, not the default update mechanism.

Add tests for deterministic domain logic and save migrations as those systems are implemented.
