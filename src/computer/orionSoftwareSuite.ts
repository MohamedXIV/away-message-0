import type { OsVersionId } from "./osGenerations";
import { getOsProfile } from "./osGenerations";
import type { ModularPcHardware } from "./hardwareSystem";
import { computeTotalRamMb } from "./hardwareSystem";
import { CONNECTION_TIERS } from "./progressiveInternet";

export type OrionSoftwareId =
  | "soft_voyager_2"
  | "soft_voyager_3"
  | "soft_pulse_5"
  | "soft_pulse_6"
  | "soft_flashfetch"
  | "soft_retroamp"
  | "soft_zipmate"
  | "soft_photobox"
  | "soft_weatherbuddy"
  | "soft_safesweep"
  | "soft_mailbox";

export interface OrionSoftwarePackage {
  readonly softwareId: OrionSoftwareId;
  readonly name: string;
  readonly version: string;
  readonly majorVersion: number;
  readonly category: "internet" | "chat" | "utility" | "media" | "security";
  readonly minOsMajor: number;
  readonly minRamMb: number;
  readonly diskRequiredBytes: number;
  readonly downloadSizeBytes: number;
  readonly residentMemoryMb: number;
  readonly cpuWeight: number;
  readonly installerFileName: string;
  readonly portableZipName?: string;
  readonly description: string;
  readonly bundledToolbarName?: string;
  readonly hijackedHomepage?: string;
  readonly sourceUrl: string;
  readonly appWindowId: OrionAppId;
}

export type OrionAppId =
  | "app_explorer"
  | "app_voyager"
  | "app_pulse"
  | "app_mailbox"
  | "app_notepad"
  | "app_flashfetch"
  | "app_retroamp"
  | "app_photobox"
  | "app_zipmate"
  | "app_weatherbuddy"
  | "app_safesweep"
  | "app_terminal"
  | "app_sysmonitor"
  | "app_controlpanel"
  | "app_addremove"
  | "app_trash"
  | "app_installer"
  | "app_os_setup";

export interface InstalledProgramRecord {
  readonly softwareId: OrionSoftwareId;
  readonly name: string;
  readonly version: string;
  readonly installedAtMinute: number;
  readonly installPath: string;
  readonly diskBytes: number;
  readonly portable: boolean;
  readonly desktopShortcut: boolean;
  readonly launchAtStartup: boolean;
  readonly bundledToolbarInstalled: boolean;
}

export type OrionVfsFileKind =
  | "folder"
  | "text"
  | "installer"
  | "archive"
  | "audio"
  | "image"
  | "portable_exe";

export interface OrionVfsNode {
  readonly path: string; // e.g. "C:/Downloads/pulse_5_2_setup.exe"
  readonly parentPath: string | null;
  readonly name: string;
  readonly kind: OrionVfsFileKind;
  readonly sizeBytes: number;
  readonly content?: string;
  readonly softwareId?: OrionSoftwareId;
  readonly archivePayload?: readonly {
    readonly name: string;
    readonly kind: OrionVfsFileKind;
    readonly sizeBytes: number;
    readonly content?: string;
    readonly softwareId?: OrionSoftwareId;
    readonly imageId?: string;
    readonly trackId?: string;
  }[];
  readonly imageId?: string;
  readonly trackId?: string;
  readonly trashed: boolean;
  readonly originalParentPath?: string;
  readonly createdDay: number;
  readonly readOnly?: boolean;
}

export interface OrionDownloadTask {
  readonly taskId: string;
  readonly fileName: string;
  readonly targetFolder: string;
  readonly fileKind: OrionVfsFileKind;
  readonly softwareId?: OrionSoftwareId;
  readonly totalBytes: number;
  readonly downloadedBytes: number;
  readonly sourceMaxBytesPerMin: number;
  readonly status: "queued" | "downloading" | "paused" | "completed" | "failed";
  readonly viaFlashFetch: boolean;
  readonly startedAtMinute: number;
  readonly completedAtMinute: number | null;
  readonly archivePayload?: OrionVfsNode["archivePayload"];
}

export interface OrionOsState {
  readonly terminalId: string;
  readonly displayName: string;
  readonly ownership: "personal" | "public";
  readonly osId: OsVersionId;
  readonly power: "off" | "booting" | "on";
  readonly wallpaperId: "petrol" | "harbor" | "canal_bliss" | "lumen" | "sand";
  readonly hardware: ModularPcHardware;
  readonly vfs: readonly OrionVfsNode[];
  readonly installed: Readonly<Partial<Record<OrionSoftwareId, InstalledProgramRecord>>>;
  readonly downloads: readonly OrionDownloadTask[];
  readonly nextDownloadSeq: number;
  readonly networkConnected: boolean;
  readonly searchMateToolbarInstalled: boolean;
  readonly browserHomepage: string;
  readonly bookmarks: readonly { readonly title: string; readonly url: string }[];
  readonly cachedUrls: readonly string[];
  readonly soundEnabled: boolean;
}

