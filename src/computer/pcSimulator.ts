import { getOsProfile, type OsVersionId } from "./osGenerations";

export type TerminalOwnership = "personal" | "public";

export type TerminalPowerState = "off" | "on";

export type CompatibilityFailure = "os" | "ram" | "disk" | "dependency";

export type BottleneckKind =
  | "none"
  | "memory"
  | "cpu"
  | "storage_io";

export type VfsEntryKind = "directory" | "file";

export type VfsFileSource = "system" | "user" | "download" | "attachment";

export interface VfsEntry {
  readonly path: string;
  readonly name: string;
  readonly kind: VfsEntryKind;
  readonly sizeBytes: number;
  readonly mimeType?: string;
  readonly content?: string;
  readonly source: VfsFileSource;
  readonly createdAtMinute: number;
  readonly modifiedAtMinute: number;
}

export interface VirtualFsState {
  readonly entries: Readonly<Record<string, VfsEntry>>;
}

export interface TerminalHardwareSpec {
  readonly machineLabel: string;
  readonly cpuLabel: string;
  readonly assembled: boolean;
  readonly osId: OsVersionId;
  readonly osMajor: number;
  readonly ramMb: number;
  readonly totalDiskBytes: number;
  readonly freeDiskBytes: number;
  readonly osReservedRamMb: number;
  readonly maxPagefileMb: number;
  readonly cpuUnitsPerMinute: number;
  readonly connectionTierId: string;
}

export interface SoftwareDefinition {
  readonly softwareId: string;
  readonly name: string;
  readonly version: string;
  readonly majorVersion: number;
  readonly minOsMajor: number;
  readonly minRamMb: number;
  readonly diskRequiredBytes: number;
  readonly downloadSizeBytes: number;
  readonly residentMemoryMb: number;
  readonly workingMemoryMb: number;
  readonly cpuDemandPerMinute: number;
  readonly dependencies: readonly string[];
  readonly capabilities: readonly string[];
}

export interface InstalledSoftwareRecord {
  readonly softwareId: string;
  readonly name: string;
  readonly version: string;
  readonly majorVersion: number;
  readonly installedAtMinute: number;
  readonly installPath: string;
  readonly residentMemoryMb: number;
  readonly workingMemoryMb: number;
  readonly cpuDemandPerMinute: number;
  readonly capabilities: readonly string[];
}

export interface RunningProcess {
  readonly processId: string;
  readonly softwareId: string;
  readonly startedAtMinute: number;
  readonly residentMemoryMb: number;
  readonly workingMemoryMb: number;
  readonly cpuDemandPerMinute: number;
  readonly visibility: "foreground" | "background" | "service";
}

export interface DownloadJob {
  readonly jobId: string;
  readonly softwareId: string | null;
  readonly fileName: string;
  readonly targetVfsPath: string;
  readonly totalBytes: number;
  readonly downloadedBytes: number;
  readonly status: "queued" | "downloading" | "completed" | "failed";
  readonly startedAtMinute: number;
  readonly completedAtMinute: number | null;
}

export type OnlineServiceId =
  | "service_away_messenger"
  | "service_hometown_mail"
  | "service_campus_board";

export interface TerminalAccountSession {
  readonly activeAccountHandle: string | null;
  readonly loggedInServices: readonly OnlineServiceId[];
  readonly rememberedOnDevice: boolean;
}

export interface TerminalResourceSnapshot {
  readonly totalRamMb: number;
  readonly osReservedRamMb: number;
  readonly processRamMb: number;
  readonly usedRamMb: number;
  readonly freeRamMb: number;
  readonly pagefileUsedMb: number;
  readonly maxPagefileMb: number;
  readonly cpuUtilizationRatio: number;
  readonly activeBottleneck: BottleneckKind;
}

