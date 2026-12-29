import { GAME_MINUTES_PER_DAY } from "../src/simulation/clock/worldClock";
import { SimulationEngine } from "../src/simulation/engine/SimulationEngine";
import { INITIAL_WORLD_CATALOG } from "../src/world/catalog/initialWorldCatalog";
import { computeTownMapAtmosphere } from "../src/world/mapAtmosphere";
import { WorldRegistry } from "../src/world/registry";
import { evaluatePlaceOpeningHours } from "../src/world/schedule";
import {
  INITIAL_TRANSIT_CATALOG,
  getNextBusDepartures,
  validateTransitCatalog,
} from "../src/world/transit";
import { assertEqual, assertTrue, type TestCase } from "./assert";

export const tests: readonly TestCase[] = [
  {
    name: "INITIAL_TRANSIT_CATALOG passes validation against INITIAL_WORLD_CATALOG",
    run: () => {
      const registry = new WorldRegistry(INITIAL_WORLD_CATALOG);
      const errors = validateTransitCatalog(INITIAL_TRANSIT_CATALOG, registry);
      assertEqual(errors.length, 0, errors.join("; "));
    },
  },
  {
    name: "evaluatePlaceOpeningHours enforces High School weekday hours",
    run: () => {
      const registry = new WorldRegistry(INITIAL_WORLD_CATALOG);
      const school = registry.getPlace("place_school");
      assertTrue(school !== null, "Expected place_school to exist");
      if (!school) {
        return;
      }

      const mondayMorning = evaluatePlaceOpeningHours(school, 480);
      assertEqual(mondayMorning.isOpen, true);

      const mondayEvening = evaluatePlaceOpeningHours(school, 1140);
      assertEqual(mondayEvening.isOpen, false);
      assertEqual(mondayEvening.nextOpenFormatted, "Opens Tuesday at 07:30");

      const saturdayMorning = evaluatePlaceOpeningHours(
        school,
        GAME_MINUTES_PER_DAY * 5 + 600,
      );
      assertEqual(saturdayMorning.isOpen, false);
      assertEqual(saturdayMorning.nextOpenFormatted, "Opens Monday at 07:30");
    },
  },
  {
    name: "SimulationEngine blocks travel to closed High School with notice",
    run: () => {
      const engine = new SimulationEngine(1140);
      engine.handleCommand({
        type: "travel_to_place",
        placeId: "place_school",
        travelMinutes: 10,
      });

      const hud = engine.getHudProjection();
      assertEqual(hud.activePlaceId, "place_home");
      assertTrue(
        hud.lastNotice !== null && hud.lastNotice.includes("closed"),
        "Expected closed notice when travelling to High School after hours",
      );
    },
  },
  {
    name: "take_bus deducts fare, advances clock by wait+ride, and moves to destination stop",
    run: () => {
      const engine = new SimulationEngine(450);
      engine.handleCommand({
        type: "travel_to_place",
        placeId: "place_neighborhood",
        viewId: "view_neighborhood_bus_stop",
        travelMinutes: 2,
      });

      const quotes = getNextBusDepartures(
        INITIAL_TRANSIT_CATALOG,
        "place_neighborhood",
        engine.getHudProjection().clock.totalGameMinutes,
      );
      assertEqual(quotes.length, 1);
      assertEqual(quotes[0]?.departureFormatted, "07:40");

      engine.handleCommand({
        type: "take_bus",
        lineId: "bus_line_1",
        toStopId: "stop_school_gate",
      });

      const hud = engine.getHudProjection();
      assertEqual(hud.activePlaceId, "place_school");
      assertEqual(hud.activeViewId, "view_school_entrance");
      assertEqual(hud.cashCents, 1850);
      assertEqual(hud.clock.formattedTime, "07:48");
    },
  },
  {
    name: "take_bus rejects boarding when cash is below fare",
    run: () => {
      const engine = new SimulationEngine(
        450,
        INITIAL_WORLD_CATALOG,
        INITIAL_TRANSIT_CATALOG,
        100,
      );
      engine.handleCommand({
        type: "travel_to_place",
        placeId: "place_neighborhood",
        viewId: "view_neighborhood_bus_stop",
        travelMinutes: 2,
      });
      engine.handleCommand({
        type: "take_bus",
        lineId: "bus_line_1",
        toStopId: "stop_school_gate",
      });

      const hud = engine.getHudProjection();
      assertEqual(hud.activePlaceId, "place_neighborhood");
      assertEqual(hud.cashCents, 100);
      assertTrue(
        hud.lastNotice !== null && hud.lastNotice.includes("Insufficient"),
        "Expected insufficient funds notice",
      );
    },
  },
  {
    name: "computeTownMapAtmosphere transitions cleanly across morning, sunset, night, and rain",
    run: () => {
      const morning = computeTownMapAtmosphere(9 * 60, "clear");
      assertEqual(morning.phase, "morning");
      assertEqual(morning.phaseLabel, "Morning");
      assertEqual(morning.lanternOpacity, 0);
      assertEqual(morning.moonShimmerOpacity, 0);
      assertEqual(morning.isRaining, false);

      const sunset = computeTownMapAtmosphere(18 * 60, "clear");
      assertEqual(sunset.phase, "sunset");
      assertEqual(sunset.phaseLabel, "Sunset");
      assertTrue(
        sunset.lanternOpacity > 0.3 && sunset.lanternOpacity < 1,
        "Expected sunset to softly warm up town streetlamps",
      );

      const night = computeTownMapAtmosphere(22 * 60, "clear");
      assertEqual(night.phase, "night");
      assertEqual(night.phaseLabel, "Night");
      assertEqual(night.lanternOpacity, 1);
      assertTrue(
        night.moonShimmerOpacity > 0.5,
        "Expected moonlight shimmer on river at night",
      );

      const rainyMorning = computeTownMapAtmosphere(9 * 60, "light_rain");
      assertEqual(rainyMorning.isRaining, true);
      assertTrue(
        rainyMorning.lanternOpacity > morning.lanternOpacity,
        "Expected rainy weather to lift streetlamp glow during daytime",
      );
    },
  },
];