export const ORION_SOFTWARE_CATALOG: readonly OrionSoftwarePackage[] = [
  {
    softwareId: "soft_voyager_2",
    name: "Voyager Browser",
    version: "2.4",
    majorVersion: 2,
    category: "internet",
    minOsMajor: 4,
    minRamMb: 64,
    diskRequiredBytes: 28_000_000,
    downloadSizeBytes: 8_400_000,
    residentMemoryMb: 44,
    cpuWeight: 18,
    installerFileName: "voyager_2_4_setup.exe",
    description: "Reliable 2005 web browser with local bookmarks, history, and progressive dial-up loading.",
    sourceUrl: "downloadhub.local",
    appWindowId: "app_voyager",
  },
  {
    softwareId: "soft_voyager_3",
    name: "Voyager Browser",
    version: "3.1",
    majorVersion: 3,
    category: "internet",
    minOsMajor: 6,
    minRamMb: 512,
    diskRequiredBytes: 68_000_000,
    downloadSizeBytes: 18_500_000,
    residentMemoryMb: 84,
    cpuWeight: 30,
    installerFileName: "voyager_3_1_setup.exe",
    description: "Next-gen tabbed Voyager release for Orion OS 6.0+ with faster caching and enhanced styling.",
    sourceUrl: "downloadhub.local",
    appWindowId: "app_voyager",
  },
  {
    softwareId: "soft_pulse_5",
    name: "Pulse Messenger",
    version: "5.2",
    majorVersion: 5,
    category: "chat",
    minOsMajor: 4,
    minRamMb: 64,
    diskRequiredBytes: 19_000_000,
    downloadSizeBytes: 2_520_000, // ~6 min on 56k, ~1.3 min on 256k DSL
    residentMemoryMb: 28,
    cpuWeight: 10,
    installerFileName: "pulse_5_2_setup.exe",
    description: "Alderbrook's favorite instant messenger: Buddy Lists, Away Messages, live typing, and chat rooms.",
    sourceUrl: "pulsechat.local",
    appWindowId: "app_pulse",
  },
  {
    softwareId: "soft_pulse_6",
    name: "Pulse Messenger",
    version: "6.2",
    majorVersion: 6,
    category: "chat",
    minOsMajor: 6,
    minRamMb: 512,
    diskRequiredBytes: 42_000_000,
    downloadSizeBytes: 6_800_000,
    residentMemoryMb: 52,
    cpuWeight: 16,
    installerFileName: "pulse_6_2_setup.exe",
    description: "Orion 6.0 edition with rich display portraits, extended emoticon pack, and profile themes.",
    sourceUrl: "pulsechat.local",
    appWindowId: "app_pulse",
  },
  {
    softwareId: "soft_flashfetch",
    name: "FlashFetch Download Manager",
    version: "3.1",
    majorVersion: 3,
    category: "utility",
    minOsMajor: 4,
    minRamMb: 64,
    diskRequiredBytes: 11_000_000,
    downloadSizeBytes: 1_680_000, // ~4 min on 56k
    residentMemoryMb: 18,
    cpuWeight: 8,
    installerFileName: "flashfetch_3_1_setup.exe",
    description: "Pause, resume, queue, and accelerate large downloads over dial-up or DSL (+35% throughput stability).",
    sourceUrl: "downloadhub.local",
    appWindowId: "app_flashfetch",
  },
  {
    softwareId: "soft_retroamp",
    name: "RetroAmp Audio Player",
    version: "2.3",
    majorVersion: 2,
    category: "media",
    minOsMajor: 4,
    minRamMb: 64,
    diskRequiredBytes: 15_000_000,
    downloadSizeBytes: 2_100_000,
    residentMemoryMb: 24,
    cpuWeight: 12,
    installerFileName: "retroamp_2_3_setup.exe",
    description: "Iconic 2005 desktop music player with glowing equalizer, playlists, and CD-R audio playback.",
    sourceUrl: "downloadhub.local",
    appWindowId: "app_retroamp",
  },
  {
    softwareId: "soft_zipmate",
    name: "ZipMate Archive Tool",
    version: "4.0",
    majorVersion: 4,
    category: "utility",
    minOsMajor: 4,
    minRamMb: 64,
    diskRequiredBytes: 9_000_000,
    downloadSizeBytes: 1_260_000,
    residentMemoryMb: 16,
    cpuWeight: 10,
    installerFileName: "zipmate_4_0_setup.exe",
    portableZipName: "zipmate_4_0_portable.zip",
    description: "Extracts .ZIP photo rolls, portable utilities, and BBS archives. Available as Installer or Portable ZIP.",
    sourceUrl: "downloadhub.local",
    appWindowId: "app_zipmate",
  },
  {
    softwareId: "soft_photobox",
    name: "PhotoBox Studio",
    version: "3.0",
    majorVersion: 3,
    category: "media",
    minOsMajor: 6,
    minRamMb: 768,
    diskRequiredBytes: 95_000_000,
    downloadSizeBytes: 9_600_000,
    residentMemoryMb: 130,
    cpuWeight: 42,
    installerFileName: "photobox_3_0_setup.exe",
    description: "High-resolution 35mm film scan viewer & darkroom inspector. Strictly requires Orion OS 6.0+ and 768 MB RAM.",
    sourceUrl: "downloadhub.local",
    appWindowId: "app_photobox",
  },
  {
    softwareId: "soft_weatherbuddy",
    name: "WeatherBuddy Desktop",
    version: "1.4",
    majorVersion: 1,
    category: "utility",
    minOsMajor: 4,
    minRamMb: 64,
    diskRequiredBytes: 14_000_000,
    downloadSizeBytes: 1_450_000,
    residentMemoryMb: 26,
    cpuWeight: 14,
    installerFileName: "weatherbuddy_1_4_setup.exe",
    description: "Live Alderbrook ridge weather forecast widget. Watch the Recommended install checkboxes carefully!",
    bundledToolbarName: "SearchMate Browser Toolbar",
    hijackedHomepage: "findit.local/searchmate-promo",
    sourceUrl: "downloadhub.local",
    appWindowId: "app_weatherbuddy",
  },
  {
    softwareId: "soft_safesweep",
    name: "SafeSweep Cleaner",
    version: "2.1",
    majorVersion: 2,
    category: "security",
    minOsMajor: 4,
    minRamMb: 64,
    diskRequiredBytes: 16_000_000,
    downloadSizeBytes: 1_900_000,
    residentMemoryMb: 22,
    cpuWeight: 15,
    installerFileName: "safesweep_2_1_setup.exe",
    description: "Detects and removes pesky browser toolbars, startup hijackers, and leftover temp files.",
    sourceUrl: "downloadhub.local",
    appWindowId: "app_safesweep",
  },
  {
    softwareId: "soft_mailbox",
    name: "Mailbox Desktop Client",
    version: "2.0",
    majorVersion: 2,
    category: "internet",
    minOsMajor: 4,
    minRamMb: 64,
    diskRequiredBytes: 12_000_000,
    downloadSizeBytes: 2_000_000,
    residentMemoryMb: 20,
    cpuWeight: 8,
    installerFileName: "mailbox_2_0_setup.exe",
    description: "Local POP3 email client synced with your Alderbrook student mailbox.",
    sourceUrl: "mailbox.local",
    appWindowId: "app_mailbox",
  },
];

export function getOrionSoftwarePackage(
  softwareId: OrionSoftwareId,
): OrionSoftwarePackage | undefined {
  return ORION_SOFTWARE_CATALOG.find((pkg) => pkg.softwareId === softwareId);
}