export interface ComputerTerminal {
  readonly terminalId: string;
  readonly displayName: string;
  readonly ownership: TerminalOwnership;
  readonly placeId: string;
  readonly stationId: string;
  readonly power: TerminalPowerState;
  readonly hardware: TerminalHardwareSpec;
  readonly vfs: VirtualFsState;
  readonly installedSoftware: Readonly<Record<string, InstalledSoftwareRecord>>;
  readonly processes: Readonly<Record<string, RunningProcess>>;
  readonly downloads: Readonly<Record<string, DownloadJob>>;
  readonly accountSession: TerminalAccountSession;
  readonly nextProcessSeq: number;
  readonly nextDownloadSeq: number;
}

export type SimulationResult<T, E> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E };

export const INITIAL_SOFTWARE_CATALOG: readonly SoftwareDefinition[] = [
  {
    softwareId: "soft_net_navigator_2",
    name: "NetNavigator",
    version: "2.4",
    majorVersion: 2,
    minOsMajor: 4,
    minRamMb: 64,
    diskRequiredBytes: 32_000_000,
    downloadSizeBytes: 14_000_000,
    residentMemoryMb: 42,
    workingMemoryMb: 28,
    cpuDemandPerMinute: 18,
    dependencies: [],
    capabilities: ["web_browse_v2"],
  },
  {
    softwareId: "soft_net_navigator_3",
    name: "NetNavigator",
    version: "3.1",
    majorVersion: 3,
    minOsMajor: 6,
    minRamMb: 512,
    diskRequiredBytes: 85_000_000,
    downloadSizeBytes: 42_000_000,
    residentMemoryMb: 96,
    workingMemoryMb: 64,
    cpuDemandPerMinute: 35,
    dependencies: [],
    capabilities: ["web_browse_v2", "web_browse_v3"],
  },
  {
    softwareId: "soft_away_messenger",
    name: "Away Messenger",
    version: "5.2",
    majorVersion: 5,
    minOsMajor: 4,
    minRamMb: 64,
    diskRequiredBytes: 18_000_000,
    downloadSizeBytes: 8_500_000,
    residentMemoryMb: 26,
    workingMemoryMb: 12,
    cpuDemandPerMinute: 10,
    dependencies: [],
    capabilities: ["instant_messaging"],
  },
  {
    softwareId: "soft_hometown_mail",
    name: "Hometown Mail",
    version: "2.0",
    majorVersion: 2,
    minOsMajor: 4,
    minRamMb: 64,
    diskRequiredBytes: 14_000_000,
    downloadSizeBytes: 6_000_000,
    residentMemoryMb: 22,
    workingMemoryMb: 10,
    cpuDemandPerMinute: 8,
    dependencies: [],
    capabilities: ["email_client"],
  },
  {
    softwareId: "soft_pixel_studio",
    name: "PixelForge Studio",
    version: "1.8",
    majorVersion: 1,
    minOsMajor: 5,
    minRamMb: 256,
    diskRequiredBytes: 120_000_000,
    downloadSizeBytes: 58_000_000,
    residentMemoryMb: 110,
    workingMemoryMb: 90,
    cpuDemandPerMinute: 55,
    dependencies: [],
    capabilities: ["image_editing"],
  },
  {
    softwareId: "soft_study_flash",
    name: "Senior Prep Flashcards",
    version: "1.2",
    majorVersion: 1,
    minOsMajor: 5,
    minRamMb: 128,
    diskRequiredBytes: 12_000_000,
    downloadSizeBytes: 4_200_000,
    residentMemoryMb: 24,
    workingMemoryMb: 14,
    cpuDemandPerMinute: 12,
    dependencies: ["soft_net_navigator_2"],
    capabilities: ["exam_drills"],
  },
] as const;

export function createDefaultVirtualFs(createdAtMinute = 0): VirtualFsState {
  const dirs = [
    ["drive_c", "Drive C"],
    ["drive_c/documents", "Documents"],
    ["drive_c/downloads", "Downloads"],
    ["drive_c/music", "Music"],
    ["drive_c/pictures", "Pictures"],
    ["drive_c/program_files", "Program Files"],
    ["drive_c/temp", "Temp"],
    ["drive_c/orion", "Orion"],
  ] as const;

  const entries: Record<string, VfsEntry> = {};
  for (const [path, name] of dirs) {
    entries[path] = {
      path,
      name,
      kind: "directory",
      sizeBytes: 0,
      source: "system",
      createdAtMinute,
      modifiedAtMinute: createdAtMinute,
    };
  }

  return { entries };
}

