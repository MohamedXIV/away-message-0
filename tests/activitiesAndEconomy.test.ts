import assert from "node:assert/strict";

import { validateActivityCatalog } from "../src/activities/activitySystem";
import {
  DEFAULT_PARCEL_DELIVERY_MINUTES,
  INITIAL_ACTIVITY_CATALOG,
} from "../src/activities/initialActivityCatalog";
import {
  INITIAL_ITEM_CATALOG,
  PLAYER_BACKPACK_CONTAINER_ID,
} from "../src/items/initialItemCatalog";
import { SimulationEngine } from "../src/simulation/engine/SimulationEngine";
import {
  deserializeAndMigrateSave,
  serializeSaveDocument,
} from "../src/simulation/persistence/saveContracts";
import { INITIAL_WORLD_CATALOG } from "../src/world/catalog/initialWorldCatalog";
import { WorldRegistry } from "../src/world/registry";

export const tests = [
  {
    name: "INITIAL_ACTIVITY_CATALOG passes cross-catalog validation",
    run: () => {
      const worldRegistry = new WorldRegistry(INITIAL_WORLD_CATALOG);
      const errors = validateActivityCatalog(
        INITIAL_ACTIVITY_CATALOG,
        INITIAL_ITEM_CATALOG,
        worldRegistry,
      );
      assert.deepEqual(errors, []);
    },
  },
  {
    name: "Corner Mart purchase deducts cash, decrements stock, and spawns physical item in Backpack",
    run: () => {
      const engine = new SimulationEngine(9 * 60);

      // Cannot shop while still at Home
      engine.handleCommand({
        type: "buy_shop_item",
        shopId: "shop_corner_mart",
        definitionId: "item_def_granola_bar",
      });
      assert.match(engine.getHudProjection().lastNotice ?? "", /must be at/i);

      // Travel to Neighborhood and buy Granola Bar ($2.50)
      engine.handleCommand({
        type: "travel_to_place",
        placeId: "place_neighborhood",
        travelMinutes: 2,
      });
      engine.handleCommand({
        type: "buy_shop_item",
        shopId: "shop_corner_mart",
        definitionId: "item_def_granola_bar",
      });

      const hud = engine.getHudProjection();
      assert.equal(hud.cashCents, 2000 - 250);
      const shop = hud.activities.shops.find(
        (s) => s.shopId === "shop_corner_mart",
      );
      const barStock = shop?.items.find(
        (i) => i.definitionId === "item_def_granola_bar",
      );
      assert.equal(barStock?.remainingStock, 5);

      const backpack = hud.inventory.accessibleContainers.find(
        (c) => c.containerId === PLAYER_BACKPACK_CONTAINER_ID,
      );
      assert.ok(
        backpack?.items.some((i) => i.definitionId === "item_def_granola_bar"),
      );
    },
  },
  {
    name: "ordered parcel delivers after 90 game minutes and spawns physical item at Home",
    run: () => {
      const engine = new SimulationEngine(10 * 60);
      engine.handleCommand({
        type: "order_parcel",
        definitionId: "item_def_spiral_notebook",
      });

      assert.equal(engine.getHudProjection().activities.inTransitParcelCount, 1);

      engine.handleCommand({
        type: "advance_clock_minutes",
        minutes: DEFAULT_PARCEL_DELIVERY_MINUTES,
      });

      const hud = engine.getHudProjection();
      assert.equal(hud.activities.inTransitParcelCount, 0);
      assert.ok(
        hud.inventory.placeItems.some(
          (i) => i.definitionId === "item_def_spiral_notebook",
        ),
      );
    },
  },
  {
    name: "part-time job shift pays cash, advances clock, and prevents working twice in one day",
    run: () => {
      const engine = new SimulationEngine(15 * 60);
      engine.handleCommand({
        type: "travel_to_place",
        placeId: "place_neighborhood",
        travelMinutes: 2,
      });

      engine.handleCommand({
        type: "work_shift",
        jobId: "job_corner_mart_clerk",
      });

      const afterShift = engine.getHudProjection();
      assert.equal(afterShift.cashCents, 2000 + 1600);
      assert.equal(afterShift.clock.hour, 17);
      assert.equal(afterShift.clock.minute, 2);

      // Second shift same day is blocked
      engine.handleCommand({
        type: "work_shift",
        jobId: "job_corner_mart_clerk",
      });
      assert.match(
        engine.getHudProjection().lastNotice ?? "",
        /already completed/i,
      );
    },
  },
  {
    name: "place activities update study & energy and persist cleanly across save/load",
    run: () => {
      const engine = new SimulationEngine(8 * 60);
      engine.handleCommand({
        type: "perform_activity",
        activityId: "activity_study_home",
      });

      assert.equal(engine.getHudProjection().activities.studyScore, 10);
      assert.equal(engine.getHudProjection().activities.energy, 73);

      const raw = serializeSaveDocument(
        engine.exportSave("slot_m4_act", "2026-12-23T06:50:00.000Z"),
      );
      const parsed = deserializeAndMigrateSave(raw);
      assert.equal(parsed.ok, true);
      if (!parsed.ok) {
        return;
      }

      const restored = new SimulationEngine(8 * 60);
      restored.loadSave(parsed.save);
      assert.equal(restored.getHudProjection().activities.studyScore, 10);
      assert.equal(restored.getHudProjection().activities.energy, 73);
    },
  },
];