export function createDefaultOrionVfs(ownership: "personal" | "public"): readonly OrionVfsNode[] {
  const baseFolders: OrionVfsNode[] = [
    { path: "C:", parentPath: null, name: "Local Disk (C:)", kind: "folder", sizeBytes: 0, trashed: false, createdDay: 1, readOnly: true },
    { path: "C:/Desktop", parentPath: "C:", name: "Desktop", kind: "folder", sizeBytes: 0, trashed: false, createdDay: 1, readOnly: true },
    { path: "C:/Documents", parentPath: "C:", name: "Documents", kind: "folder", sizeBytes: 0, trashed: false, createdDay: 1, readOnly: true },
    { path: "C:/Downloads", parentPath: "C:", name: "Downloads", kind: "folder", sizeBytes: 0, trashed: false, createdDay: 1, readOnly: true },
    { path: "C:/Music", parentPath: "C:", name: "Music", kind: "folder", sizeBytes: 0, trashed: false, createdDay: 1, readOnly: true },
    { path: "C:/Pictures", parentPath: "C:", name: "Pictures", kind: "folder", sizeBytes: 0, trashed: false, createdDay: 1, readOnly: true },
    { path: "C:/Program Files", parentPath: "C:", name: "Program Files", kind: "folder", sizeBytes: 0, trashed: false, createdDay: 1, readOnly: true },
    { path: "C:/Temp", parentPath: "C:", name: "Temp", kind: "folder", sizeBytes: 0, trashed: false, createdDay: 1, readOnly: true },
  ];

  if (ownership === "public") {
    return [
      ...baseFolders,
      {
        path: "C:/Desktop/library_rules.txt",
        parentPath: "C:/Desktop",
        name: "library_rules.txt",
        kind: "text",
        sizeBytes: 340,
        content:
          "ALDERBROOK HIGH — RIDGE LIBRARY TERMINAL #2\n\n1. Always sign out of Pulse Messenger and Mailbox before leaving.\n2. Campus T1 LAN is shared—please keep personal downloads respectful.\n3. Personal files saved here may be cleared nightly.",
        trashed: false,
        createdDay: 1,
        readOnly: true,
      },
    ];
  }

  return [
    ...baseFolders,
    {
      path: "C:/Desktop/welcome_room206.txt",
      parentPath: "C:/Desktop",
      name: "welcome_room206.txt",
      kind: "text",
      sizeBytes: 512,
      content:
        "CEDARWAY MOTEL — ROOM 206 DESK PC\n\nQuick Notes:\n- Dial up the 56k modem from the taskbar or Voyager Browser to go online.\n- Everyone from Alderbrook High chats on Pulse Messenger (grab the installer from DownloadHub or pulsechat.local!).\n- Check the Upper Landing mailbox right outside Room 206 for courier packages and letters.\n- Always Shut Down before opening the PC tower to install RAM or hardware upgrades.",
      trashed: false,
      createdDay: 1,
      readOnly: true,
    },
    {
      path: "C:/Documents/rent_and_budget.txt",
      parentPath: "C:/Documents",
      name: "rent_and_budget.txt",
      kind: "text",
      sizeBytes: 320,
      content:
        "OCTOBER 2005 BUDGET\n- Cedarway Motel Room 206 Rent: $140 / week (every 7 days)\n- Check jobs.local (GigBoard) for online freelance flyers\n- Cedar Corner Market & Lantern & Steam Café shifts pay daily",
      trashed: false,
      createdDay: 1,
    },
    {
      path: "C:/Documents/exam_checklist.txt",
      parentPath: "C:/Documents",
      name: "exam_checklist.txt",
      kind: "text",
      sizeBytes: 290,
      content:
        "SENIOR YEAR EXAMS\n- Midterm: Day 14\n- Major Exam: Day 28\n- Ask Mara on Pulse Messenger for outline tips!",
      trashed: false,
      createdDay: 1,
    },
    {
      path: "C:/Music/alderbrook_rain_lofi.mp3",
      parentPath: "C:/Music",
      name: "alderbrook_rain_lofi.mp3",
      kind: "audio",
      sizeBytes: 3_400_000,
      trackId: "track_alderbrook_rain",
      trashed: false,
      createdDay: 1,
    },
    {
      path: "C:/Music/midnight_56k_synth.mp3",
      parentPath: "C:/Music",
      name: "midnight_56k_synth.mp3",
      kind: "audio",
      sizeBytes: 3_900_000,
      trackId: "track_midnight_56k",
      trashed: false,
      createdDay: 1,
    },
    {
      path: "C:/Music/cedarway_neon_echo.mp3",
      parentPath: "C:/Music",
      name: "cedarway_neon_echo.mp3",
      kind: "audio",
      sizeBytes: 4_100_000,
      trackId: "track_cedarway_neon",
      trashed: false,
      createdDay: 1,
    },
    {
      path: "C:/Pictures/motel_window_oct2005.jpg",
      parentPath: "C:/Pictures",
      name: "motel_window_oct2005.jpg",
      kind: "image",
      sizeBytes: 640_000,
      imageId: "photo_motel_window",
      trashed: false,
      createdDay: 1,
    },
    {
      path: "C:/Pictures/lantern_cafe_rain.jpg",
      parentPath: "C:/Pictures",
      name: "lantern_cafe_rain.jpg",
      kind: "image",
      sizeBytes: 780_000,
      imageId: "photo_lantern_cafe",
      trashed: false,
      createdDay: 1,
    },
  ];
}

export function createInitialOrionOsState(
  terminalId: string,
  displayName: string,
  ownership: "personal" | "public",
  osId: OsVersionId,
  hardware: ModularPcHardware,
): OrionOsState {
  const installed: Partial<Record<OrionSoftwareId, InstalledProgramRecord>> = {
    soft_voyager_2: {
      softwareId: "soft_voyager_2",
      name: "Voyager Browser",
      version: "2.4",
      installedAtMinute: 0,
      installPath: "C:/Program Files/Voyager",
      diskBytes: 28_000_000,
      portable: false,
      desktopShortcut: true,
      launchAtStartup: false,
      bundledToolbarInstalled: false,
    },
    soft_mailbox: {
      softwareId: "soft_mailbox",
      name: "Mailbox Desktop Client",
      version: "2.0",
      installedAtMinute: 0,
      installPath: "C:/Program Files/Mailbox",
      diskBytes: 12_000_000,
      portable: false,
      desktopShortcut: true,
      launchAtStartup: false,
      bundledToolbarInstalled: false,
    },
  };

  // Library public PC already has Pulse 5.2 installed (requires explicit sign-in!),
  // while Home Desk PC starts WITHOUT Pulse Messenger per confirmed Phase 1 decision!
  if (ownership === "public") {
    installed.soft_pulse_5 = {
      softwareId: "soft_pulse_5",
      name: "Pulse Messenger",
      version: "5.2",
      installedAtMinute: 0,
      installPath: "C:/Program Files/Pulse",
      diskBytes: 19_000_000,
      portable: false,
      desktopShortcut: true,
      launchAtStartup: false,
      bundledToolbarInstalled: false,
    };
  }

  const tier = CONNECTION_TIERS[hardware.networkCard.connectionTierId];

  return {
    terminalId,
    displayName,
    ownership,
    osId,
    power: "on",
    wallpaperId: osId === "orion48" ? "harbor" : "petrol",
    hardware,
    vfs: createDefaultOrionVfs(ownership),
    installed,
    downloads: [],
    nextDownloadSeq: 1,
    networkConnected: tier ? !tier.requiresDialupHandshake : false,
    searchMateToolbarInstalled: false,
    browserHomepage: "findit.local",
    bookmarks: [
      { title: "FindIt Search", url: "findit.local" },
      { title: "DownloadHub", url: "downloadhub.local" },
      { title: "PulseWeb", url: "pulsechat.local" },
      { title: "NightBoard", url: "nightboard.local" },
      { title: "MyPlace", url: "myplace.local" },
      { title: "CityWire", url: "citywire.local" },
      { title: "TechMart", url: "techmart.local" },
      { title: "BidBay", url: "bidbay.local" },
      { title: "Jobs & Gigs", url: "jobs.local" },
      { title: "AlderBank", url: "alderbank.local" },
      { title: "WebCraft", url: "webcraft.local" },
      { title: "HelpDesk", url: "helpdesk.local" },
      { title: "GoldNet", url: "goldnet.local" },
    ],
    cachedUrls: [],
    soundEnabled: true,
  };
}

export function computeOrionDiskStats(os: OrionOsState): {
  readonly totalBytes: number;
  readonly usedBytes: number;
  readonly freeBytes: number;
  readonly osFootprintBytes: number;
  readonly softwareBytes: number;
  readonly userFileBytes: number;
} {
  const osProfile = getOsProfile(os.osId);
  const osFootprintBytes = osProfile.minDiskBytes;
  const softwareBytes = Object.values(os.installed).reduce(
    (sum, rec) => sum + (rec?.diskBytes ?? 0),
    0,
  );
  const userFileBytes = os.vfs.reduce((sum, node) => sum + node.sizeBytes, 0);
  const totalBytes = os.hardware.storage.capacityBytes;
  const usedBytes = Math.min(totalBytes, osFootprintBytes + softwareBytes + userFileBytes);
  const freeBytes = Math.max(0, totalBytes - usedBytes);
  return {
    totalBytes,
    usedBytes,
    freeBytes,
    osFootprintBytes,
    softwareBytes,
    userFileBytes,
  };
}

