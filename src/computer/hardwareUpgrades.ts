import { canAccessFacilityInSpace } from "../world/spatialPresence";
import {
  upgradeTerminalOs,
  type ComputerTerminal,
  type SimulationResult,
} from "./pcSimulator";

export type HardwareUpgradeId =
  | "upgrade_ram_256mb"
  | "upgrade_dsl_modem"
  | "upgrade_os_orion60";

export interface HardwareUpgradeDefinition {
  readonly upgradeId: HardwareUpgradeId;
  readonly displayName: string;
  readonly summary: string;
  readonly priceCents: number;
  readonly requiresRamMb?: number;
}

export const NETPULSE_CAFE_PLACE_ID = "place_neighborhood" as const;
export const NETPULSE_CAFE_SPACE_ID = "space_neighborhood_internet_cafe" as const;

export const HARDWARE_UPGRADE_CATALOG: readonly HardwareUpgradeDefinition[] = [
  {
    upgradeId: "upgrade_ram_256mb",
    displayName: "256 MB DDR RAM Stick",
    summary: "Expands personal PC memory by +256 MB (enables OrionOS 6.0 & heavier apps).",
    priceCents: 3500,
  },
  {
    upgradeId: "upgrade_dsl_modem",
    displayName: "Hometown DSL 512k Modem",
    summary: "Upgrades home 56k dial-up to always-on 512 Kbps DSL broadband.",
    priceCents: 4500,
  },
  {
    upgradeId: "upgrade_os_orion60",
    displayName: "OrionOS 6.0 Upgrade Disc",
    summary: "Upgrades OrionOS 5.0 to OrionOS 6.0 (2006). Requires 512 MB RAM; unlocks NetNavigator 3.1.",
    priceCents: 5500,
    requiresRamMb: 512,
  },
] as const;

export function getHardwareUpgradeDefinition(
  upgradeId: HardwareUpgradeId,
): HardwareUpgradeDefinition {
  const found = HARDWARE_UPGRADE_CATALOG.find(
    (item) => item.upgradeId === upgradeId,
  );
  if (!found) {
    throw new Error(`Unknown hardware upgrade "${upgradeId}".`);
  }
  return found;
}

/**
 * Physical Proximity Law:
 * PC hardware parts and OS upgrade discs can ONLY be purchased while physically
 * standing inside NetPulse Internet Café & PC Parts.
 */
export function canBuyHardwareUpgradeInSpace(params: {
  readonly playerPlaceId: string | null;
  readonly playerSpaceId: string | null;
}): boolean {
  return canAccessFacilityInSpace({
    playerPlaceId: params.playerPlaceId,
    playerSpaceId: params.playerSpaceId,
    requiredPlaceId: NETPULSE_CAFE_PLACE_ID,
    requiredSpaceId: NETPULSE_CAFE_SPACE_ID,
  });
}

export function applyHardwareUpgradeToTerminal(
  terminal: ComputerTerminal,
  upgradeId: HardwareUpgradeId,
): SimulationResult<
  ComputerTerminal,
  | "public_terminal_locked"
  | "already_at_or_above_tier"
  | "ram"
  | "disk"
  | "not_newer"
> {
  if (terminal.ownership !== "personal") {
    return { ok: false, error: "public_terminal_locked" };
  }

  switch (upgradeId) {
    case "upgrade_ram_256mb":
      return {
        ok: true,
        value: {
          ...terminal,
          hardware: {
            ...terminal.hardware,
            ramMb: terminal.hardware.ramMb + 256,
            maxPagefileMb: terminal.hardware.maxPagefileMb + 256,
          },
        },
      };

    case "upgrade_dsl_modem":
      if (terminal.hardware.connectionTierId === "conn_dsl_512k") {
        return { ok: false, error: "already_at_or_above_tier" };
      }
      return {
        ok: true,
        value: {
          ...terminal,
          hardware: {
            ...terminal.hardware,
            connectionTierId: "conn_dsl_512k",
          },
        },
      };

    case "upgrade_os_orion60": {
      const osRes = upgradeTerminalOs(terminal, "orion60");
      if (!osRes.ok) {
        return { ok: false, error: osRes.error[0] ?? "ram" };
      }
      return { ok: true, value: osRes.value };
    }
  }
}
