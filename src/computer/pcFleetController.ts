import {
  applyHardwareUpgradeToTerminal,
  getHardwareUpgradeDefinition,
  type HardwareUpgradeId,
} from "./hardwareUpgrades";
import {
  INITIAL_SOFTWARE_CATALOG,
  applyDownloadBytesToTerminal,
  createInitialWorldTerminals,
  installSoftwareOnTerminal,
  launchSoftwareProcess,
  loginOnlineAccountOnTerminal,
  logoutOnlineAccountOnTerminal,
  queueDownloadJob,
  stopSoftwareProcess,
  type ComputerTerminal,
  type OnlineServiceId,
} from "./pcSimulator";
import {
  CONNECTION_TIERS,
  advanceProgressivePageLoad,
  allocateSharedBandwidth,
  beginProgressivePageLoad,
  type InWorldWebPageSpec,
  type NetworkDemand,
  type ProgressivePageLoadState,
} from "./progressiveInternet";

export interface PcFleetState {
  readonly terminals: Readonly<Record<string, ComputerTerminal>>;
  readonly connectedByTerminalId: Readonly<Record<string, boolean>>;
  readonly cachedUrlsByTerminalId: Readonly<Record<string, readonly string[]>>;
  readonly activePageLoadByTerminalId: Readonly<
    Record<string, ProgressivePageLoadState | null>
  >;
  readonly ownedHardwareUpgrades: readonly HardwareUpgradeId[];
  readonly installedUpgradesByTerminalId: Readonly<
    Record<string, readonly HardwareUpgradeId[]>
  >;
  readonly lastTickedGameMinute: number;
  readonly lastNotice: string | null;
}

const DEFAULT_ONLINE_SERVICES: readonly OnlineServiceId[] = [
  "service_away_messenger",
  "service_hometown_mail",
  "service_campus_board",
];

export function resolveTerminalIdForFocus(focusId: string | null): string | null {
  if (focusId === "focus_home_desk") {
    return "terminal_home_desk";
  }
  if (focusId === "focus_school_library_pc") {
    return "terminal_school_library";
  }
  if (focusId === "focus_internet_cafe_pc") {
    return "terminal_internet_cafe";
  }
  return null;
}

export function getWebPageSpecForUrl(url: string): InWorldWebPageSpec {
  const normalized = url.trim().toLowerCase();
  if (normalized.includes("school") || normalized.includes("campus")) {
    return {
      url,
      title: "Hometown High Campus Portal",
      minBrowserMajor: 2,
      textBytes: 42_000,
      assetBytes: 220_000,
    };
  }
  if (normalized.includes("music") || normalized.includes("arcade")) {
    return {
      url,
      title: "Hometown Indie Audio & Downloads",
      minBrowserMajor: 2,
      textBytes: 64_000,
      assetBytes: 680_000,
    };
  }
  return {
    url,
    title: "Hometown Portal 2005",
    minBrowserMajor: 2,
    textBytes: 36_000,
    assetBytes: 180_000,
  };
}

export function createInitialPcFleetState(startGameMinute = 450): PcFleetState {
  const terminals = createInitialWorldTerminals();
  const connectedByTerminalId: Record<string, boolean> = {};
  const cachedUrlsByTerminalId: Record<string, readonly string[]> = {};
  const activePageLoadByTerminalId: Record<string, ProgressivePageLoadState | null> =
    {};
  const installedUpgradesByTerminalId: Record<string, readonly HardwareUpgradeId[]> =
    {};

  for (const terminal of Object.values(terminals)) {
    const tier = CONNECTION_TIERS[terminal.hardware.connectionTierId];
    // Dial-up requires explicit user connection; Campus T1 LAN & DSL are always connected
    connectedByTerminalId[terminal.terminalId] = tier
      ? !tier.requiresDialupHandshake
      : false;
    cachedUrlsByTerminalId[terminal.terminalId] = [];
    activePageLoadByTerminalId[terminal.terminalId] = null;
    installedUpgradesByTerminalId[terminal.terminalId] = [];
  }

  return {
    terminals,
    connectedByTerminalId,
    cachedUrlsByTerminalId,
    activePageLoadByTerminalId,
    ownedHardwareUpgrades: [],
    installedUpgradesByTerminalId,
    lastTickedGameMinute: startGameMinute,
    lastNotice: null,
  };
}