export function computeOrionRamStats(
  os: OrionOsState,
  openAppIds: readonly OrionAppId[],
): {
  readonly totalRamMb: number;
  readonly osReservedMb: number;
  readonly appsUsedMb: number;
  readonly totalUsedMb: number;
  readonly pressureRatio: number;
  readonly statusLabel: "Smooth" | "Busy" | "Heavy Swapping";
} {
  const totalRamMb = computeTotalRamMb(os.hardware);
  const osProfile = getOsProfile(os.osId);
  const osReservedMb = osProfile.osReservedRamMb;

  const appCost = (appId: OrionAppId): number => {
    const pkg = ORION_SOFTWARE_CATALOG.find((s) => s.appWindowId === appId && os.installed[s.softwareId]);
    if (pkg) return pkg.residentMemoryMb;
    if (appId === "app_explorer" || appId === "app_sysmonitor") return 14;
    if (appId === "app_terminal" || appId === "app_notepad") return 8;
    return 16;
  };

  let appsUsedMb = openAppIds.reduce((sum, id) => sum + appCost(id), 0);
  if (os.searchMateToolbarInstalled) {
    appsUsedMb += 28; // Period-authentic spyware tax!
  }
  const totalUsedMb = osReservedMb + appsUsedMb;
  const pressureRatio = totalUsedMb / Math.max(1, totalRamMb);
  const statusLabel =
    pressureRatio > 0.95
      ? "Heavy Swapping"
      : pressureRatio > 0.72
        ? "Busy"
        : "Smooth";

  return {
    totalRamMb,
    osReservedMb,
    appsUsedMb,
    totalUsedMb,
    pressureRatio,
    statusLabel,
  };
}

export interface OrionPerformanceProfile {
  readonly bootDurationMs: number;
  readonly appLaunchDelayMs: number;
  readonly installerCopyMs: number;
  readonly pageLoadTotalMs: number;
  readonly pageLoadCachedMs: number;
  readonly effectiveKbps: number;
  readonly activeDownloadCount: number;
  readonly ramStats: ReturnType<typeof computeOrionRamStats>;
  readonly isSwapping: boolean;
  readonly isMemoryCritical: boolean;
  readonly diskThrashing: boolean;
  readonly speedTierLabel:
    | "Budget Starter"
    | "Campus Workstation"
    | "Standard Home PC"
    | "Upgraded Power Rig";
  readonly bottleneckLabel: string;
}

const PERF_TUNING = {
  baseBootMs: 1450,
  slowCpuBootPenaltyMs: 550,
  slowHddBootPenaltyMs: 360,
  lowRamBootPenaltyMs: 320,
  fastCpuBootBonusMs: 480,
  fastHddBootBonusMs: 180,
  minBootMs: 760,
  maxBootMs: 2800,
  busyRamLaunchPenaltyMs: 340,
  swappingRamLaunchPenaltyMs: 820,
  adwareLaunchPenaltyMs: 210,
  swappingThresholdRatio: 0.85,
  criticalMemoryThresholdRatio: 1.32,
  maxCachedUrls: 24,
} as const;

export function computeOrionPerformanceProfile(
  os: OrionOsState,
  openAppIds: readonly OrionAppId[],
): OrionPerformanceProfile {
  const ramStats = computeOrionRamStats(os, openAppIds);
  const cpuTier = os.hardware.cpu.tier;
  const cpuPower = os.hardware.cpu.cpuUnitsPerMinute;
  const hddRpm = os.hardware.storage.rpm;
  const tier =
    CONNECTION_TIERS[os.hardware.networkCard.connectionTierId] ??
    CONNECTION_TIERS.conn_dialup_56k;
  const activeDownloadCount = os.downloads.filter((d) => d.status === "downloading").length;

  // 1. Hardware-derived BIOS POST + OS boot duration
  let bootDurationMs: number = PERF_TUNING.baseBootMs;
  if (cpuTier <= 1 || cpuPower <= 110) {
    bootDurationMs += PERF_TUNING.slowCpuBootPenaltyMs;
  } else if (cpuTier >= 3 || cpuPower >= 240) {
    bootDurationMs -= PERF_TUNING.fastCpuBootBonusMs;
  } else if (cpuTier >= 2 || cpuPower >= 165) {
    bootDurationMs -= Math.round(PERF_TUNING.fastCpuBootBonusMs * 0.72);
  }
  if (hddRpm <= 5400) {
    bootDurationMs += PERF_TUNING.slowHddBootPenaltyMs;
  } else {
    bootDurationMs -= PERF_TUNING.fastHddBootBonusMs;
  }
  if (ramStats.totalRamMb <= 256) {
    bootDurationMs += PERF_TUNING.lowRamBootPenaltyMs;
  } else if (ramStats.totalRamMb >= 512) {
    bootDurationMs -= 160;
  }
  bootDurationMs = Math.max(
    PERF_TUNING.minBootMs,
    Math.min(PERF_TUNING.maxBootMs, Math.round(bootDurationMs)),
  );

  // 2. App launch responsiveness (CPU tier/power + HDD seek + RAM paging + adware overhead)
  const cpuBaseLaunch =
    cpuPower <= 80 ? 420 : cpuTier <= 1 || cpuPower <= 115 ? 340 : cpuTier === 2 ? 130 : 75;
  const hddSeekPenalty = hddRpm <= 5400 ? 180 : 40;
  let appLaunchDelayMs = cpuBaseLaunch + hddSeekPenalty;

  if (ramStats.statusLabel === "Heavy Swapping") {
    appLaunchDelayMs += PERF_TUNING.swappingRamLaunchPenaltyMs;
  } else if (ramStats.statusLabel === "Busy") {
    appLaunchDelayMs += PERF_TUNING.busyRamLaunchPenaltyMs;
  }
  if (os.searchMateToolbarInstalled) {
    appLaunchDelayMs += PERF_TUNING.adwareLaunchPenaltyMs;
  }

  // 3. Installer copy time (HDD RPM + CPU tier)
  const installerCopyMs = Math.round(
    (hddRpm <= 5400 ? 920 : 340) + (cpuTier <= 1 ? 340 : 90),
  );

  // 4. Web page loading latency (connection tier + active downloads + swapping)
  const basePageMsByTier: Readonly<Record<string, number>> = {
    conn_dialup_56k: 1850,
    conn_dsl_256k: 640,
    conn_dsl_512k: 340,
    conn_dsl_1m: 180,
    conn_school_lan: 130,
  };
  let pageLoadTotalMs = basePageMsByTier[tier.tierId] ?? 1850;
  if (activeDownloadCount > 0) {
    // Sharing a 56k line with a download visibly slows down browsing
    const contentionScale = tier.requiresDialupHandshake
      ? 1 + Math.min(0.85, activeDownloadCount * 0.45)
      : 1 + Math.min(0.35, activeDownloadCount * 0.15);
    pageLoadTotalMs = Math.round(pageLoadTotalMs * contentionScale);
  }
  if (ramStats.statusLabel === "Heavy Swapping") {
    pageLoadTotalMs = Math.round(pageLoadTotalMs * 1.25);
  }
  const pageLoadCachedMs = Math.round(Math.max(70, Math.min(340, appLaunchDelayMs * 0.35)));

  const rawKbps = tier.bytesPerGameMinute / 60 / 1024;
  const effectiveKbps = Number(
    (activeDownloadCount > 0 ? rawKbps / (1 + activeDownloadCount * 0.65) : rawKbps).toFixed(1),
  );

  const isSwapping = ramStats.pressureRatio > PERF_TUNING.swappingThresholdRatio;
  const isMemoryCritical = ramStats.pressureRatio > PERF_TUNING.criticalMemoryThresholdRatio;
  const diskThrashing = isSwapping || (hddRpm <= 5400 && ramStats.pressureRatio > 0.72);

  let speedTierLabel: OrionPerformanceProfile["speedTierLabel"] = "Standard Home PC";
  if (os.ownership === "public") {
    speedTierLabel = "Campus Workstation";
  } else if (ramStats.totalRamMb >= 512 && cpuTier >= 2 && !tier.requiresDialupHandshake) {
    speedTierLabel = "Upgraded Power Rig";
  } else if (ramStats.totalRamMb <= 256 || cpuTier <= 1) {
    speedTierLabel = "Budget Starter";
  }

  let bottleneckLabel = "Balanced — No Major Bottleneck";
  if (isMemoryCritical || ramStats.statusLabel === "Heavy Swapping") {
    bottleneckLabel = `Low RAM (${ramStats.totalRamMb} MB) — Paging to Disk`;
  } else if (os.searchMateToolbarInstalled) {
    bottleneckLabel = "SearchMate Adware (+28 MB RAM Overhead)";
  } else if (tier.requiresDialupHandshake) {
    bottleneckLabel = "56k Dial-Up Modem Bottleneck";
  } else if (hddRpm <= 5400) {
    bottleneckLabel = "Slow 5400 RPM IDE Disk Seek";
  } else if (cpuTier <= 1) {
    bottleneckLabel = `Entry CPU (${os.hardware.cpu.name})`;
  }

  return {
    bootDurationMs,
    appLaunchDelayMs,
    installerCopyMs,
    pageLoadTotalMs,
    pageLoadCachedMs,
    effectiveKbps,
    activeDownloadCount,
    ramStats,
    isSwapping,
    isMemoryCritical,
    diskThrashing,
    speedTierLabel,
    bottleneckLabel,
  };
}

