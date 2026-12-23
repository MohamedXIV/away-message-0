import assert from "node:assert/strict";

import {
  INITIAL_ITEM_CATALOG,
  PLAYER_BACKPACK_CONTAINER_ID,
} from "../src/items/initialItemCatalog";
import { validateItemCatalog } from "../src/items/inventory";
import { SimulationEngine } from "../src/simulation/engine/SimulationEngine";
import {
  deserializeAndMigrateSave,
  serializeSaveDocument,
} from "../src/simulation/persistence/saveContracts";
import { INITIAL_WORLD_CATALOG } from "../src/world/catalog/initialWorldCatalog";
import { WorldRegistry } from "../src/world/registry";

export const tests = [
  {
    name: "INITIAL_ITEM_CATALOG passes physical continuity & reference validation",
    run: () => {
      const worldRegistry = new WorldRegistry(INITIAL_WORLD_CATALOG);
      const errors = validateItemCatalog(INITIAL_ITEM_CATALOG, worldRegistry);
      assert.deepEqual(errors, []);
    },
  },
  {
    name: "player can take items at Home and store them in School Locker only after traveling to School",
    run: () => {
      const engine = new SimulationEngine(8 * 60);

      // Cannot take CD player from School Locker while at Home
      engine.handleCommand({
        type: "move_item",
        itemInstanceId: "inst_cd_player_1",
        destination: {
          kind: "container",
          containerId: PLAYER_BACKPACK_CONTAINER_ID,
        },
      });
      assert.match(engine.getHudProjection().lastNotice ?? "", /not within reach/i);

      // Take Spiral Notebook from Bedroom Desk Drawer at Home
      engine.handleCommand({
        type: "move_item",
        itemInstanceId: "inst_notebook_1",
        destination: {
          kind: "container",
          containerId: PLAYER_BACKPACK_CONTAINER_ID,
        },
      });
      const backpackAtHome = engine
        .getHudProjection()
        .inventory.accessibleContainers.find(
          (c) => c.containerId === PLAYER_BACKPACK_CONTAINER_ID,
        );
      assert.ok(
        backpackAtHome?.items.some((i) => i.instanceId === "inst_notebook_1"),
      );

      // Travel to School (Monday 08:00 -> open) and move notebook into School Locker
      engine.handleCommand({
        type: "travel_to_place",
        placeId: "place_school",
        travelMinutes: 5,
      });
      engine.handleCommand({
        type: "move_item",
        itemInstanceId: "inst_notebook_1",
        destination: {
          kind: "container",
          containerId: "container_school_locker",
        },
      });

      const locker = engine
        .getHudProjection()
        .inventory.accessibleContainers.find(
          (c) => c.containerId === "container_school_locker",
        );
      assert.ok(locker?.items.some((i) => i.instanceId === "inst_notebook_1"));
    },
  },
  {
    name: "container capacity limits block overfilling",
    run: () => {
      const tinyCatalog = {
        ...INITIAL_ITEM_CATALOG,
        containers: INITIAL_ITEM_CATALOG.containers.map((c) =>
          c.containerId === PLAYER_BACKPACK_CONTAINER_ID
            ? { ...c, maxItems: 2 }
            : c,
        ),
      };
      const engine = new SimulationEngine(
        8 * 60,
        INITIAL_WORLD_CATALOG,
        undefined,
        undefined,
        tinyCatalog,
      );

      // Backpack already starts with 2 items (House Keys + Student ID)
      engine.handleCommand({
        type: "move_item",
        itemInstanceId: "inst_granola_bar_1",
        destination: {
          kind: "container",
          containerId: PLAYER_BACKPACK_CONTAINER_ID,
        },
      });
      assert.match(engine.getHudProjection().lastNotice ?? "", /is full/i);
    },
  },
  {
    name: "consuming an item assigns a terminal disposition and prevents further moves",
    run: () => {
      const engine = new SimulationEngine(8 * 60);

      // Cannot consume non-consumable keys
      engine.handleCommand({
        type: "dispose_item",
        itemInstanceId: "inst_house_keys_1",
        disposition: "consumed",
      });
      assert.match(
        engine.getHudProjection().lastNotice ?? "",
        /cannot be consumed/i,
      );

      // Consume Granola Bar at Home
      engine.handleCommand({
        type: "dispose_item",
        itemInstanceId: "inst_granola_bar_1",
        disposition: "consumed",
      });
      assert.equal(engine.getHudProjection().inventory.disposedCount, 1);

      // Attempting to move the consumed Granola Bar is rejected
      engine.handleCommand({
        type: "move_item",
        itemInstanceId: "inst_granola_bar_1",
        destination: {
          kind: "container",
          containerId: PLAYER_BACKPACK_CONTAINER_ID,
        },
      });
      assert.match(
        engine.getHudProjection().lastNotice ?? "",
        /cannot be moved/i,
      );
    },
  },
  {
    name: "save and load round-trip preserves physical item locations and dispositions",
    run: () => {
      const engine = new SimulationEngine(8 * 60);
      engine.handleCommand({
        type: "move_item",
        itemInstanceId: "inst_notebook_1",
        destination: {
          kind: "container",
          containerId: PLAYER_BACKPACK_CONTAINER_ID,
        },
      });
      engine.handleCommand({
        type: "dispose_item",
        itemInstanceId: "inst_granola_bar_1",
        disposition: "consumed",
      });

      const raw = serializeSaveDocument(
        engine.exportSave("slot_m4", "2026-12-23T06:40:00.000Z"),
      );
      const parsed = deserializeAndMigrateSave(raw);
      assert.equal(parsed.ok, true);
      if (!parsed.ok) {
        return;
      }

      const restored = new SimulationEngine(8 * 60);
      restored.loadSave(parsed.save);
      const hud = restored.getHudProjection();

      assert.equal(hud.inventory.disposedCount, 1);
      const backpack = hud.inventory.accessibleContainers.find(
        (c) => c.containerId === PLAYER_BACKPACK_CONTAINER_ID,
      );
      assert.ok(backpack?.items.some((i) => i.instanceId === "inst_notebook_1"));
    },
  },
];
