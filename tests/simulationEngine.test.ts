import {
  GAME_MINUTES_PER_DAY,
  REAL_MS_PER_GAME_MINUTE,
} from "../src/simulation/clock/worldClock";
import { SimulationEngine } from "../src/simulation/engine/SimulationEngine";
import { assertEqual, type TestCase } from "./assert";

export const tests: readonly TestCase[] = [
  {
    name: "SimulationEngine stays idle until started and suppresses sub-minute tick spam",
    run: () => {
      const engine = new SimulationEngine(450);

      const beforeStartEvents = engine.tick(REAL_MS_PER_GAME_MINUTE * 5);
      assertEqual(beforeStartEvents.length, 0);

      const startEvents = engine.handleCommand({ type: "start_simulation" });
      assertEqual(startEvents.length, 1);
      assertEqual(engine.getHudProjection().simulationStatus, "running");

      const subMinuteEvents = engine.tick(400);
      assertEqual(subMinuteEvents.length, 0);

      const minuteEvents = engine.tick(700);
      assertEqual(minuteEvents.length, 1);
      assertEqual(engine.getHudProjection().clock.formattedTime, "07:31");
    },
  },
  {
    name: "SimulationEngine emits day_rolled_over when crossing midnight",
    run: () => {
      const engine = new SimulationEngine(GAME_MINUTES_PER_DAY - 5);
      engine.handleCommand({ type: "start_simulation" });

      const events = engine.handleCommand({
        type: "advance_clock_minutes",
        minutes: 10,
      });

      assertEqual(events.length, 2);
      assertEqual(events[0]?.type, "hud_projection_updated");
      assertEqual(events[1]?.type, "day_rolled_over");

      const hud = engine.getHudProjection();
      assertEqual(hud.clock.dayNumber, 2);
      assertEqual(hud.clock.weekday, "Tuesday");
      assertEqual(hud.clock.formattedTime, "00:05");
    },
  },
  {
    name: "SimulationEngine exports and restores canonical save snapshots",
    run: () => {
      const source = new SimulationEngine(450);
      source.handleCommand({ type: "start_simulation" });
      source.handleCommand({ type: "set_clock_speed", speedMultiplier: 3 });
      source.handleCommand({ type: "advance_clock_minutes", minutes: 95 });

      const save = source.exportSave("slot_2", "2026-12-23T00:00:00.000Z");

      const restored = new SimulationEngine(0);
      const restoreEvents = restored.loadSave(save);
      assertEqual(restoreEvents.length, 1);

      const hud = restored.getHudProjection();
      assertEqual(hud.clock.formattedTime, "09:05");
      assertEqual(hud.clock.speedMultiplier, 3);
    },
  },
];