export function writeVfsFile(
  vfs: VirtualFsState,
  entry: Omit<VfsEntry, "kind">,
): VirtualFsState {
  return {
    entries: {
      ...vfs.entries,
      [entry.path]: {
        ...entry,
        kind: "file",
      },
    },
  };
}

export function checkSoftwareCompatibility(
  software: SoftwareDefinition,
  terminal: ComputerTerminal,
): readonly CompatibilityFailure[] {
  const failures: CompatibilityFailure[] = [];

  if (terminal.hardware.osMajor < software.minOsMajor) {
    failures.push("os");
  }
  if (terminal.hardware.ramMb < software.minRamMb) {
    failures.push("ram");
  }
  if (terminal.hardware.freeDiskBytes < software.diskRequiredBytes) {
    failures.push("disk");
  }
  const missingDep = software.dependencies.some(
    (depId) => terminal.installedSoftware[depId] === undefined,
  );
  if (missingDep) {
    failures.push("dependency");
  }

  return failures;
}

export function installSoftwareOnTerminal(
  terminal: ComputerTerminal,
  software: SoftwareDefinition,
  currentGameMinute: number,
): SimulationResult<ComputerTerminal, readonly (CompatibilityFailure | "already_installed")[]> {
  if (terminal.installedSoftware[software.softwareId] !== undefined) {
    return { ok: false, error: ["already_installed"] };
  }

  const failures = checkSoftwareCompatibility(software, terminal);
  if (failures.length > 0) {
    return { ok: false, error: failures };
  }

  const installPath = `drive_c/program_files/${software.softwareId}`;
  const record: InstalledSoftwareRecord = {
    softwareId: software.softwareId,
    name: software.name,
    version: software.version,
    majorVersion: software.majorVersion,
    installedAtMinute: currentGameMinute,
    installPath,
    residentMemoryMb: software.residentMemoryMb,
    workingMemoryMb: software.workingMemoryMb,
    cpuDemandPerMinute: software.cpuDemandPerMinute,
    capabilities: [...software.capabilities],
  };

  return {
    ok: true,
    value: {
      ...terminal,
      installedSoftware: {
        ...terminal.installedSoftware,
        [software.softwareId]: record,
      },
      hardware: {
        ...terminal.hardware,
        freeDiskBytes:
          terminal.hardware.freeDiskBytes - software.diskRequiredBytes,
      },
      vfs: writeVfsFile(terminal.vfs, {
        path: `${installPath}/manifest_txt`,
        name: `${software.name} ${software.version}.txt`,
        sizeBytes: software.diskRequiredBytes,
        mimeType: "text/plain",
        content: `${software.name} v${software.version}`,
        source: "system",
        createdAtMinute: currentGameMinute,
        modifiedAtMinute: currentGameMinute,
      }),
    },
  };
}

export function upgradeTerminalOs(
  terminal: ComputerTerminal,
  targetOsId: OsVersionId,
): SimulationResult<ComputerTerminal, readonly ("ram" | "disk" | "not_newer")[]> {
  const target = getOsProfile(targetOsId);
  const errors: ("ram" | "disk" | "not_newer")[] = [];

  if (target.osMajor <= terminal.hardware.osMajor) {
    errors.push("not_newer");
  }
  if (terminal.hardware.ramMb < target.minRamMb) {
    errors.push("ram");
  }
  if (terminal.hardware.freeDiskBytes < target.minDiskBytes) {
    errors.push("disk");
  }

  if (errors.length > 0) {
    return { ok: false, error: errors };
  }

  return {
    ok: true,
    value: {
      ...terminal,
      hardware: {
        ...terminal.hardware,
        osId: target.osId,
        osMajor: target.osMajor,
        osReservedRamMb: target.osReservedRamMb,
        freeDiskBytes: terminal.hardware.freeDiskBytes - target.minDiskBytes,
      },
    },
  };
}