export function recordPurchasedHardwareUpgrade(
  fleet: PcFleetState,
  upgradeId: HardwareUpgradeId,
): PcFleetState {
  const def = getHardwareUpgradeDefinition(upgradeId);
  if (fleet.ownedHardwareUpgrades.includes(upgradeId)) {
    return {
      ...fleet,
      lastNotice: `You already carry ${def.displayName} in your backpack.`,
    };
  }
  return {
    ...fleet,
    ownedHardwareUpgrades: [...fleet.ownedHardwareUpgrades, upgradeId],
    lastNotice: `Bought ${def.displayName}. Return to your Bedroom Desk PC to install it.`,
  };
}

export function installHardwareUpgradeInFleet(
  fleet: PcFleetState,
  terminalId: string,
  upgradeId: HardwareUpgradeId,
): PcFleetState {
  const terminal = fleet.terminals[terminalId];
  const def = getHardwareUpgradeDefinition(upgradeId);
  if (!terminal) {
    return fleet;
  }
  if (!fleet.ownedHardwareUpgrades.includes(upgradeId)) {
    return {
      ...fleet,
      lastNotice: `You do not own ${def.displayName} yet. Visit NetPulse Café & PC Parts.`,
    };
  }

  const res = applyHardwareUpgradeToTerminal(terminal, upgradeId);
  if (!res.ok) {
    return {
      ...fleet,
      lastNotice: `Cannot install ${def.displayName}: ${res.error}.`,
    };
  }

  const remainingOwned = fleet.ownedHardwareUpgrades.filter(
    (id) => id !== upgradeId,
  );
  const priorInstalled = fleet.installedUpgradesByTerminalId[terminalId] ?? [];
  const nextConnected =
    upgradeId === "upgrade_dsl_modem"
      ? true
      : (fleet.connectedByTerminalId[terminalId] ?? false);

  return {
    ...fleet,
    terminals: {
      ...fleet.terminals,
      [terminalId]: res.value,
    },
    connectedByTerminalId: {
      ...fleet.connectedByTerminalId,
      [terminalId]: nextConnected,
    },
    ownedHardwareUpgrades: remainingOwned,
    installedUpgradesByTerminalId: {
      ...fleet.installedUpgradesByTerminalId,
      [terminalId]: [...priorInstalled, upgradeId],
    },
    lastNotice: `Installed ${def.displayName} on ${terminal.displayName}.`,
  };
}

export function connectTerminalNetwork(
  fleet: PcFleetState,
  terminalId: string,
): PcFleetState {
  const terminal = fleet.terminals[terminalId];
  if (!terminal) {
    return fleet;
  }
  const tier = CONNECTION_TIERS[terminal.hardware.connectionTierId];
  return {
    ...fleet,
    connectedByTerminalId: {
      ...fleet.connectedByTerminalId,
      [terminalId]: true,
    },
    lastNotice: `Connected via ${tier?.displayName ?? "Network"}.`,
  };
}

export function disconnectTerminalNetwork(
  fleet: PcFleetState,
  terminalId: string,
): PcFleetState {
  const terminal = fleet.terminals[terminalId];
  if (!terminal) {
    return fleet;
  }
  return {
    ...fleet,
    connectedByTerminalId: {
      ...fleet.connectedByTerminalId,
      [terminalId]: false,
    },
    activePageLoadByTerminalId: {
      ...fleet.activePageLoadByTerminalId,
      [terminalId]: null,
    },
    lastNotice: `${terminal.displayName} disconnected from network.`,
  };
}

export function loginTerminalAccount(
  fleet: PcFleetState,
  terminalId: string,
  accountHandle: string,
): PcFleetState {
  const terminal = fleet.terminals[terminalId];
  if (!terminal) {
    return fleet;
  }
  const cleanHandle = accountHandle.trim() || "senior_2005";
  const updated = loginOnlineAccountOnTerminal(
    terminal,
    cleanHandle,
    DEFAULT_ONLINE_SERVICES,
    terminal.ownership === "personal",
  );
  return {
    ...fleet,
    terminals: {
      ...fleet.terminals,
      [terminalId]: updated,
    },
    lastNotice: `Signed in as ${cleanHandle} on ${terminal.displayName}.`,
  };
}