export function recordCachedUrl(os: OrionOsState, rawUrl: string): OrionOsState {
  const clean = rawUrl.trim().toLowerCase().replace(/^\/+|\/+$/g, "");
  if (!clean) return os;
  if (os.cachedUrls.includes(clean)) return os;
  const next = [clean, ...os.cachedUrls].slice(0, PERF_TUNING.maxCachedUrls);
  return {
    ...os,
    cachedUrls: next,
  };
}

export function saveTextFileToVfs(
  os: OrionOsState,
  folderPath: string,
  fileName: string,
  content: string,
  currentDay: number,
): OrionOsState {
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const fullPath = `${folderPath}/${safeName}`;
  const sizeBytes = Math.max(128, content.length * 2);
  const existingIdx = os.vfs.findIndex((n) => n.path === fullPath);
  const nextNode: OrionVfsNode = {
    path: fullPath,
    parentPath: folderPath,
    name: safeName,
    kind: "text",
    sizeBytes,
    content,
    trashed: false,
    createdDay: currentDay,
  };
  if (existingIdx >= 0) {
    return {
      ...os,
      vfs: os.vfs.map((n, idx) => (idx === existingIdx ? nextNode : n)),
    };
  }
  return {
    ...os,
    vfs: [...os.vfs, nextNode],
  };
}

export function checkOrionSoftwareCompatibility(
  os: OrionOsState,
  softwareId: OrionSoftwareId,
): readonly string[] {
  const pkg = getOrionSoftwarePackage(softwareId);
  if (!pkg) return ["Unknown software package"];
  const reasons: string[] = [];
  const osProfile = getOsProfile(os.osId);
  const totalRam = computeTotalRamMb(os.hardware);
  const disk = computeOrionDiskStats(os);

  if (osProfile.osMajor < pkg.minOsMajor) {
    reasons.push(`Requires Orion OS ${pkg.minOsMajor}.0 or newer (current: ${osProfile.displayName})`);
  }
  if (totalRam < pkg.minRamMb) {
    reasons.push(`Requires ${pkg.minRamMb} MB RAM (installed: ${totalRam} MB)`);
  }
  if (disk.freeBytes < pkg.diskRequiredBytes) {
    reasons.push(`Requires ${Math.ceil(pkg.diskRequiredBytes / 1_000_000)} MB free disk space`);
  }
  return reasons;
}

export function enqueueOrionDownload(
  os: OrionOsState,
  params: {
    readonly fileName: string;
    readonly fileKind: OrionVfsFileKind;
    readonly totalBytes: number;
    readonly softwareId?: OrionSoftwareId;
    readonly currentGameMinute: number;
    readonly archivePayload?: OrionVfsNode["archivePayload"];
  },
): { readonly os: OrionOsState; readonly task: OrionDownloadTask } {
  const hasFlashFetch = Boolean(os.installed.soft_flashfetch);
  const seq = os.nextDownloadSeq;
  const task: OrionDownloadTask = {
    taskId: `dl_${seq}`,
    fileName: params.fileName,
    targetFolder: "C:/Downloads",
    fileKind: params.fileKind,
    softwareId: params.softwareId,
    totalBytes: params.totalBytes,
    downloadedBytes: 0,
    sourceMaxBytesPerMin: hasFlashFetch ? 5_500_000 : 3_200_000,
    status: "downloading",
    viaFlashFetch: hasFlashFetch,
    startedAtMinute: params.currentGameMinute,
    completedAtMinute: null,
    archivePayload: params.archivePayload,
  };

  return {
    task,
    os: {
      ...os,
      downloads: [task, ...os.downloads],
      nextDownloadSeq: seq + 1,
    },
  };
}

export function toggleOrionDownloadPause(
  os: OrionOsState,
  taskId: string,
): OrionOsState {
  return {
    ...os,
    downloads: os.downloads.map((d) => {
      if (d.taskId !== taskId) return d;
      if (d.status === "downloading") return { ...d, status: "paused" };
      if (d.status === "paused" || d.status === "queued") return { ...d, status: "downloading" };
      return d;
    }),
  };
}

