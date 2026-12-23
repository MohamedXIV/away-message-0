import { SimulationEngine } from "../src/simulation/engine/SimulationEngine";
import { INITIAL_WORLD_CATALOG } from "../src/world/catalog/initialWorldCatalog";
import { validateWorldCatalog } from "../src/world/registry";
import { assertEqual, assertTrue, type TestCase } from "./assert";

export const tests: readonly TestCase[] = [
  {
    name: "INITIAL_WORLD_CATALOG passes strict validation with zero errors",
    run: () => {
      const errors = validateWorldCatalog(INITIAL_WORLD_CATALOG);
      assertEqual(errors.length, 0, errors.join("; "));
    },
  },
  {
    name: "validateWorldCatalog rejects colon identifiers and broken references",
    run: () => {
      const brokenCatalog = {
        ...INITIAL_WORLD_CATALOG,
        town: {
          ...INITIAL_WORLD_CATALOG.town,
          townId: "town:invalid",
          defaultPlaceId: "place_missing",
        },
      };

      const errors = validateWorldCatalog(brokenCatalog);
      assertTrue(errors.length >= 2, "Expected colon and missing place errors");
    },
  },
  {
    name: "SimulationEngine navigates Home -> Neighborhood -> School with views and focus",
    run: () => {
      const engine = new SimulationEngine(450);

      assertEqual(engine.getHudProjection().activePlaceId, "place_home");
      assertEqual(engine.getHudProjection().activeViewId, "view_home_bedroom");

      engine.handleCommand({ type: "enter_focus", focusId: "focus_home_desk" });
      assertEqual(engine.getHudProjection().activeFocusId, "focus_home_desk");

      engine.handleCommand({ type: "exit_focus" });
      assertEqual(engine.getHudProjection().activeFocusId, null);

      engine.handleCommand({
        type: "travel_to_place",
        placeId: "place_neighborhood",
        viewId: "view_neighborhood_street",
        travelMinutes: 2,
      });
      assertEqual(
        engine.getHudProjection().activePlaceId,
        "place_neighborhood",
      );
      assertEqual(engine.getHudProjection().clock.formattedTime, "07:32");

      engine.handleCommand({
        type: "travel_to_place",
        placeId: "place_school",
        viewId: "view_school_entrance",
        travelMinutes: 15,
      });
      assertEqual(engine.getHudProjection().activePlaceId, "place_school");
      assertEqual(engine.getHudProjection().clock.formattedTime, "07:47");

      engine.handleCommand({
        type: "switch_view",
        viewId: "view_school_classroom",
      });
      assertEqual(
        engine.getHudProjection().activeViewId,
        "view_school_classroom",
      );
    },
  },
];
