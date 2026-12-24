import { resolveAmbienceForEnvironment } from "../src/audio/spatialAudioEngine";
import { canBuyHardwareUpgradeInSpace } from "../src/computer/hardwareUpgrades";
import {
  createInitialPcFleetState,
  installHardwareUpgradeInFleet,
  installSoftwareInFleet,
  resolveTerminalIdForFocus,
  recordPurchasedHardwareUpgrade,
} from "../src/computer/pcFleetController";
import { SimulationEngine } from "../src/simulation/engine/SimulationEngine";
import {
  createSaveDocument,
  deserializeAndMigrateSave,
  serializeSaveDocument,
} from "../src/simulation/persistence/saveContracts";
import { INITIAL_WORLD_CATALOG } from "../src/world/catalog/initialWorldCatalog";
import { validateWorldCatalog } from "../src/world/registry";
import { assertEqual, assertTrue, type TestCase } from "./assert";

export const tests: readonly TestCase[] = [
  {
    name: "NetPulse Internet Café interior & Booth #4 pass catalog validation with OrionOS 6.0 + DSL",
    run: () => {
      assertEqual(validateWorldCatalog(INITIAL_WORLD_CATALOG).length, 0);
      assertEqual(
        resolveTerminalIdForFocus("focus_internet_cafe_pc"),
        "terminal_internet_cafe",
      );

      const fleet = createInitialPcFleetState(450);
      const cafePc = fleet.terminals.terminal_internet_cafe;
      assertTrue(cafePc !== undefined, "Expected NetPulse Booth #4 terminal");
      assertEqual(cafePc.ownership, "public");
      assertEqual(cafePc.hardware.osId, "orion60");
      assertEqual(cafePc.hardware.ramMb, 512);
      assertEqual(cafePc.hardware.connectionTierId, "conn_dsl_512k");
      assertEqual(fleet.connectedByTerminalId.terminal_internet_cafe, true);
      assertTrue(
        cafePc.installedSoftware.soft_net_navigator_3 !== undefined,
        "Expected NetNavigator 3.1 pre-installed on NetPulse Booth #4",
      );

      const ambience = resolveAmbienceForEnvironment({
        spaceId: "space_neighborhood_internet_cafe",
        indoor: true,
        hour: 19,
      });
      assertTrue(ambience.length >= 2, "Expected café ambience layers");
    },
  },
  {
    name: "Physical Proximity Law enforces buying PC parts only inside NetPulse Café & unlocks Home OrionOS 6.0 + NetNavigator 3.1",
    run: () => {
      assertEqual(
        canBuyHardwareUpgradeInSpace({
          playerPlaceId: "place_neighborhood",
          playerSpaceId: "space_neighborhood_street",
        }),
        false,
      );
      assertEqual(
        canBuyHardwareUpgradeInSpace({
          playerPlaceId: "place_neighborhood",
          playerSpaceId: "space_neighborhood_internet_cafe",
        }),
        true,
      );

      let fleet = createInitialPcFleetState(450);
      // Before RAM upgrade, OrionOS 6.0 cannot install on 256 MB Home PC
      fleet = recordPurchasedHardwareUpgrade(fleet, "upgrade_os_orion60");
      fleet = installHardwareUpgradeInFleet(
        fleet,
        "terminal_home_desk",
        "upgrade_os_orion60",
      );
      assertEqual(fleet.terminals.terminal_home_desk.hardware.osId, "orion50");

      // Buy + install 256 MB RAM stick -> 512 MB RAM -> install OrionOS 6.0 -> install NetNavigator 3.1
      fleet = recordPurchasedHardwareUpgrade(fleet, "upgrade_ram_256mb");
      fleet = installHardwareUpgradeInFleet(
        fleet,
        "terminal_home_desk",
        "upgrade_ram_256mb",
      );
      assertEqual(fleet.terminals.terminal_home_desk.hardware.ramMb, 512);

      fleet = installHardwareUpgradeInFleet(
        fleet,
        "terminal_home_desk",
        "upgrade_os_orion60",
      );
      assertEqual(fleet.terminals.terminal_home_desk.hardware.osId, "orion60");

      fleet = installSoftwareInFleet(
        fleet,
        "terminal_home_desk",
        "soft_net_navigator_3",
        500,
      );
      assertTrue(
        fleet.terminals.terminal_home_desk.installedSoftware
          .soft_net_navigator_3 !== undefined,
        "Expected NetNavigator 3.1 to install after RAM + OrionOS 6.0 upgrades",
      );

      // Buy + install DSL modem -> always-on broadband
      fleet = recordPurchasedHardwareUpgrade(fleet, "upgrade_dsl_modem");
      fleet = installHardwareUpgradeInFleet(
        fleet,
        "terminal_home_desk",
        "upgrade_dsl_modem",
      );
      assertEqual(
        fleet.terminals.terminal_home_desk.hardware.connectionTierId,
        "conn_dsl_512k",
      );
      assertEqual(fleet.connectedByTerminalId.terminal_home_desk, true);
    },
  },
  {
    name: "Save contracts persist playerNeeds & ownedHardwareUpgrades cleanly with colon-free validation",
    run: () => {
      const engine = new SimulationEngine(510);
      const save = createSaveDocument(
        engine.getCanonicalState(),
        "slot_cafe_test",
        "2026-12-24T00:00:00.000Z",
        {
          playerNeeds: {
            energy: 68,
            hunger: 52,
            hygiene: 84,
            social: 71,
            stress: 35,
            focus: 79,
          },
          ownedHardwareUpgrades: ["upgrade_ram_256mb", "upgrade_dsl_modem"],
        },
      );

      const parsed = deserializeAndMigrateSave(serializeSaveDocument(save));
      assertTrue(parsed.ok, "Expected extended save document to deserialize");
      if (parsed.ok) {
        assertEqual(parsed.save.simulation.playerNeeds?.stress, 35);
        assertEqual(parsed.save.simulation.playerNeeds?.hunger, 52);
        assertEqual(
          parsed.save.simulation.ownedHardwareUpgrades?.length,
          2,
        );
      }
    },
  },
];