export function launchSoftwareProcess(
  terminal: ComputerTerminal,
  softwareId: string,
  currentGameMinute: number,
  visibility: RunningProcess["visibility"] = "foreground",
): SimulationResult<ComputerTerminal, "terminal_off" | "not_installed" | "out_of_memory"> {
  if (terminal.power !== "on") {
    return { ok: false, error: "terminal_off" };
  }
  const installed = terminal.installedSoftware[softwareId];
  if (!installed) {
    return { ok: false, error: "not_installed" };
  }

  const snapshot = computeTerminalResourceSnapshot(terminal);
  const projectedDemand =
    snapshot.usedRamMb +
    installed.residentMemoryMb +
    installed.workingMemoryMb;
  const hardCeiling =
    terminal.hardware.ramMb + terminal.hardware.maxPagefileMb;

  if (projectedDemand > hardCeiling) {
    return { ok: false, error: "out_of_memory" };
  }

  const processId = `proc_${terminal.nextProcessSeq}`;
  const process: RunningProcess = {
    processId,
    softwareId,
    startedAtMinute: currentGameMinute,
    residentMemoryMb: installed.residentMemoryMb,
    workingMemoryMb: installed.workingMemoryMb,
    cpuDemandPerMinute: installed.cpuDemandPerMinute,
    visibility,
  };

  return {
    ok: true,
    value: {
      ...terminal,
      processes: {
        ...terminal.processes,
        [processId]: process,
      },
      nextProcessSeq: terminal.nextProcessSeq + 1,
    },
  };
}

export function stopSoftwareProcess(
  terminal: ComputerTerminal,
  processId: string,
): ComputerTerminal {
  if (terminal.processes[processId] === undefined) {
    return terminal;
  }
  const nextProcesses: Record<string, RunningProcess> = {};
  for (const [id, proc] of Object.entries(terminal.processes)) {
    if (id !== processId) {
      nextProcesses[id] = proc;
    }
  }
  return {
    ...terminal,
    processes: nextProcesses,
  };
}

export function computeTerminalResourceSnapshot(
  terminal: ComputerTerminal,
): TerminalResourceSnapshot {
  const processes = Object.values(terminal.processes);
  const processRamMb = processes.reduce(
    (sum, p) => sum + p.residentMemoryMb + p.workingMemoryMb,
    0,
  );
  const rawUsed = terminal.hardware.osReservedRamMb + processRamMb;
  const usedRamMb = Math.min(terminal.hardware.ramMb, rawUsed);
  const pagefileUsedMb = Math.min(
    terminal.hardware.maxPagefileMb,
    Math.max(0, rawUsed - terminal.hardware.ramMb),
  );
  const freeRamMb = Math.max(0, terminal.hardware.ramMb - usedRamMb);

  const totalCpuDemand = processes.reduce(
    (sum, p) => sum + p.cpuDemandPerMinute,
    0,
  );
  const cpuUtilizationRatio = Math.min(
    1,
    totalCpuDemand / Math.max(1, terminal.hardware.cpuUnitsPerMinute),
  );

  let activeBottleneck: BottleneckKind = "none";
  if (pagefileUsedMb > 0) {
    activeBottleneck = "memory";
  } else if (cpuUtilizationRatio >= 0.9) {
    activeBottleneck = "cpu";
  }

  return {
    totalRamMb: terminal.hardware.ramMb,
    osReservedRamMb: terminal.hardware.osReservedRamMb,
    processRamMb,
    usedRamMb,
    freeRamMb,
    pagefileUsedMb,
    maxPagefileMb: terminal.hardware.maxPagefileMb,
    cpuUtilizationRatio,
    activeBottleneck,
  };
}

export function queueDownloadJob(
  terminal: ComputerTerminal,
  params: {
    readonly softwareId: string | null;
    readonly fileName: string;
    readonly totalBytes: number;
    readonly currentGameMinute: number;
  },
): ComputerTerminal {
  const jobId = `dl_${terminal.nextDownloadSeq}`;
  const slug = params.fileName.toLowerCase().replace(/[^a-z0-9]+/g, "_");
  const job: DownloadJob = {
    jobId,
    softwareId: params.softwareId,
    fileName: params.fileName,
    targetVfsPath: `drive_c/downloads/${slug}`,
    totalBytes: Math.max(1, params.totalBytes),
    downloadedBytes: 0,
    status: "downloading",
    startedAtMinute: params.currentGameMinute,
    completedAtMinute: null,
  };

  return {
    ...terminal,
    downloads: {
      ...terminal.downloads,
      [jobId]: job,
    },
    nextDownloadSeq: terminal.nextDownloadSeq + 1,
  };
}