export function advanceOrionDownloads(
  os: OrionOsState,
  deltaGameMinutes: number,
  currentGameMinute: number,
  currentDay: number,
): { readonly os: OrionOsState; readonly completedFiles: readonly string[] } {
  if (os.power !== "on" || !os.networkConnected || deltaGameMinutes <= 0) {
    return { os, completedFiles: [] };
  }

  const activeTasks = os.downloads.filter((d) => d.status === "downloading");
  if (activeTasks.length === 0) {
    return { os, completedFiles: [] };
  }

  const tier =
    CONNECTION_TIERS[os.hardware.networkCard.connectionTierId] ??
    CONNECTION_TIERS.conn_dialup_56k;
  const flashBoost = os.installed.soft_flashfetch ? 1.35 : 1.0;
  const totalBudgetBytes = Math.floor(
    tier.bytesPerGameMinute * flashBoost * deltaGameMinutes,
  );
  const perTaskBudget = Math.max(1, Math.floor(totalBudgetBytes / activeTasks.length));

  const completedFiles: string[] = [];
  let nextVfs = [...os.vfs];

  const nextDownloads = os.downloads.map((task): OrionDownloadTask => {
    if (task.status !== "downloading") return task;
    const maxFromSource = Math.floor(task.sourceMaxBytesPerMin * deltaGameMinutes);
    const delta = Math.min(perTaskBudget, maxFromSource);
    const nextBytes = Math.min(task.totalBytes, task.downloadedBytes + delta);
    const finished = nextBytes >= task.totalBytes;

    if (finished) {
      completedFiles.push(task.fileName);
      const targetPath = `${task.targetFolder}/${task.fileName}`;
      nextVfs = nextVfs.filter((n) => n.path !== targetPath);
      nextVfs.push({
        path: targetPath,
        parentPath: task.targetFolder,
        name: task.fileName,
        kind: task.fileKind,
        sizeBytes: task.totalBytes,
        softwareId: task.softwareId,
        archivePayload: task.archivePayload,
        trashed: false,
        createdDay: currentDay,
      });
    }

    return {
      ...task,
      downloadedBytes: nextBytes,
      status: finished ? "completed" : "downloading",
      completedAtMinute: finished ? currentGameMinute : null,
    };
  });

  return {
    os: {
      ...os,
      downloads: nextDownloads,
      vfs: nextVfs,
    },
    completedFiles,
  };
}

export interface InstallerOptions {
  readonly desktopShortcut: boolean;
  readonly launchAtStartup: boolean;
  readonly includeBundledToolbar: boolean;
  readonly setHijackedHomepage: boolean;
}

export function runOrionSoftwareInstaller(
  os: OrionOsState,
  softwareId: OrionSoftwareId,
  options: InstallerOptions,
  currentGameMinute: number,
  currentDay: number,
): { readonly ok: boolean; readonly os: OrionOsState; readonly message: string } {
  const pkg = getOrionSoftwarePackage(softwareId);
  if (!pkg) {
    return { ok: false, os, message: "Installer package is corrupted or missing." };
  }

  const errors = checkOrionSoftwareCompatibility(os, softwareId);
  if (errors.length > 0) {
    return { ok: false, os, message: errors.join(" · ") };
  }

  const installPath = `C:/Program Files/${pkg.name.replace(/\s+/g, "_")}`;
  const bundledToolbarInstalled = Boolean(
    pkg.bundledToolbarName && options.includeBundledToolbar,
  );

  const record: InstalledProgramRecord = {
    softwareId,
    name: pkg.name,
    version: pkg.version,
    installedAtMinute: currentGameMinute,
    installPath,
    diskBytes: pkg.diskRequiredBytes,
    portable: false,
    desktopShortcut: options.desktopShortcut,
    launchAtStartup: options.launchAtStartup,
    bundledToolbarInstalled,
  };

  const manifestPath = `${installPath}/readme.txt`;
  const nextVfs = [
    ...os.vfs.filter((n) => n.path !== installPath && n.path !== manifestPath),
    {
      path: installPath,
      parentPath: "C:/Program Files",
      name: pkg.name.replace(/\s+/g, "_"),
      kind: "folder" as const,
      sizeBytes: 0,
      trashed: false,
      createdDay: currentDay,
    },
    {
      path: manifestPath,
      parentPath: installPath,
      name: "readme.txt",
      kind: "text" as const,
      sizeBytes: 240,
      content: `${pkg.name} v${pkg.version}\nInstalled to ${installPath}\n${pkg.description}`,
      trashed: false,
      createdDay: currentDay,
    },
  ];

  return {
    ok: true,
    os: {
      ...os,
      vfs: nextVfs,
      installed: {
        ...os.installed,
        [softwareId]: record,
      },
      searchMateToolbarInstalled:
        os.searchMateToolbarInstalled || bundledToolbarInstalled,
      browserHomepage:
        pkg.hijackedHomepage && options.setHijackedHomepage
          ? pkg.hijackedHomepage
          : os.browserHomepage,
    },
    message: bundledToolbarInstalled
      ? `Installed ${pkg.name} v${pkg.version} (Note: SearchMate Toolbar was also added to Voyager Browser).`
      : `Installed ${pkg.name} v${pkg.version} cleanly.`,
  };
}

export function uninstallOrionSoftware(
  os: OrionOsState,
  softwareId: OrionSoftwareId,
): { readonly ok: boolean; readonly os: OrionOsState; readonly message: string } {
  const existing = os.installed[softwareId];
  if (!existing) {
    return { ok: false, os, message: "Program is not installed." };
  }
  if (softwareId === "soft_voyager_2" || softwareId === "soft_mailbox") {
    return { ok: false, os, message: `${existing.name} is a core Orion OS component and cannot be removed.` };
  }

  const nextInstalled: Partial<Record<OrionSoftwareId, InstalledProgramRecord>> = {
    ...os.installed,
  };
  delete nextInstalled[softwareId];

  const nextVfs = os.vfs.filter(
    (node) => node.path !== existing.installPath && !node.path.startsWith(`${existing.installPath}/`),
  );

  return {
    ok: true,
    os: {
      ...os,
      installed: nextInstalled,
      vfs: nextVfs,
    },
    message: `Uninstalled ${existing.name} and freed ${Math.round(existing.diskBytes / 1_000_000)} MB.`,
  };
}

export function runSafeSweepCleanup(os: OrionOsState): {
  readonly os: OrionOsState;
  readonly removedCount: number;
  readonly report: readonly string[];
} {
  const report: string[] = [];
  let removedCount = 0;

  if (os.searchMateToolbarInstalled) {
    report.push("Removed unwanted browser add-on: SearchMate Toolbar (freed 28 MB RAM)");
    removedCount += 1;
  }
  if (os.browserHomepage !== "findit.local") {
    report.push(`Restored Voyager homepage from ${os.browserHomepage} -> findit.local`);
    removedCount += 1;
  }
  const tempFiles = os.vfs.filter((n) => n.parentPath === "C:/Temp" && !n.trashed);
  if (tempFiles.length > 0) {
    report.push(`Cleared ${tempFiles.length} temporary cache file(s) from C:/Temp`);
    removedCount += tempFiles.length;
  }
  if (report.length === 0) {
    report.push("System scan complete — zero hijackers or adware toolbars detected.");
  }

  return {
    removedCount,
    report,
    os: {
      ...os,
      searchMateToolbarInstalled: false,
      browserHomepage: "findit.local",
      vfs: os.vfs.filter((n) => n.parentPath !== "C:/Temp"),
    },
  };
}