export function logoutTerminalAccount(
  fleet: PcFleetState,
  terminalId: string,
): PcFleetState {
  const terminal = fleet.terminals[terminalId];
  if (!terminal) {
    return fleet;
  }
  const updated = logoutOnlineAccountOnTerminal(terminal);
  return {
    ...fleet,
    terminals: {
      ...fleet.terminals,
      [terminalId]: updated,
    },
    lastNotice: `Signed out of ${terminal.displayName}.`,
  };
}

export function installSoftwareInFleet(
  fleet: PcFleetState,
  terminalId: string,
  softwareId: string,
  currentGameMinute: number,
): PcFleetState {
  const terminal = fleet.terminals[terminalId];
  const software = INITIAL_SOFTWARE_CATALOG.find(
    (item) => item.softwareId === softwareId,
  );
  if (!terminal || !software) {
    return fleet;
  }

  const res = installSoftwareOnTerminal(terminal, software, currentGameMinute);
  if (!res.ok) {
    return {
      ...fleet,
      lastNotice: `Cannot install ${software.name}: ${res.error.join(", ")}.`,
    };
  }

  return {
    ...fleet,
    terminals: {
      ...fleet.terminals,
      [terminalId]: res.value,
    },
    lastNotice: `Installed ${software.name} v${software.version} on ${terminal.displayName}.`,
  };
}

export function launchSoftwareInFleet(
  fleet: PcFleetState,
  terminalId: string,
  softwareId: string,
  currentGameMinute: number,
): PcFleetState {
  const terminal = fleet.terminals[terminalId];
  if (!terminal) {
    return fleet;
  }
  const res = launchSoftwareProcess(terminal, softwareId, currentGameMinute);
  if (!res.ok) {
    return {
      ...fleet,
      lastNotice: `Failed to launch process: ${res.error}.`,
    };
  }
  return {
    ...fleet,
    terminals: {
      ...fleet.terminals,
      [terminalId]: res.value,
    },
    lastNotice: `Launched ${terminal.installedSoftware[softwareId]?.name ?? softwareId}.`,
  };
}

export function stopProcessInFleet(
  fleet: PcFleetState,
  terminalId: string,
  processId: string,
): PcFleetState {
  const terminal = fleet.terminals[terminalId];
  if (!terminal) {
    return fleet;
  }
  const updated = stopSoftwareProcess(terminal, processId);
  return {
    ...fleet,
    terminals: {
      ...fleet.terminals,
      [terminalId]: updated,
    },
    lastNotice: `Ended process ${processId}.`,
  };
}

export function queueDownloadInFleet(
  fleet: PcFleetState,
  terminalId: string,
  softwareId: string,
  currentGameMinute: number,
): PcFleetState {
  const terminal = fleet.terminals[terminalId];
  const software = INITIAL_SOFTWARE_CATALOG.find(
    (item) => item.softwareId === softwareId,
  );
  if (!terminal || !software) {
    return fleet;
  }
  const updated = queueDownloadJob(terminal, {
    softwareId: software.softwareId,
    fileName: `${software.softwareId}_${software.version}.exe`,
    totalBytes: software.downloadSizeBytes,
    currentGameMinute,
  });
  return {
    ...fleet,
    terminals: {
      ...fleet.terminals,
      [terminalId]: updated,
    },
    lastNotice: `Queued download for ${software.name} (${Math.round(software.downloadSizeBytes / 1_000_000)} MB).`,
  };
}