export function applyDownloadBytesToTerminal(
  terminal: ComputerTerminal,
  allocatedBytesByJobId: Readonly<Record<string, number>>,
  currentGameMinute: number,
): ComputerTerminal {
  if (terminal.power !== "on") {
    return terminal;
  }

  let nextVfs = terminal.vfs;
  let nextFreeDisk = terminal.hardware.freeDiskBytes;
  const nextDownloads: Record<string, DownloadJob> = {};

  for (const [jobId, job] of Object.entries(terminal.downloads)) {
    if (job.status !== "downloading") {
      nextDownloads[jobId] = job;
      continue;
    }

    const delta = Math.max(0, Math.floor(allocatedBytesByJobId[jobId] ?? 0));
    const updatedBytes = Math.min(job.totalBytes, job.downloadedBytes + delta);
    const completed = updatedBytes >= job.totalBytes;

    nextDownloads[jobId] = {
      ...job,
      downloadedBytes: updatedBytes,
      status: completed ? "completed" : "downloading",
      completedAtMinute: completed ? currentGameMinute : null,
    };

    if (completed) {
      nextFreeDisk = Math.max(0, nextFreeDisk - job.totalBytes);
      nextVfs = writeVfsFile(nextVfs, {
        path: job.targetVfsPath,
        name: job.fileName,
        sizeBytes: job.totalBytes,
        mimeType: "application/octet-stream",
        source: "download",
        createdAtMinute: currentGameMinute,
        modifiedAtMinute: currentGameMinute,
      });
    }
  }

  return {
    ...terminal,
    vfs: nextVfs,
    hardware: {
      ...terminal.hardware,
      freeDiskBytes: nextFreeDisk,
    },
    downloads: nextDownloads,
  };
}

export function loginOnlineAccountOnTerminal(
  terminal: ComputerTerminal,
  accountHandle: string,
  services: readonly OnlineServiceId[],
  rememberOnDevice = false,
): ComputerTerminal {
  return {
    ...terminal,
    accountSession: {
      activeAccountHandle: accountHandle,
      loggedInServices: [...services],
      rememberedOnDevice:
        terminal.ownership === "personal" ? rememberOnDevice : false,
    },
  };
}

export function logoutOnlineAccountOnTerminal(
  terminal: ComputerTerminal,
): ComputerTerminal {
  return {
    ...terminal,
    accountSession: {
      activeAccountHandle: null,
      loggedInServices: [],
      rememberedOnDevice: false,
    },
  };
}

export function canPlayerAccessTerminal(
  terminal: ComputerTerminal,
  playerPlaceId: string | null,
  playerFocusStationId: string | null,
): boolean {
  if (!terminal.hardware.assembled) {
    return false;
  }
  return (
    playerPlaceId === terminal.placeId &&
    playerFocusStationId === terminal.stationId
  );
}

export function createInitialWorldTerminals(): Readonly<
  Record<string, ComputerTerminal>