export function extractZipArchiveInVfs(
  os: OrionOsState,
  archivePath: string,
  currentDay: number,
  currentGameMinute: number,
): { readonly ok: boolean; readonly os: OrionOsState; readonly extractedNames: readonly string[]; readonly message: string } {
  const archive = os.vfs.find((n) => n.path === archivePath && n.kind === "archive" && !n.trashed);
  if (!archive) {
    return { ok: false, os, extractedNames: [], message: "ZIP archive not found." };
  }

  const payload = archive.archivePayload ?? [];
  const extractedNames: string[] = [];
  const nextVfs = [...os.vfs];
  let nextInstalled = { ...os.installed };

  for (const item of payload) {
    const destFolder =
      item.kind === "image"
        ? "C:/Pictures"
        : item.kind === "audio"
          ? "C:/Music"
          : "C:/Downloads";
    const destPath = `${destFolder}/${item.name}`;
    const filteredIdx = nextVfs.findIndex((n) => n.path === destPath);
    if (filteredIdx >= 0) nextVfs.splice(filteredIdx, 1);

    nextVfs.push({
      path: destPath,
      parentPath: destFolder,
      name: item.name,
      kind: item.kind,
      sizeBytes: item.sizeBytes,
      content: item.content,
      softwareId: item.softwareId,
      imageId: item.imageId,
      trackId: item.trackId,
      trashed: false,
      createdDay: currentDay,
    });
    extractedNames.push(`${item.name} -> ${destFolder}`);

    // Portable ZipMate extraction registers portable capability without Add/Remove entry!
    if (item.kind === "portable_exe" && item.softwareId) {
      const pkg = getOrionSoftwarePackage(item.softwareId);
      if (pkg) {
        nextInstalled = {
          ...nextInstalled,
          [item.softwareId]: {
            softwareId: item.softwareId,
            name: `${pkg.name} (Portable)`,
            version: pkg.version,
            installedAtMinute: currentGameMinute,
            installPath: destPath,
            diskBytes: item.sizeBytes,
            portable: true,
            desktopShortcut: false,
            launchAtStartup: false,
            bundledToolbarInstalled: false,
          },
        };
      }
    }
  }

  return {
    ok: true,
    os: { ...os, vfs: nextVfs, installed: nextInstalled },
    extractedNames,
    message: `Extracted ${extractedNames.length} file(s) from ${archive.name}.`,
  };
}

export function performOrionOsUpgradeFromDisc(
  os: OrionOsState,
): { readonly ok: boolean; readonly os: OrionOsState; readonly message: string } {
  const disc = os.hardware.insertedDisc;
  if (!disc || disc.discKind !== "os_installer" || !disc.osTarget) {
    return {
      ok: false,
      os,
      message: "No Orion OS installation disc detected in the CD-ROM drive. Insert an OS CD via the PC Tower Workbench first.",
    };
  }

  const targetProfile = getOsProfile(disc.osTarget);
  const currentProfile = getOsProfile(os.osId);
  if (targetProfile.osMajor <= currentProfile.osMajor) {
    return {
      ok: false,
      os,
      message: `${currentProfile.displayName} is already equal to or newer than ${targetProfile.displayName}.`,
    };
  }

  const totalRam = computeTotalRamMb(os.hardware);
  if (totalRam < targetProfile.minRamMb) {
    return {
      ok: false,
      os,
      message: `${targetProfile.displayName} requires at least ${targetProfile.minRamMb} MB RAM (currently installed: ${totalRam} MB). Upgrade RAM in the PC Tower Workbench first.`,
    };
  }

  const disk = computeOrionDiskStats(os);
  if (disk.freeBytes < targetProfile.minDiskBytes) {
    return {
      ok: false,
      os,
      message: `${targetProfile.displayName} requires ${(targetProfile.minDiskBytes / 1_000_000_000).toFixed(1)} GB free disk space.`,
    };
  }

  return {
    ok: true,
    os: {
      ...os,
      osId: disc.osTarget,
      wallpaperId:
        disc.osTarget === "orion70"
          ? "lumen"
          : disc.osTarget === "orion60"
            ? "canal_bliss"
            : os.wallpaperId,
    },
    message: `Successfully upgraded to ${targetProfile.displayName}!`,
  };
}

export function moveVfsFileToTrash(os: OrionOsState, path: string): OrionOsState {
  return {
    ...os,
    vfs: os.vfs.map((node) => {
      if (node.path !== path || node.readOnly || node.kind === "folder") return node;
      return {
        ...node,
        trashed: true,
        originalParentPath: node.parentPath ?? "C:/Documents",
      };
    }),
  };
}

export function restoreVfsFileFromTrash(os: OrionOsState, path: string): OrionOsState {
  return {
    ...os,
    vfs: os.vfs.map((node) =>
      node.path === path ? { ...node, trashed: false } : node,
    ),
  };
}

export function emptyOrionTrash(os: OrionOsState): {
  readonly os: OrionOsState;
  readonly freedBytes: number;
} {
  const trashed = os.vfs.filter((n) => n.trashed);
  const freedBytes = trashed.reduce((sum, n) => sum + n.sizeBytes, 0);
  return {
    freedBytes,
    os: {
      ...os,
      vfs: os.vfs.filter((n) => !n.trashed),
    },
  };
}

export interface TerminalCommandResult {
  readonly lines: readonly string[];
  readonly nextCwd: string;
  readonly clearScreen?: boolean;
  readonly updatedOs?: OrionOsState;
}