export function beginPageLoadInFleet(
  fleet: PcFleetState,
  terminalId: string,
  url: string,
): PcFleetState {
  const terminal = fleet.terminals[terminalId];
  if (!terminal) {
    return fleet;
  }
  if (!fleet.connectedByTerminalId[terminalId]) {
    return {
      ...fleet,
      activePageLoadByTerminalId: {
        ...fleet.activePageLoadByTerminalId,
        [terminalId]: null,
      },
      lastNotice: "Offline: connect to the network to load web pages.",
    };
  }

  const spec = getWebPageSpecForUrl(url);
  const cache = new Set(fleet.cachedUrlsByTerminalId[terminalId] ?? []);
  const loadState = beginProgressivePageLoad(terminal, spec, cache);

  return {
    ...fleet,
    activePageLoadByTerminalId: {
      ...fleet.activePageLoadByTerminalId,
      [terminalId]: loadState,
    },
    lastNotice:
      loadState.fromCache
        ? `Loaded ${url} from local browser cache.`
        : loadState.status === "incompatible_browser"
          ? `Browser version too old for ${url}.`
          : `Loading ${url}...`,
  };
}

/**
 * Advances all powered-on, connected terminals in the world by elapsed game time.
 * Downloads and progressive page loads continue accurately even when the player
 * leaves the room and visits another part of town.
 */
export function advancePcFleetClock(
  fleet: PcFleetState,
  currentGameMinute: number,
): PcFleetState {
  const deltaMinutes = currentGameMinute - fleet.lastTickedGameMinute;
  if (deltaMinutes <= 0) {
    return fleet;
  }

  const nextTerminals: Record<string, ComputerTerminal> = { ...fleet.terminals };
  const nextPageLoads: Record<string, ProgressivePageLoadState | null> = {
    ...fleet.activePageLoadByTerminalId,
  };
  const nextCaches: Record<string, readonly string[]> = {
    ...fleet.cachedUrlsByTerminalId,
  };

  for (const terminal of Object.values(fleet.terminals)) {
    const terminalId = terminal.terminalId;
    if (terminal.power !== "on" || !fleet.connectedByTerminalId[terminalId]) {
      continue;
    }

    const demands: NetworkDemand[] = [];
    const activePage = fleet.activePageLoadByTerminalId[terminalId] ?? null;
    const pageSpec = activePage ? getWebPageSpecForUrl(activePage.url) : null;

    if (activePage && pageSpec && activePage.status !== "complete") {
      const remText = Math.max(
        0,
        pageSpec.textBytes - activePage.loadedTextBytes,
      );
      const remAssets = Math.max(
        0,
        pageSpec.assetBytes - activePage.loadedAssetBytes,
      );
      if (remText > 0) {
        demands.push({
          demandId: "page_text",
          channel: "interactive_page_text",
          remainingBytes: remText,
        });
      }
      if (remAssets > 0) {
        demands.push({
          demandId: "page_assets",
          channel: "page_asset",
          remainingBytes: remAssets,
        });
      }
    }

    for (const job of Object.values(terminal.downloads)) {
      if (job.status === "downloading") {
        demands.push({
          demandId: job.jobId,
          channel: "download_job",
          remainingBytes: Math.max(0, job.totalBytes - job.downloadedBytes),
        });
      }
    }

    if (demands.length === 0) {
      continue;
    }

    const alloc = allocateSharedBandwidth(
      demands,
      terminal.hardware.connectionTierId,
      deltaMinutes,
    );

    if (activePage && pageSpec) {
      const nextLoad = advanceProgressivePageLoad(
        activePage,
        pageSpec,
        alloc.allocatedByDemandId.page_text ?? 0,
        alloc.allocatedByDemandId.page_assets ?? 0,
      );
      nextPageLoads[terminalId] = nextLoad;
      if (nextLoad.status === "complete") {
        const existingCache = nextCaches[terminalId] ?? [];
        if (!existingCache.includes(nextLoad.url)) {
          nextCaches[terminalId] = [...existingCache, nextLoad.url];
        }
      }
    }

    nextTerminals[terminalId] = applyDownloadBytesToTerminal(
      terminal,
      alloc.allocatedByDemandId,
      currentGameMinute,
    );
  }

  return {
    ...fleet,
    terminals: nextTerminals,
    activePageLoadByTerminalId: nextPageLoads,
    cachedUrlsByTerminalId: nextCaches,
    lastTickedGameMinute: currentGameMinute,
  };
}
