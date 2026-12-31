import type { ComputerTerminal } from "./pcSimulator";

export type NetworkChannel =
  | "interactive_page_text"
  | "page_asset"
  | "download_job"
  | "background_work";

export interface ConnectionTierSpec {
  readonly tierId: string;
  readonly displayName: string;
  readonly bytesPerGameMinute: number;
  readonly baseLatencyMs: number;
  readonly requiresDialupHandshake: boolean;
}

export const CONNECTION_TIERS: Readonly<Record<string, ConnectionTierSpec>> = {
  conn_dialup_56k: {
    tierId: "conn_dialup_56k",
    displayName: "56k Dial-Up Modem",
    bytesPerGameMinute: 420_000,
    baseLatencyMs: 240,
    requiresDialupHandshake: true,
  },
  conn_dsl_256k: {
    tierId: "conn_dsl_256k",
    displayName: "AlderNet DSL 256k",
    bytesPerGameMinute: 1_920_000,
    baseLatencyMs: 85,
    requiresDialupHandshake: false,
  },
  conn_dsl_512k: {
    tierId: "conn_dsl_512k",
    displayName: "Hometown DSL 512k",
    bytesPerGameMinute: 3_840_000,
    baseLatencyMs: 48,
    requiresDialupHandshake: false,
  },
  conn_dsl_1m: {
    tierId: "conn_dsl_1m",
    displayName: "AlderNet Cable 1 Mbps",
    bytesPerGameMinute: 7_680_000,
    baseLatencyMs: 26,
    requiresDialupHandshake: false,
  },
  conn_school_lan: {
    tierId: "conn_school_lan",
    displayName: "Campus T1 LAN",
    bytesPerGameMinute: 9_600_000,
    baseLatencyMs: 18,
    requiresDialupHandshake: false,
  },
};

export interface NetworkDemand {
  readonly demandId: string;
  readonly channel: NetworkChannel;
  readonly remainingBytes: number;
  readonly sourceCapBytesPerMinute?: number;
}

export interface NetworkAllocationResult {
  readonly allocatedByDemandId: Readonly<Record<string, number>>;
  readonly totalAllocatedBytes: number;
  readonly unallocatedBytes: number;
}

const CHANNEL_PRIORITY: Readonly<Record<NetworkChannel, number>> = {
  interactive_page_text: 4,
  page_asset: 3,
  download_job: 2,
  background_work: 1,
};

export function allocateSharedBandwidth(
  demands: readonly NetworkDemand[],
  connectionTierId: string,
  deltaGameMinutes: number,
): NetworkAllocationResult {
  const tier =
    CONNECTION_TIERS[connectionTierId] ?? CONNECTION_TIERS.conn_dialup_56k;
  const totalBudget = Math.max(
    0,
    Math.floor(tier.bytesPerGameMinute * Math.max(0, deltaGameMinutes)),
  );

  const sorted = [...demands]
    .filter((d) => d.remainingBytes > 0)
    .sort((a, b) => CHANNEL_PRIORITY[b.channel] - CHANNEL_PRIORITY[a.channel]);

  const allocated: Record<string, number> = {};
  let remainingBudget = totalBudget;

  // Group by priority so equal-priority demands share bandwidth fairly
  const priorityLevels = [4, 3, 2, 1];
  for (const level of priorityLevels) {
    if (remainingBudget <= 0) break;
    const group = sorted.filter((d) => CHANNEL_PRIORITY[d.channel] === level);
    if (group.length === 0) continue;

    let fairShare = Math.floor(remainingBudget / group.length);
    if (fairShare === 0) {
      fairShare = remainingBudget;
    }

    for (const demand of group) {
      if (remainingBudget <= 0) break;
      const cap =
        demand.sourceCapBytesPerMinute !== undefined
          ? Math.floor(demand.sourceCapBytesPerMinute * deltaGameMinutes)
          : demand.remainingBytes;
      const grant = Math.min(
        remainingBudget,
        fairShare,
        demand.remainingBytes,
        cap,
      );
      allocated[demand.demandId] = grant;
      remainingBudget -= grant;
    }
  }

  return {
    allocatedByDemandId: allocated,
    totalAllocatedBytes: totalBudget - remainingBudget,
    unallocatedBytes: remainingBudget,
  };
}

export interface InWorldWebPageSpec {
  readonly url: string;
  readonly title: string;
  readonly minBrowserMajor: number;
  readonly textBytes: number;
  readonly assetBytes: number;
}

export type PageLoadStatus =
  | "incompatible_browser"
  | "loading_text"
  | "loading_assets"
  | "complete";

export interface ProgressivePageLoadState {
  readonly url: string;
  readonly status: PageLoadStatus;
  readonly loadedTextBytes: number;
  readonly loadedAssetBytes: number;
  readonly fromCache: boolean;
}

export function getInstalledBrowserMajorVersion(
  terminal: ComputerTerminal,
): number {
  let highest = 0;
  for (const software of Object.values(terminal.installedSoftware)) {
    if (
      software.capabilities.includes("web_browse_v3") ||
      software.capabilities.includes("web_browse_v2")
    ) {
      highest = Math.max(highest, software.majorVersion);
    }
  }
  return highest;
}

export function beginProgressivePageLoad(
  terminal: ComputerTerminal,
  page: InWorldWebPageSpec,
  cachedUrls: ReadonlySet<string>,
): ProgressivePageLoadState {
  const browserMajor = getInstalledBrowserMajorVersion(terminal);
  if (browserMajor < page.minBrowserMajor) {
    return {
      url: page.url,
      status: "incompatible_browser",
      loadedTextBytes: 0,
      loadedAssetBytes: 0,
      fromCache: false,
    };
  }

  if (cachedUrls.has(page.url)) {
    return {
      url: page.url,
      status: "complete",
      loadedTextBytes: page.textBytes,
      loadedAssetBytes: page.assetBytes,
      fromCache: true,
    };
  }

  return {
    url: page.url,
    status: "loading_text",
    loadedTextBytes: 0,
    loadedAssetBytes: 0,
    fromCache: false,
  };
}

export function advanceProgressivePageLoad(
  load: ProgressivePageLoadState,
  page: InWorldWebPageSpec,
  allocatedTextBytes: number,
  allocatedAssetBytes: number,
): ProgressivePageLoadState {
  if (load.status === "complete" || load.status === "incompatible_browser") {
    return load;
  }

  const nextText = Math.min(
    page.textBytes,
    load.loadedTextBytes + Math.max(0, Math.floor(allocatedTextBytes)),
  );
  const nextAssets =
    nextText >= page.textBytes
      ? Math.min(
          page.assetBytes,
          load.loadedAssetBytes + Math.max(0, Math.floor(allocatedAssetBytes)),
        )
      : load.loadedAssetBytes;

  const status: PageLoadStatus =
    nextText < page.textBytes
      ? "loading_text"
      : nextAssets < page.assetBytes
        ? "loading_assets"
        : "complete";

  return {
    ...load,
    status,
    loadedTextBytes: nextText,
    loadedAssetBytes: nextAssets,
  };
}