export function executeOrionTerminalCommand(
  os: OrionOsState,
  cwd: string,
  rawCommand: string,
  currentDay: number,
  currentGameMinute: number,
): TerminalCommandResult {
  const trimmed = rawCommand.trim();
  if (!trimmed) {
    return { lines: [], nextCwd: cwd };
  }

  const parts = trimmed.split(/\s+/);
  const cmd = parts[0].toLowerCase();
  const arg = parts.slice(1).join(" ");

  if (cmd === "cls" || cmd === "clear") {
    return { lines: [], nextCwd: cwd, clearScreen: true };
  }

  if (cmd === "help") {
    return {
      nextCwd: cwd,
      lines: [
        "ORION COMMAND INTERPRETER — AVAILABLE COMMANDS:",
        "  HELP                List available commands",
        "  DIR                 List files and folders in current directory",
        "  CD <folder|..>      Change active directory",
        "  TYPE <filename>     Display text file contents",
        "  UNZIP <archive>     Extract a .ZIP archive in current directory",
        "  CLS                 Clear terminal screen",
        "  IPCONFIG            Show active network adapter & link speed",
        "  PING <host>         Test latency to an in-world host (e.g. ping nightboard.local)",
        "  TRACERT <host>      Trace local Alderbrook routing hops",
        "  NETSTAT             List active downloads and online services",
        "  SYSINFO             Display physical hardware & OS summary",
      ],
    };
  }

  if (cmd === "dir" || cmd === "ls") {
    const children = os.vfs.filter((n) => n.parentPath === cwd && !n.trashed);
    if (children.length === 0) {
      return { nextCwd: cwd, lines: [` Directory of ${cwd}`, "  (empty)"] };
    }
    const rows = children.map((node) => {
      const tag = node.kind === "folder" ? "<DIR>   " : `${Math.max(1, Math.round(node.sizeBytes / 1024))} KB`.padEnd(8);
      return `  ${tag}  ${node.name}`;
    });
    return {
      nextCwd: cwd,
      lines: [` Directory of ${cwd}`, ...rows, `  ${children.length} item(s)`],
    };
  }

  if (cmd === "cd") {
    if (!arg || arg === "\\") {
      return { nextCwd: "C:", lines: [] };
    }
    if (arg === "..") {
      const idx = cwd.lastIndexOf("/");
      return { nextCwd: idx > 0 ? cwd.slice(0, idx) : "C:", lines: [] };
    }
    const candidate = arg.startsWith("C:") ? arg : `${cwd}/${arg}`;
    const found = os.vfs.find(
      (n) =>
        n.kind === "folder" &&
        !n.trashed &&
        n.path.toLowerCase() === candidate.toLowerCase(),
    );
    if (!found) {
      return { nextCwd: cwd, lines: [`The system cannot find the path "${arg}".`] };
    }
    return { nextCwd: found.path, lines: [] };
  }

  if (cmd === "type" || cmd === "cat") {
    if (!arg) {
      return { nextCwd: cwd, lines: ["Usage: TYPE <filename>"] };
    }
    const file = os.vfs.find(
      (n) =>
        !n.trashed &&
        n.parentPath === cwd &&
        n.name.toLowerCase() === arg.toLowerCase(),
    );
    if (!file) {
      return { nextCwd: cwd, lines: [`File not found: ${arg}`] };
    }
    if (file.kind !== "text") {
      return { nextCwd: cwd, lines: [`[Binary file: ${file.name} (${Math.round(file.sizeBytes / 1024)} KB)]`] };
    }
    return { nextCwd: cwd, lines: (file.content ?? "").split("\n") };
  }

  if (cmd === "unzip") {
    if (!arg) {
      return { nextCwd: cwd, lines: ["Usage: UNZIP <archive.zip>"] };
    }
    const target = os.vfs.find(
      (n) =>
        !n.trashed &&
        n.kind === "archive" &&
        n.parentPath === cwd &&
        n.name.toLowerCase() === arg.toLowerCase(),
    );
    if (!target) {
      return { nextCwd: cwd, lines: [`Archive not found in ${cwd}: ${arg}`] };
    }
    const res = extractZipArchiveInVfs(os, target.path, currentDay, currentGameMinute);
    return {
      nextCwd: cwd,
      updatedOs: res.os,
      lines: [res.message, ...res.extractedNames.map((n) => `  extracted: ${n}`)],
    };
  }

  if (cmd === "ipconfig") {
    const tier = CONNECTION_TIERS[os.hardware.networkCard.connectionTierId];
    return {
      nextCwd: cwd,
      lines: [
        "Orion IP Configuration",
        `  Adapter ........... : ${os.hardware.networkCard.name}`,
        `  Link Status ....... : ${os.networkConnected ? "CONNECTED" : "DISCONNECTED"}`,
        `  Local IP Address .. : ${os.ownership === "public" ? "10.14.2.108 (Campus LAN)" : "192.168.206.14"}`,
        `  Line Speed ........ : ${tier?.displayName ?? os.hardware.networkCard.speedLabel}`,
        `  Default Gateway ... : aldernet-gw.alderbrook.local`,
      ],
    };
  }

  if (cmd === "ping") {
    const host = (arg || "findit.local").toLowerCase();
    if (!os.networkConnected) {
      return { nextCwd: cwd, lines: [`Ping request could not find host ${host}. Network is disconnected.`] };
    }
    const tier = CONNECTION_TIERS[os.hardware.networkCard.connectionTierId];
    const ms = tier?.baseLatencyMs ?? 190;
    return {
      nextCwd: cwd,
      lines: [
        `Pinging ${host} [10.205.14.8] with 32 bytes of data:`,
        `  Reply from 10.205.14.8: bytes=32 time=${ms}ms TTL=56`,
        `  Reply from 10.205.14.8: bytes=32 time=${ms + 6}ms TTL=56`,
        `  Reply from 10.205.14.8: bytes=32 time=${Math.max(12, ms - 4)}ms TTL=56`,
        `Ping statistics: Sent = 3, Received = 3, Lost = 0 (0% loss)`,
      ],
    };
  }

  if (cmd === "tracert") {
    const host = (arg || "nightboard.local").toLowerCase();
    if (!os.networkConnected) {
      return { nextCwd: cwd, lines: ["Unable to resolve target system name: network offline."] };
    }
    return {
      nextCwd: cwd,
      lines: [
        `Tracing route to ${host} over a maximum of 8 hops:`,
        `  1    18 ms   cedarway-pbx.local [192.168.206.1]`,
        `  2    64 ms   alderbrook-exchange.aldernet.local [10.205.0.1]`,
        `  3    92 ms   ridge-bbs-relay.aldernet.local [10.205.4.12]`,
        `  4   114 ms   ${host} [10.205.14.8]`,
        "Trace complete. (Hint: Tariq's relay node listens on nightboard.local)",
      ],
    };
  }

  if (cmd === "netstat") {
    const activeDls = os.downloads.filter((d) => d.status === "downloading");
    const lines = [
      "Active Connections",
      "  Proto  Local Address         Foreign Address            State",
      os.networkConnected
        ? "  TCP    192.168.206.14:1084   aldernet-gw.local:80       ESTABLISHED"
        : "  (No active external sockets — network disconnected)",
    ];
    if (os.installed.soft_pulse_5 || os.installed.soft_pulse_6) {
      lines.push("  TCP    192.168.206.14:5190   pulsechat.local:5190       LISTENING");
    }
    for (const dl of activeDls) {
      const pct = Math.round((dl.downloadedBytes / Math.max(1, dl.totalBytes)) * 100);
      lines.push(`  DL     ${dl.fileName.padEnd(22)} ${pct}% (${dl.viaFlashFetch ? "FlashFetch" : "Voyager"})`);
    }
    return { nextCwd: cwd, lines };
  }

  if (cmd === "sysinfo") {
    const profile = getOsProfile(os.osId);
    const disk = computeOrionDiskStats(os);
    return {
      nextCwd: cwd,
      lines: [
        `OS .............. : ${profile.displayName} (${profile.releaseYear})`,
        `Motherboard ..... : ${os.hardware.motherboard.name} (${os.hardware.ramSticks.length}/${os.hardware.motherboard.ramSlots} RAM slots)`,
        `Processor ....... : ${os.hardware.cpu.name}`,
        `Memory .......... : ${computeTotalRamMb(os.hardware)} MB RAM`,
        `Storage ......... : ${(disk.freeBytes / 1_000_000_000).toFixed(2)} GB free / ${(disk.totalBytes / 1_000_000_000).toFixed(1)} GB`,
        `Network ......... : ${os.hardware.networkCard.name}`,
        `Monitor ......... : ${os.hardware.monitor.name}`,
        `Optical Drive ... : ${os.hardware.opticalDrive.name} (${os.hardware.insertedDisc?.title ?? "Empty"})`,
      ],
    };
  }

  return {
    nextCwd: cwd,
    lines: [`'${cmd}' is not recognized as an Orion command. Type HELP for a list of commands.`],
  };
}