> {
  const homeOs = getOsProfile("orion50");
  const libraryOs = getOsProfile("orion48");
  const cafeOs = getOsProfile("orion60");

  let homePc: ComputerTerminal = {
    terminalId: "terminal_home_desk",
    displayName: "Bedroom Desk PC",
    ownership: "personal",
    placeId: "place_home",
    stationId: "station_home_desk",
    power: "on",
    hardware: {
      machineLabel: "Hometown Tower 2005",
      cpuLabel: "Celeron 2.4 GHz",
      assembled: true,
      osId: homeOs.osId,
      osMajor: homeOs.osMajor,
      ramMb: 256,
      totalDiskBytes: 20_000_000_000,
      freeDiskBytes: 16_000_000_000,
      osReservedRamMb: homeOs.osReservedRamMb,
      maxPagefileMb: 512,
      cpuUnitsPerMinute: 100,
      connectionTierId: "conn_dialup_56k",
    },
    vfs: createDefaultVirtualFs(0),
    installedSoftware: {},
    processes: {},
    downloads: {},
    accountSession: {
      activeAccountHandle: "senior_2005",
      loggedInServices: ["service_away_messenger", "service_hometown_mail"],
      rememberedOnDevice: true,
    },
    nextProcessSeq: 1,
    nextDownloadSeq: 1,
  };

  let libraryPc: ComputerTerminal = {
    terminalId: "terminal_school_library",
    displayName: "School Library Public Terminal #2",
    ownership: "public",
    placeId: "place_school",
    stationId: "station_school_library_pc",
    power: "on",
    hardware: {
      machineLabel: "Campus Lab Workstation",
      cpuLabel: "Pentium III 1.2 GHz",
      assembled: true,
      osId: libraryOs.osId,
      osMajor: libraryOs.osMajor,
      ramMb: 128,
      totalDiskBytes: 8_000_000_000,
      freeDiskBytes: 4_500_000_000,
      osReservedRamMb: libraryOs.osReservedRamMb,
      maxPagefileMb: 256,
      cpuUnitsPerMinute: 70,
      connectionTierId: "conn_school_lan",
    },
    vfs: createDefaultVirtualFs(0),
    installedSoftware: {},
    processes: {},
    downloads: {},
    accountSession: {
      activeAccountHandle: null,
      loggedInServices: [],
      rememberedOnDevice: false,
    },
    nextProcessSeq: 1,
    nextDownloadSeq: 1,
  };

  let cafePc: ComputerTerminal = {
    terminalId: "terminal_internet_cafe",
    displayName: "NetPulse Public Booth #4",
    ownership: "public",
    placeId: "place_neighborhood",
    stationId: "station_internet_cafe_pc",
    power: "on",
    hardware: {
      machineLabel: "NetPulse Pro Rig 2005",
      cpuLabel: "Pentium 4 3.0 GHz",
      assembled: true,
      osId: cafeOs.osId,
      osMajor: cafeOs.osMajor,
      ramMb: 512,
      totalDiskBytes: 40_000_000_000,
      freeDiskBytes: 32_000_000_000,
      osReservedRamMb: cafeOs.osReservedRamMb,
      maxPagefileMb: 1024,
      cpuUnitsPerMinute: 180,
      connectionTierId: "conn_dsl_512k",
    },
    vfs: createDefaultVirtualFs(0),
    installedSoftware: {},
    processes: {},
    downloads: {},
    accountSession: {
      activeAccountHandle: null,
      loggedInServices: [],
      rememberedOnDevice: false,
    },
    nextProcessSeq: 1,
    nextDownloadSeq: 1,
  };

  const baseSoftwareIds = [
    "soft_net_navigator_2",
    "soft_away_messenger",
    "soft_hometown_mail",
  ];
  for (const id of baseSoftwareIds) {
    const def = INITIAL_SOFTWARE_CATALOG.find((s) => s.softwareId === id);
    if (!def) continue;
    const hRes = installSoftwareOnTerminal(homePc, def, 0);
    if (hRes.ok) homePc = hRes.value;
    const lRes = installSoftwareOnTerminal(libraryPc, def, 0);
    if (lRes.ok) libraryPc = lRes.value;
    const cRes = installSoftwareOnTerminal(cafePc, def, 0);
    if (cRes.ok) cafePc = cRes.value;
  }

  const nav3 = INITIAL_SOFTWARE_CATALOG.find(
    (s) => s.softwareId === "soft_net_navigator_3",
  );
  if (nav3) {
    const cNav3 = installSoftwareOnTerminal(cafePc, nav3, 0);
    if (cNav3.ok) cafePc = cNav3.value;
  }

  return {
    [homePc.terminalId]: homePc,
    [libraryPc.terminalId]: libraryPc,
    [cafePc.terminalId]: cafePc,
  };
}
