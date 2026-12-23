import { SimulationEngine } from "../src/simulation/engine/SimulationEngine";
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  SAVE_NAMESPACE,
  buildSaveStorageKey,
  deserializeAndMigrateSave,
  serializeSaveDocument,
} from "../src/simulation/persistence/saveContracts";
import {
  assertDeepEqual,
  assertEqual,
  assertThrows,
  assertTrue,
  type TestCase,
} from "./assert";

export const tests: readonly TestCase[] = [
  {
    name: "buildSaveStorageKey uses away-message-0 namespace and forbids colons",
    run: () => {
      const key = buildSaveStorageKey("slot_1");
      assertEqual(key, `${SAVE_NAMESPACE}_save_slot_1`);
      assertTrue(!key.includes(":"), "Save key must not contain colons");

      assertThrows(() => buildSaveStorageKey("slot:1"));
      assertThrows(() => buildSaveStorageKey(""));
    },
  },
  {
    name: "serializeSaveDocument and deserializeAndMigrateSave roundtrip cleanly",
    run: () => {
      const engine = new SimulationEngine(510);
      engine.handleCommand({ type: "set_clock_paused", paused: true });

      const save = engine.exportSave("slot_main", "2026-12-23T01:00:00.000Z");
      const json = serializeSaveDocument(save);
      const parsed = deserializeAndMigrateSave(json);

      assertTrue(parsed.ok, "Expected valid save to deserialize");
      if (parsed.ok) {
        assertEqual(parsed.migratedFromVersion, null);
        assertDeepEqual(parsed.save, save);
      }
    },
  },
  {
    name: "deserializeAndMigrateSave runs explicit version migration hooks",
    run: () => {
      const legacyPayload = JSON.stringify({
        namespace: SAVE_NAMESPACE,
        schemaVersion: 0,
        slotId: "slot_legacy",
        savedAtIso: "2026-12-22T12:00:00.000Z",
        minutesElapsed: 600,
      });

      const result = deserializeAndMigrateSave(legacyPayload, {
        0: (raw) => ({
          namespace: raw.namespace,
          schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
          slotId: raw.slotId,
          savedAtIso: raw.savedAtIso,
          simulation: {
            clock: {
              totalGameMinutes: Number(raw.minutesElapsed ?? 0),
              fractionalRealMs: 0,
              paused: false,
              speedMultiplier: 1,
            },
            activePlaceId: null,
            activeViewId: null,
          },
        }),
      });

      assertTrue(result.ok, "Expected v0 save to migrate to v1");
      if (result.ok) {
        assertEqual(result.migratedFromVersion, 0);
        assertEqual(result.save.simulation.clock.totalGameMinutes, 600);
      }
    },
  },
  {
    name: "deserializeAndMigrateSave rejects wrong namespace, corrupt JSON, and future versions",
    run: () => {
      assertEqual(deserializeAndMigrateSave("{bad-json").ok, false);

      const wrongNs = JSON.stringify({
        namespace: "other-game",
        schemaVersion: 1,
      });
      assertEqual(deserializeAndMigrateSave(wrongNs).ok, false);

      const futureVersion = JSON.stringify({
        namespace: SAVE_NAMESPACE,
        schemaVersion: CURRENT_SAVE_SCHEMA_VERSION + 1,
      });
      assertEqual(deserializeAndMigrateSave(futureVersion).ok, false);
    },
  },
];
