import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CloudRain,
  Copy,
  Cpu,
  Disc,
  Download,
  FileArchive,
  FileText,
  Folder,
  Globe,
  HardDrive,
  Hourglass,
  Mail,
  MessageCircle,
  Minus,
  Music,
  Package,
  PhoneCall,
  Power,
  RefreshCw,
  Settings,
  ShieldCheck,
  Square,
  Terminal,
  Trash2,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";

import type {
  CourierSellerKind,
  HallwayMailboxState,
} from "../../computer/courierAndMailbox";
import {
  computeTotalRamMb,
  type HardwareCatalogPart,
} from "../../computer/hardwareSystem";
import type { InternetWorldState } from "../../computer/internet2005";
import { getOsProfile } from "../../computer/osGenerations";
import {
  computeOrionPerformanceProfile,
  emptyOrionTrash,
  enqueueOrionDownload,
  extractZipArchiveInVfs,
  getOrionSoftwarePackage,
  moveVfsFileToTrash,
  performOrionOsUpgradeFromDisc,
  recordCachedUrl,
  restoreVfsFileFromTrash,
  runOrionSoftwareInstaller,
  runSafeSweepCleanup,
  saveTextFileToVfs,
  toggleOrionDownloadPause,
  uninstallOrionSoftware,
  type InstallerOptions,
  type OrionAppId,
  type OrionOsState,
  type OrionSoftwareId,
  type OrionVfsNode,
} from "../../computer/orionSoftwareSuite";
import { CONNECTION_TIERS } from "../../computer/progressiveInternet";
import {
  getTotalPulseUnreadCount,
  type PulseChoiceOption,
  type PulsePresenceStatus,
  type PulseRuntimeState,
} from "../../computer/pulseRuntime";
import type { EmailClientState } from "../comms";
import { playOrionSfx } from "./orionAudio";
import {
  FlashFetchApp,
  OrionTerminalApp,
  PhotoBoxApp,
  RetroAmpApp,
  SafeSweepApp,
  WeatherBuddyApp,
  ZipMateApp,
} from "./OrionCompanionAppsView";
import {
  AddRemoveProgramsApp,
  ControlPanelApp,
  FileExplorerApp,
  InstallerWizardApp,
  MailboxClientApp,
  NotepadApp,
  OsSetupWizardApp,
  SystemMonitorApp,
  TrashApp,
} from "./OrionSystemAppsView";
import { PulseMessengerView } from "./PulseMessengerView";
import {
  VoyagerBrowserView,
  type OnlineWorkHandlers,
} from "./VoyagerBrowserView";
import "./orionDesktop.css";

interface OpenOrionWindow {
  readonly appId: OrionAppId;
  readonly title: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly zIndex: number;
  readonly minimized: boolean;
  readonly maximized: boolean;
}

export interface OrionDesktopShellProps {
  readonly os: OrionOsState;
  readonly pulse: PulseRuntimeState;
  readonly internetState: InternetWorldState;
  readonly mailboxState: HallwayMailboxState;
  readonly emailState: EmailClientState;
  readonly formattedTime: string;
  readonly currentDay: number;
  readonly currentGameMinute: number;
  readonly playerPlaceId: string;
  readonly cashCents: number;
  readonly weatherLabel: string;
  readonly temperatureC: number;
  readonly onUpdateOs: (updater: (prev: OrionOsState) => OrionOsState) => void;
  readonly onExitDesktop: () => void;
  readonly onOrderHardwareOnline: (
    seller: CourierSellerKind,
    part: HardwareCatalogPart,
    priceCents: number,
  ) => void;
  readonly onReplyNightBoard: (threadId: string, choiceId: string) => void;
  readonly onSignMyPlaceGuestbook: (slug: string, choiceId: string) => void;
  readonly onCompleteFreelanceGig: (gigId: string) => void;
  readonly onGoldNetBuy: (gramsHundredths: number) => void;
  readonly onGoldNetSell: (gramsHundredths: number) => void;
  readonly onSelectEmail: (emailId: string) => void;
  readonly onSendEmail: (to: string, subject: string, body: string) => void;
  readonly onPulseRegisterAndSignIn: (handle: string, displayName: string) => void;
  readonly onPulseSignOut: () => void;
  readonly onPulseSetPresence: (presence: Exclude<PulsePresenceStatus, "offline">) => void;
  readonly onPulseSetAwayMessage: (message: string) => void;
  readonly onPulseSelectBuddy: (handle: string) => void;
  readonly onPulseSendChoice: (handle: string, choice: PulseChoiceOption) => void;
  readonly onPulseAddBuddy: (handle: string) => { readonly ok: boolean; readonly message: string };
  readonly onPulsePostRoomChoice: (roomId: string, choiceId: string) => void;
  readonly onDismissPulseToast: () => void;
  readonly onHddActivityChange?: (busy: boolean) => void;
  readonly onRetroAmpTrackChange?: (trackId: string | null) => void;
  readonly onlineWorkHandlers?: OnlineWorkHandlers;
}

const DEFAULT_WINDOW_SPECS: Readonly<
  Record<
    OrionAppId,
    {
      readonly title: string;
      readonly width: number;
      readonly height: number;
      readonly minWidth: number;
      readonly minHeight: number;
    }
  >
> = {
  app_voyager: { title: "Voyager Browser", width: 840, height: 510, minWidth: 520, minHeight: 340 },
  app_pulse: { title: "Pulse Messenger", width: 720, height: 480, minWidth: 520, minHeight: 360 },
  app_explorer: { title: "File Explorer (C:)", width: 670, height: 435, minWidth: 460, minHeight: 300 },
  app_mailbox: { title: "Orion Mailbox 2.0", width: 680, height: 440, minWidth: 480, minHeight: 320 },
  app_notepad: { title: "Orion Notepad", width: 540, height: 380, minWidth: 360, minHeight: 260 },
  app_flashfetch: { title: "FlashFetch 3.1", width: 580, height: 390, minWidth: 420, minHeight: 280 },
  app_retroamp: { title: "RetroAmp 2.3", width: 470, height: 395, minWidth: 380, minHeight: 330 },
  app_photobox: { title: "PhotoBox Studio 3.0", width: 760, height: 480, minWidth: 560, minHeight: 380 },
  app_zipmate: { title: "ZipMate 4.0", width: 540, height: 380, minWidth: 400, minHeight: 280 },
  app_weatherbuddy: { title: "WeatherBuddy 1.4", width: 450, height: 320, minWidth: 360, minHeight: 260 },
  app_safesweep: { title: "SafeSweep Cleaner 2.1", width: 500, height: 350, minWidth: 400, minHeight: 280 },
  app_terminal: { title: "Orion Terminal", width: 620, height: 400, minWidth: 440, minHeight: 280 },
  app_sysmonitor: { title: "System & Hardware Monitor", width: 650, height: 460, minWidth: 480, minHeight: 340 },
  app_controlpanel: { title: "Control Panel", width: 540, height: 410, minWidth: 420, minHeight: 310 },
  app_addremove: { title: "Add / Remove Programs", width: 580, height: 410, minWidth: 440, minHeight: 300 },
  app_trash: { title: "Orion Trash", width: 480, height: 340, minWidth: 360, minHeight: 260 },
  app_installer: { title: "Orion Installer Wizard", width: 560, height: 430, minWidth: 480, minHeight: 360 },
  app_os_setup: { title: "Orion OS CD-ROM Setup", width: 540, height: 400, minWidth: 460, minHeight: 340 },
};

function renderWindowIcon(appId: OrionAppId): React.ReactNode {
  switch (appId) {
    case "app_voyager":
      return <Globe size={13} />;
    case "app_pulse":
      return <MessageCircle size={13} />;
    case "app_explorer":
      return <Folder size={13} />;
    case "app_mailbox":
      return <Mail size={13} />;
    case "app_notepad":
      return <FileText size={13} />;
    case "app_flashfetch":
      return <Download size={13} />;
    case "app_retroamp":
      return <Music size={13} />;
    case "app_photobox":
      return <Camera size={13} />;
    case "app_zipmate":
      return <FileArchive size={13} />;
    case "app_weatherbuddy":
      return <CloudRain size={13} />;
    case "app_safesweep":
      return <ShieldCheck size={13} />;
    case "app_terminal":
      return <Terminal size={13} />;
    case "app_sysmonitor":
      return <Cpu size={13} />;
    case "app_controlpanel":
      return <Settings size={13} />;
    case "app_addremove":
    case "app_installer":
      return <Package size={13} />;
    case "app_os_setup":
      return <Disc size={13} />;
    case "app_trash":
      return <Trash2 size={13} />;
  }
}

export function OrionDesktopShell({
  os,
  pulse,
  internetState,
  mailboxState,
  emailState,
  formattedTime,
  currentDay,
  currentGameMinute,
  playerPlaceId,
  cashCents,
  weatherLabel,
  temperatureC,
  onUpdateOs,
  onExitDesktop,
  onOrderHardwareOnline,
  onReplyNightBoard,
  onSignMyPlaceGuestbook,
  onCompleteFreelanceGig,
  onGoldNetBuy,
  onGoldNetSell,
  onSelectEmail,
  onSendEmail,
  onPulseRegisterAndSignIn,
  onPulseSignOut,
  onPulseSetPresence,
  onPulseSetAwayMessage,
  onPulseSelectBuddy,
  onPulseSendChoice,
  onPulseAddBuddy,
  onPulsePostRoomChoice,
  onDismissPulseToast,
  onHddActivityChange,
  onRetroAmpTrackChange,
  onlineWorkHandlers,
}: OrionDesktopShellProps) {
  const [bootStage, setBootStage] = useState<"off" | "post" | "ready">(
    os.power === "off" ? "off" : "ready",
  );
  const [bootProgressPct, setBootProgressPct] = useState(100);
  const [windows, setWindows] = useState<readonly OpenOrionWindow[]>([
    {
      appId: "app_voyager",
      title: "Voyager Browser",
      x: 112,
      y: 18,
      width: 820,
      height: 500,
      zIndex: 10,
      minimized: false,
      maximized: false,
    },
  ]);
  const [nextZ, setNextZ] = useState(12);
  const [selectedIconId, setSelectedIconId] = useState<string | null>(null);
  const [startMenuOpen, setStartMenuOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ readonly x: number; readonly y: number } | null>(null);
  const [dialupStep, setDialupStep] = useState<null | { readonly label: string; readonly pct: number }>(null);
  const [launchingApp, setLaunchingApp] = useState<null | {
    readonly title: string;
    readonly subtitle: string;
  }>(null);
  const [browserLoadingBusy, setBrowserLoadingBusy] = useState(false);
  const [browserHistory, setBrowserHistory] = useState<readonly string[]>([os.browserHomepage]);
  const [browserHistoryIdx, setBrowserHistoryIdx] = useState(0);
  const [activeNotePath, setActiveNotePath] = useState<string | null>(
    os.ownership === "public"
      ? "C:/Desktop/library_rules.txt"
      : "C:/Desktop/welcome_room206.txt",
  );
  const [explorerFolder, setExplorerFolder] = useState("C:/Downloads");
  const [pendingInstallSoftwareId, setPendingInstallSoftwareId] = useState<OrionSoftwareId | null>(
    null,
  );
  const [retroTrackId, setRetroTrackId] = useState<string | null>(null);
  const [photoImageId, setPhotoImageId] = useState<string | null>(null);
  const [desktopStatusBanner, setDesktopStatusBanner] = useState<string | null>(null);

  const openAppIds = windows.filter((w) => !w.minimized).map((w) => w.appId);
  const perfProfile = computeOrionPerformanceProfile(os, openAppIds);
  const isHddBusy =
    bootStage === "post" ||
    Boolean(launchingApp) ||
    browserLoadingBusy ||
    perfProfile.diskThrashing ||
    perfProfile.activeDownloadCount > 0;

  useEffect(() => {
    onHddActivityChange?.(isHddBusy);
    return () => onHddActivityChange?.(false);
  }, [isHddBusy, onHddActivityChange]);

  const desktopRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    mode: "move" | "resize";
    appId: OrionAppId;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  useEffect(() => {
    const onMove = (e: MouseEvent): void => {
      const drag = dragRef.current;
      if (!drag) return;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      const bounds = desktopRef.current?.getBoundingClientRect();
      const maxX = bounds ? Math.max(80, bounds.width - 140) : 960;
      const maxY = bounds ? Math.max(60, bounds.height - 80) : 600;

      if (drag.mode === "move") {
        setWindows((prev) =>
          prev.map((w) =>
            w.appId === drag.appId
              ? {
                  ...w,
                  x: Math.min(maxX, Math.max(0, drag.origX + dx)),
                  y: Math.min(maxY, Math.max(0, drag.origY + dy)),
                }
              : w,
          ),
        );
      } else {
        const spec = DEFAULT_WINDOW_SPECS[drag.appId];
        setWindows((prev) =>
          prev.map((w) =>
            w.appId === drag.appId
              ? {
                  ...w,
                  width: Math.max(spec.minWidth, drag.origW + dx),
                  height: Math.max(spec.minHeight, drag.origH + dy),
                }
              : w,
          ),
        );
      }
    };
    const onUp = (): void => {
      dragRef.current = null;
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, []);

  const flashBanner = (text: string): void => {
    setDesktopStatusBanner(text);
    window.setTimeout(() => {
      setDesktopStatusBanner((prev) => (prev === text ? null : prev));
    }, 3400);
  };

  const commitOpenOrFocusApp = (appId: OrionAppId): void => {
    const zTarget = nextZ + 1;
    setNextZ(zTarget);
    const bounds = desktopRef.current?.getBoundingClientRect();
    const maxW = bounds ? Math.max(460, Math.floor(bounds.width - 28)) : 960;
    const maxH = bounds ? Math.max(320, Math.floor(bounds.height - 56)) : 560;

    setWindows((prev) => {
      const existing = prev.find((w) => w.appId === appId);
      if (existing) {
        return prev.map((w) =>
          w.appId === appId ? { ...w, minimized: false, zIndex: zTarget } : w,
        );
      }
      const spec = DEFAULT_WINDOW_SPECS[appId];
      const offset = (prev.length % 5) * 24;
      const width = Math.min(spec.width, maxW);
      const height = Math.min(spec.height, maxH);
      const x = Math.min(Math.max(12, maxW - width), 104 + offset);
      const y = Math.min(Math.max(8, maxH - height), 14 + offset);
      return [
        ...prev,
        {
          appId,
          title: spec.title,
          x,
          y,
          width,
          height,
          zIndex: zTarget,
          minimized: false,
          maximized: false,
        },
      ];
    });
  };

  const openOrFocusApp = (appId: OrionAppId): void => {
    playOrionSfx("click", os.soundEnabled);
    setStartMenuOpen(false);
    setContextMenu(null);
    setSelectedIconId(null);

    const alreadyOpen = windows.some((w) => w.appId === appId);
    if (alreadyOpen) {
      commitOpenOrFocusApp(appId);
      return;
    }

    const isDiagnosticApp =
      appId === "app_sysmonitor" ||
      appId === "app_addremove" ||
      appId === "app_safesweep" ||
      appId === "app_controlpanel" ||
      appId === "app_trash";

    // Authentic 2005 Low Virtual Memory protection when RAM is critically saturated
    if (perfProfile.isMemoryCritical && !isDiagnosticApp) {
      playOrionSfx("ram_warn", os.soundEnabled);
      flashBanner(
        `Low Virtual Memory (${perfProfile.ramStats.totalUsedMb}/${perfProfile.ramStats.totalRamMb} MB)! Close an open window or install more RAM.`,
      );
      return;
    }

    // Fast upgraded PCs open immediately; slower Celeron/128MB/5400RPM or swapping PCs show realistic disk load
    const delayMs = perfProfile.appLaunchDelayMs;
    if (delayMs < 240) {
      commitOpenOrFocusApp(appId);
      return;
    }

    const spec = DEFAULT_WINDOW_SPECS[appId];
    if (os.hardware.storage.rpm <= 5400 || perfProfile.isSwapping) {
      playOrionSfx("hdd_seek", os.soundEnabled);
    }
    setLaunchingApp({
      title: `Starting ${spec.title}...`,
      subtitle: perfProfile.isSwapping
        ? `Paging memory to ${os.hardware.storage.rpm} RPM disk (${perfProfile.ramStats.statusLabel})`
        : `${os.hardware.cpu.name} · Reading from ${os.hardware.storage.name}`,
    });
    window.setTimeout(() => {
      setLaunchingApp(null);
      commitOpenOrFocusApp(appId);
    }, delayMs);
  };

  const closeWindow = (appId: OrionAppId): void => {
    playOrionSfx("click", os.soundEnabled);
    setWindows((prev) => prev.filter((w) => w.appId !== appId));
  };

  const toggleMinimize = (appId: OrionAppId): void => {
    setWindows((prev) =>
      prev.map((w) => (w.appId === appId ? { ...w, minimized: !w.minimized } : w)),
    );
  };

  const toggleMaximize = (appId: OrionAppId): void => {
    setWindows((prev) =>
      prev.map((w) => (w.appId === appId ? { ...w, maximized: !w.maximized } : w)),
    );
  };

  const navigateBrowser = (url: string): void => {
    const clean = url.trim().toLowerCase() || "findit.local";
    setBrowserHistory((prev) => [...prev.slice(0, browserHistoryIdx + 1), clean]);
    setBrowserHistoryIdx((idx) => idx + 1);
    openOrFocusApp("app_voyager");
  };

  const handleToggleNetwork = (): void => {
    const tier = CONNECTION_TIERS[os.hardware.networkCard.connectionTierId];
    if (!os.networkConnected && tier?.requiresDialupHandshake) {
      if (dialupStep) return;
      playOrionSfx("dialup", os.soundEnabled);
      setDialupStep({ label: "Dialing AlderNet 555-0194 via V.90 56k Modem...", pct: 24 });
      window.setTimeout(() => {
        setDialupStep({ label: "Negotiating carrier handshake & verifying student line...", pct: 68 });
      }, 480);
      window.setTimeout(() => {
        setDialupStep({ label: "Connected at 49.2 kbps — Assigning IP 192.168.206.14", pct: 100 });
        onUpdateOs((prev) => ({ ...prev, networkConnected: true }));
      }, 1050);
      window.setTimeout(() => {
        setDialupStep(null);
        flashBanner("Connected to AlderNet 56k Dial-Up.");
      }, 1480);
      return;
    }

    playOrionSfx("click", os.soundEnabled);
    onUpdateOs((prev) => ({
      ...prev,
      networkConnected: !prev.networkConnected,
    }));
  };

  const handleDownloadSoftware = (softwareId: OrionSoftwareId, portable = false): void => {
    const pkg = getOrionSoftwarePackage(softwareId);
    if (!pkg) return;
    if (!os.networkConnected) {
      playOrionSfx("error", os.soundEnabled);
      flashBanner("Connect to the network before downloading files.");
      return;
    }

    const fileName = portable && pkg.portableZipName ? pkg.portableZipName : pkg.installerFileName;
    const isArchive = portable && Boolean(pkg.portableZipName);
    const archivePayload = isArchive
      ? [
          {
            name: "ZipMatePortable.exe",
            kind: "portable_exe" as const,
            sizeBytes: pkg.diskRequiredBytes,
            softwareId: pkg.softwareId,
          },
          {
            name: "portable_readme.txt",
            kind: "text" as const,
            sizeBytes: 240,
            content: `${pkg.name} Portable Edition\nRuns directly from C:/Downloads without modifying Add/Remove Programs.`,
          },
        ]
      : undefined;

    onUpdateOs((prev) => {
      const res = enqueueOrionDownload(prev, {
        fileName,
        fileKind: isArchive ? "archive" : "installer",
        totalBytes: pkg.downloadSizeBytes,
        softwareId: pkg.softwareId,
        currentGameMinute,
        archivePayload,
      });
      return res.os;
    });
    playOrionSfx("click", os.soundEnabled);
    flashBanner(`Queued download: ${fileName} -> C:\\Downloads`);
    if (os.installed.soft_flashfetch) {
      openOrFocusApp("app_flashfetch");
    }
  };

  const handleDownloadCustomZip = (params: {
    readonly fileName: string;
    readonly sizeBytes: number;
    readonly payload: readonly {
      readonly name: string;
      readonly kind: "image" | "audio" | "text";
      readonly sizeBytes: number;
      readonly content?: string;
      readonly imageId?: string;
      readonly trackId?: string;
    }[];
  }): void => {
    onUpdateOs((prev) => {
      const res = enqueueOrionDownload(prev, {
        fileName: params.fileName,
        fileKind: "archive",
        totalBytes: params.sizeBytes,
        currentGameMinute,
        archivePayload: params.payload,
      });
      return res.os;
    });
    playOrionSfx("click", os.soundEnabled);
    flashBanner(`Downloading ${params.fileName} to C:\\Downloads...`);
    if (os.installed.soft_flashfetch) {
      openOrFocusApp("app_flashfetch");
    }
  };

  const handleOpenVfsNode = (node: OrionVfsNode): void => {
    if (node.kind === "text") {
      setActiveNotePath(node.path);
      openOrFocusApp("app_notepad");
      return;
    }
    if (node.kind === "installer" && node.softwareId) {
      setPendingInstallSoftwareId(node.softwareId);
      openOrFocusApp("app_installer");
      return;
    }
    if (node.kind === "portable_exe" && node.softwareId) {
      const pkg = getOrionSoftwarePackage(node.softwareId);
      if (pkg) openOrFocusApp(pkg.appWindowId);
      return;
    }
    if (node.kind === "archive") {
      openOrFocusApp("app_zipmate");
      return;
    }
    if (node.kind === "audio") {
      if (!os.installed.soft_retroamp) {
        playOrionSfx("error", os.soundEnabled);
        flashBanner("Install RetroAmp 2.3 from DownloadHub to play .mp3 files!");
        return;
      }
      setRetroTrackId(node.trackId ?? null);
      openOrFocusApp("app_retroamp");
      return;
    }
    if (node.kind === "image") {
      setPhotoImageId(node.imageId ?? null);
      openOrFocusApp("app_photobox");
    }
  };

  const runHardwareBootSequence = (): void => {
    const bootMs = perfProfile.bootDurationMs;
    playOrionSfx("boot", os.soundEnabled);
    if (os.hardware.storage.rpm <= 5400) {
      window.setTimeout(() => playOrionSfx("hdd_seek", os.soundEnabled), 380);
    }
    setBootStage("post");
    setBootProgressPct(18);
    onUpdateOs((prev) => ({ ...prev, power: "on" }));
    window.setTimeout(() => setBootProgressPct(54), Math.round(bootMs * 0.35));
    window.setTimeout(() => setBootProgressPct(86), Math.round(bootMs * 0.72));
    window.setTimeout(() => {
      setBootProgressPct(100);
      setBootStage("ready");
    }, bootMs);
  };

  const handlePowerOn = (): void => {
    runHardwareBootSequence();
  };

  const handleShutDown = (): void => {
    playOrionSfx("click", os.soundEnabled);
    setStartMenuOpen(false);
    setBootStage("off");
    onUpdateOs((prev) => ({ ...prev, power: "off", networkConnected: false }));
  };

  const handleReboot = (): void => {
    setStartMenuOpen(false);
    runHardwareBootSequence();
  };

  const osProfile = getOsProfile(os.osId);
  const pulseUnread = getTotalPulseUnreadCount(pulse);
  const activeDownloads = os.downloads.filter((d) => d.status === "downloading");
  const activeDownloadCount = activeDownloads.length;
  const activeDownloadPct =
    activeDownloads.length > 0
      ? Math.round(
          (activeDownloads[0].downloadedBytes / Math.max(1, activeDownloads[0].totalBytes)) * 100,
        )
      : 0;
  const currentUrl = browserHistory[browserHistoryIdx] ?? os.browserHomepage;

  const focusedWindowId =
    windows
      .filter((w) => !w.minimized)
      .sort((a, b) => b.zIndex - a.zIndex)[0]?.appId ?? null;

  // POWERED-OFF CRT SCREEN
  if (bootStage === "off" || os.power === "off") {
    return (
      <div className="orion-poweroff">
        <div className="orion-poweroff__ring">
          <Power size={30} />
        </div>
        <h3>{os.displayName} — Powered Off</h3>
        <p>
          The system is safely shut down. Step away to open the{" "}
          <strong>PC Tower Workbench</strong> and install RAM, storage, DSL cards, or monitors—or power Orion back on below.
        </p>
        <div className="orion-poweroff__btns">
          <button type="button" className="orion-btn orion-btn--primary" onClick={handlePowerOn}>
            <Power size={13} />
            <span>Power On PC</span>
          </button>
          <button type="button" className="orion-btn" onClick={onExitDesktop}>
            Step Away to Desk
          </button>
        </div>
      </div>
    );
  }

  // AUTHENTIC 2005 BIOS POST SCREEN (duration scales with CPU, RAM, and HDD RPM)
  if (bootStage === "post") {
    return (
      <div className="orion-bios">
        <div className="orion-bios__header">
          <span>ALDERTECH BIOS v4.05 — ENERGY STAR</span>
          <span>OCT 2005</span>
        </div>
        <pre>{`Mainboard ....... ${os.hardware.motherboard.name}
CPU ............. ${os.hardware.cpu.name} (${os.hardware.cpu.clockMhz} MHz)
Memory Test ..... ${computeTotalRamMb(os.hardware)} MB OK (${os.hardware.ramSticks.map((s) => s.name).join(" + ")})
Primary Master .. ${os.hardware.storage.name} (${os.hardware.storage.rpm} RPM)
Optical Drive ... ${os.hardware.opticalDrive.name} [${os.hardware.insertedDisc?.title ?? "No Disc"}]
Network ......... ${os.hardware.networkCard.name}
Audio ........... ${os.hardware.soundCard.name}

Verifying DMI Pool Data ........... ${bootProgressPct >= 54 ? "OK" : "CHECKING..."}
Loading ${osProfile.displayName} Kernel ..... ${bootProgressPct}%`}</pre>
        <div className="orion-bios__bar">
          <span>
            Hardware Tier: {perfProfile.speedTierLabel} · Est. Boot{" "}
            {(perfProfile.bootDurationMs / 1000).toFixed(2)}s
          </span>
          <div className="orion-bios__track">
            <div className="orion-bios__fill" style={{ width: `${bootProgressPct}%` }} />
          </div>
        </div>
      </div>
    );
  }

  const desktopIcons: {
    readonly id: string;
    readonly label: string;
    readonly tooltip: string;
    readonly tone: string;
    readonly icon: React.ReactNode;
    readonly onOpen: () => void;
  }[] = [
    {
      id: "ico_voyager",
      label: os.installed.soft_voyager_3 ? "Voyager 3.1" : "Voyager 2.4",
      tooltip: "Voyager Web Browser (double-click to open)",
      tone: "orion-ico--voyager",
      icon: <Globe size={21} />,
      onOpen: () => openOrFocusApp("app_voyager"),
    },
    {
      id: "ico_explorer",
      label: "My Computer",
      tooltip: "Browse Local Disk (C:) & Downloads",
      tone: "orion-ico--computer",
      icon: <HardDrive size={21} />,
      onOpen: () => {
        setExplorerFolder("C:/Downloads");
        openOrFocusApp("app_explorer");
      },
    },
    {
      id: "ico_mailbox",
      label: "Mailbox",
      tooltip: "Orion Mailbox 2.0",
      tone: "orion-ico--mailbox",
      icon: <Mail size={21} />,
      onOpen: () => openOrFocusApp("app_mailbox"),
    },
    {
      id: "ico_pulse",
      label: os.installed.soft_pulse_6
        ? "Pulse 6.2"
        : os.installed.soft_pulse_5
          ? "Pulse 5.2"
          : "Get Pulse IM",
      tooltip: "Pulse Instant Messenger",
      tone: "orion-ico--pulse",
      icon: <MessageCircle size={21} />,
      onOpen: () => openOrFocusApp("app_pulse"),
    },
    {
      id: "ico_welcome",
      label: os.ownership === "public" ? "Library Rules" : "Room 206.txt",
      tooltip:
        os.ownership === "public"
          ? "C:\\Desktop\\library_rules.txt"
          : "C:\\Desktop\\welcome_room206.txt",
      tone: "orion-ico--doc",
      icon: <FileText size={21} />,
      onOpen: () => {
        setActiveNotePath(
          os.ownership === "public"
            ? "C:/Desktop/library_rules.txt"
            : "C:/Desktop/welcome_room206.txt",
        );
        openOrFocusApp("app_notepad");
      },
    },
    {
      id: "ico_terminal",
      label: "Terminal",
      tooltip: "Orion Command Prompt",
      tone: "orion-ico--terminal",
      icon: <Terminal size={21} />,
      onOpen: () => openOrFocusApp("app_terminal"),
    },
    {
      id: "ico_sysmon",
      label: "System Info",
      tooltip: "Hardware & Memory Monitor",
      tone: "orion-ico--sys",
      icon: <Cpu size={21} />,
      onOpen: () => openOrFocusApp("app_sysmonitor"),
    },
    ...(os.installed.soft_flashfetch
      ? [
          {
            id: "ico_ff",
            label: "FlashFetch",
            tooltip: "FlashFetch 3.1 Download Manager",
            tone: "orion-ico--flashfetch",
            icon: <Download size={21} />,
            onOpen: () => openOrFocusApp("app_flashfetch"),
          },
        ]
      : []),
    ...(os.installed.soft_retroamp
      ? [
          {
            id: "ico_ra",
            label: "RetroAmp",
            tooltip: "RetroAmp 2.3 Audio Player",
            tone: "orion-ico--retroamp",
            icon: <Music size={21} />,
            onOpen: () => openOrFocusApp("app_retroamp"),
          },
        ]
      : []),
    ...(os.installed.soft_zipmate
      ? [
          {
            id: "ico_zm",
            label: "ZipMate 4.0",
            tooltip: "ZipMate Archive Extractor",
            tone: "orion-ico--zipmate",
            icon: <FileArchive size={21} />,
            onOpen: () => openOrFocusApp("app_zipmate"),
          },
        ]
      : []),
    ...(os.installed.soft_photobox
      ? [
          {
            id: "ico_pb",
            label: "PhotoBox 3.0",
            tooltip: "PhotoBox 35mm Darkroom Viewer",
            tone: "orion-ico--photobox",
            icon: <Camera size={21} />,
            onOpen: () => openOrFocusApp("app_photobox"),
          },
        ]
      : []),
    ...(os.installed.soft_weatherbuddy
      ? [
          {
            id: "ico_wb",
            label: "WeatherBuddy",
            tooltip: "Alderbrook Weather Widget",
            tone: "orion-ico--weather",
            icon: <CloudRain size={21} />,
            onOpen: () => openOrFocusApp("app_weatherbuddy"),
          },
        ]
      : []),
    ...(os.installed.soft_safesweep
      ? [
          {
            id: "ico_ss",
            label: "SafeSweep",
            tooltip: "SafeSweep Cleaner 2.1",
            tone: "orion-ico--safesweep",
            icon: <ShieldCheck size={21} />,
            onOpen: () => openOrFocusApp("app_safesweep"),
          },
        ]
      : []),
    ...(os.hardware.insertedDisc?.discKind === "os_installer"
      ? [
          {
            id: "ico_oscd",
            label: "Install OS CD",
            tooltip: `Run ${os.hardware.insertedDisc.title}`,
            tone: "orion-ico--disc",
            icon: <Disc size={21} />,
            onOpen: () => openOrFocusApp("app_os_setup"),
          },
        ]
      : []),
    {
      id: "ico_trash",
      label: "Trash",
      tooltip: "Orion Trash",
      tone: "orion-ico--trash",
      icon: <Trash2 size={21} />,
      onOpen: () => openOrFocusApp("app_trash"),
    },
  ];

  const renderWindowContent = (appId: OrionAppId) => {
    switch (appId) {
      case "app_voyager":
        return (
          <VoyagerBrowserView
            os={os}
            performanceProfile={perfProfile}
            currentUrl={currentUrl}
            history={browserHistory}
            historyIndex={browserHistoryIdx}
            currentDay={currentDay}
            currentGameMinute={currentGameMinute}
            cashCents={cashCents}
            internetState={internetState}
            mailboxState={mailboxState}
            emailState={emailState}
            onNavigate={navigateBrowser}
            onBack={() => setBrowserHistoryIdx((idx) => Math.max(0, idx - 1))}
            onForward={() =>
              setBrowserHistoryIdx((idx) => Math.min(browserHistory.length - 1, idx + 1))
            }
            onToggleNetwork={handleToggleNetwork}
            onMarkUrlCached={(url) => onUpdateOs((prev) => recordCachedUrl(prev, url))}
            onSavePageToDocs={(fileName, content) => {
              onUpdateOs((prev) =>
                saveTextFileToVfs(prev, "C:/Documents", fileName, content, currentDay),
              );
              playOrionSfx("click", os.soundEnabled);
              flashBanner(`Saved page snapshot to C:\\Documents\\${fileName}`);
            }}
            onLoadingActivityChange={setBrowserLoadingBusy}
            onDownloadSoftware={handleDownloadSoftware}
            onDownloadCustomZip={handleDownloadCustomZip}
            onLaunchDownloadedSoftware={(softwareId) => {
              const file = os.vfs.find(
                (f) => f.softwareId === softwareId && !f.trashed && f.parentPath === "C:/Downloads",
              );
              if (file) {
                handleOpenVfsNode(file);
              } else {
                setExplorerFolder("C:/Downloads");
                openOrFocusApp("app_explorer");
              }
            }}
            onOrderHardwareOnline={onOrderHardwareOnline}
            onReplyNightBoard={onReplyNightBoard}
            onSignMyPlaceGuestbook={onSignMyPlaceGuestbook}
            onCompleteFreelanceGig={onCompleteFreelanceGig}
            onGoldNetBuy={onGoldNetBuy}
            onGoldNetSell={onGoldNetSell}
            onOpenApp={(target) => {
              if (target === "app_explorer") setExplorerFolder("C:/Downloads");
              openOrFocusApp(target);
            }}
            onAddPulseBuddy={(handle) => {
              const res = onPulseAddBuddy(handle);
              flashBanner(res.message);
            }}
            onSelectEmail={onSelectEmail}
            onlineWorkHandlers={onlineWorkHandlers}
          />
        );
      case "app_pulse":
        return (
          <PulseMessengerView
            os={os}
            pulse={pulse}
            currentGameMinute={currentGameMinute}
            playerPlaceId={playerPlaceId}
            onOpenVoyagerUrl={navigateBrowser}
            onRegisterAndSignIn={onPulseRegisterAndSignIn}
            onSignOut={onPulseSignOut}
            onSetPresence={onPulseSetPresence}
            onSetAwayMessage={onPulseSetAwayMessage}
            onSelectBuddy={onPulseSelectBuddy}
            onSendChoice={onPulseSendChoice}
            onAddBuddy={onPulseAddBuddy}
            onPostRoomChoice={onPulsePostRoomChoice}
          />
        );
      case "app_explorer":
        return (
          <FileExplorerApp
            os={os}
            initialFolder={explorerFolder}
            onOpenVfsNode={handleOpenVfsNode}
            onCreateNote={(folder, fileName) => {
              const path = `${folder}/${fileName}`;
              onUpdateOs((prev) => ({
                ...prev,
                vfs: [
                  ...prev.vfs.filter((n) => n.path !== path),
                  {
                    path,
                    parentPath: folder,
                    name: fileName,
                    kind: "text",
                    sizeBytes: 120,
                    content: "",
                    trashed: false,
                    createdDay: currentDay,
                  },
                ],
              }));
              setActiveNotePath(path);
              openOrFocusApp("app_notepad");
            }}
            onTrashFile={(path) => onUpdateOs((prev) => moveVfsFileToTrash(prev, path))}
          />
        );
      case "app_notepad": {
        const noteFile = os.vfs.find((n) => n.path === activeNotePath && !n.trashed) ?? null;
        return (
          <NotepadApp
            key={noteFile?.path ?? "none"}
            file={noteFile}
            onSave={(path, content) =>
              onUpdateOs((prev) => ({
                ...prev,
                vfs: prev.vfs.map((n) =>
                  n.path === path
                    ? { ...n, content, sizeBytes: Math.max(64, content.length * 2) }
                    : n,
                ),
              }))
            }
          />
        );
      }
      case "app_mailbox":
        return (
          <MailboxClientApp
            emailState={emailState}
            onSelectEmail={onSelectEmail}
            onSendEmail={onSendEmail}
          />
        );
      case "app_installer":
        return (
          <InstallerWizardApp
            key={pendingInstallSoftwareId ?? "none"}
            os={os}
            softwareId={pendingInstallSoftwareId}
            onRunInstall={(softwareId, options: InstallerOptions) => {
              let out = { ok: false, message: "Install failed" };
              onUpdateOs((prev) => {
                const res = runOrionSoftwareInstaller(
                  prev,
                  softwareId,
                  options,
                  currentGameMinute,
                  currentDay,
                );
                out = { ok: res.ok, message: res.message };
                return res.os;
              });
              playOrionSfx(out.ok ? "download_done" : "error", os.soundEnabled);
              return out;
            }}
            onClose={() => closeWindow("app_installer")}
            onLaunchApp={(target) => openOrFocusApp(target)}
          />
        );
      case "app_os_setup":
        return (
          <OsSetupWizardApp
            os={os}
            onUpgradeOsFromDisc={() => {
              let out = { ok: false, message: "Upgrade failed" };
              onUpdateOs((prev) => {
                const res = performOrionOsUpgradeFromDisc(prev);
                out = { ok: res.ok, message: res.message };
                return res.os;
              });
              if (out.ok) {
                playOrionSfx("cd_spin", os.soundEnabled);
                handleReboot();
              } else {
                playOrionSfx("error", os.soundEnabled);
              }
              return out;
            }}
          />
        );
      case "app_sysmonitor":
        return (
          <SystemMonitorApp
            os={os}
            openAppIds={windows.filter((w) => !w.minimized).map((w) => w.appId)}
          />
        );
      case "app_controlpanel":
        return (
          <ControlPanelApp
            os={os}
            onSetWallpaper={(wp) => onUpdateOs((prev) => ({ ...prev, wallpaperId: wp }))}
            onToggleSound={() => onUpdateOs((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))}
            onToggleNetwork={handleToggleNetwork}
          />
        );
      case "app_addremove":
        return (
          <AddRemoveProgramsApp
            os={os}
            onUninstall={(softwareId) => {
              let out = { ok: false, message: "Uninstall failed" };
              onUpdateOs((prev) => {
                const res = uninstallOrionSoftware(prev, softwareId);
                out = { ok: res.ok, message: res.message };
                return res.os;
              });
              return out;
            }}
          />
        );
      case "app_trash":
        return (
          <TrashApp
            os={os}
            onRestore={(path) => onUpdateOs((prev) => restoreVfsFileFromTrash(prev, path))}
            onEmptyTrash={() => onUpdateOs((prev) => emptyOrionTrash(prev).os)}
          />
        );
      case "app_flashfetch":
        return (
          <FlashFetchApp
            os={os}
            onTogglePause={(taskId) =>
              onUpdateOs((prev) => toggleOrionDownloadPause(prev, taskId))
            }
            onOpenCompletedFile={(fileName) => {
              const node = os.vfs.find(
                (n) => !n.trashed && n.parentPath === "C:/Downloads" && n.name === fileName,
              );
              if (node) handleOpenVfsNode(node);
            }}
            onOpenDownloadHub={() => navigateBrowser("downloadhub.local")}
          />
        );
      case "app_retroamp":
        return <RetroAmpApp os={os} initialTrackId={retroTrackId} onPlaybackChange={onRetroAmpTrackChange} />;
      case "app_photobox":
        return <PhotoBoxApp os={os} initialImageId={photoImageId} />;
      case "app_zipmate":
        return (
          <ZipMateApp
            os={os}
            onExtractArchive={(archivePath) => {
              let out: {
                readonly ok: boolean;
                readonly message: string;
                readonly extractedNames: readonly string[];
              } = { ok: false, message: "Extraction failed", extractedNames: [] };
              onUpdateOs((prev) => {
                const res = extractZipArchiveInVfs(
                  prev,
                  archivePath,
                  currentDay,
                  currentGameMinute,
                );
                out = {
                  ok: res.ok,
                  message: res.message,
                  extractedNames: res.extractedNames,
                };
                return res.os;
              });
              playOrionSfx(out.ok ? "download_done" : "error", os.soundEnabled);
              return out;
            }}
          />
        );
      case "app_weatherbuddy":
        return (
          <WeatherBuddyApp
            os={os}
            weatherLabel={weatherLabel}
            temperatureC={temperatureC}
            onOpenSafeSweep={() =>
              os.installed.soft_safesweep
                ? openOrFocusApp("app_safesweep")
                : navigateBrowser("downloadhub.local")
            }
          />
        );
      case "app_safesweep":
        return (
          <SafeSweepApp
            os={os}
            onRunClean={() => {
              let out: { readonly removedCount: number; readonly report: readonly string[] } = {
                removedCount: 0,
                report: [],
              };
              onUpdateOs((prev) => {
                const res = runSafeSweepCleanup(prev);
                out = { removedCount: res.removedCount, report: res.report };
                return res.os;
              });
              playOrionSfx("download_done", os.soundEnabled);
              return out;
            }}
          />
        );
      case "app_terminal":
        return (
          <OrionTerminalApp
            os={os}
            currentDay={currentDay}
            currentGameMinute={currentGameMinute}
            onUpdateOs={(nextOs) => onUpdateOs(() => nextOs)}
          />
        );
    }
  };

  return (
    <div
      ref={desktopRef}
      className={`orion-desktop orion-skin--${os.osId} orion-wp--${os.wallpaperId}${
        launchingApp ? " orion-desktop--busy" : ""
      }`}
      onClick={() => {
        setStartMenuOpen(false);
        setContextMenu(null);
        setSelectedIconId(null);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        const rect = e.currentTarget.getBoundingClientRect();
        const x = Math.min(rect.width - 220, Math.max(6, e.clientX - rect.left));
        const y = Math.min(rect.height - 170, Math.max(6, e.clientY - rect.top));
        setContextMenu({ x, y });
      }}
    >
      {/* Subtle 2005 wallpaper light wave overlay */}
      <div className="orion-wallpaper-art" aria-hidden="true" />

      {/* Desktop Icons Grid (single-click selects, double-click launches) */}
      <div className="orion-icons" aria-label="Orion Desktop Icons">
        {desktopIcons.map((ico) => (
          <button
            key={ico.id}
            type="button"
            className={
              selectedIconId === ico.id
                ? "orion-desk-icon orion-desk-icon--selected"
                : "orion-desk-icon"
            }
            onClick={(e) => {
              e.stopPropagation();
              setSelectedIconId(ico.id);
              setStartMenuOpen(false);
              setContextMenu(null);
            }}
            onDoubleClick={(e) => {
              e.stopPropagation();
              ico.onOpen();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") ico.onOpen();
            }}
            title={ico.tooltip}
          >
            <span className={`orion-desk-icon__glyph ${ico.tone}`}>{ico.icon}</span>
            <span className="orion-desk-icon__label">{ico.label}</span>
          </button>
        ))}
      </div>

      {/* Hardware-Scaled App Launching / Paging Indicator */}
      {launchingApp && (
        <div
          className={
            perfProfile.isSwapping
              ? "orion-launch-pill orion-launch-pill--mem"
              : "orion-launch-pill"
          }
          role="status"
          aria-live="polite"
        >
          <Hourglass size={15} className="voyager-spin" />
          <div>
            <strong>{launchingApp.title}</strong>
            <small>{launchingApp.subtitle}</small>
          </div>
        </div>
      )}

      {/* 56k Dial-Up Handshake Dialog */}
      {dialupStep && (
        <div className="orion-dialup-modal" role="status" aria-live="polite">
          <div className="orion-dialup-modal__bar">
            <PhoneCall size={13} />
            <span>AlderNet 56k Dial-Up Connection</span>
          </div>
          <div className="orion-dialup-modal__body">
            <p>{dialupStep.label}</p>
            <div className="sys-meter">
              <div className="sys-meter__fill" style={{ width: `${dialupStep.pct}%` }} />
            </div>
            <small>Modem: {os.hardware.networkCard.name}</small>
          </div>
        </div>
      )}

      {/* Desktop Status Banner */}
      {desktopStatusBanner && (
        <div className="orion-toast" role="status">
          {desktopStatusBanner}
        </div>
      )}

      {/* Live Pulse Incoming Message Toast */}
      {pulse.lastNotification && (
        <div className="orion-pulse-toast">
          <span className="orion-pulse-toast__icon">
            <MessageCircle size={15} />
          </span>
          <div
            className="orion-pulse-toast__body"
            onClick={() => {
              onPulseSelectBuddy(pulse.lastNotification!.buddyHandle);
              openOrFocusApp("app_pulse");
              onDismissPulseToast();
            }}
          >
            <strong>{pulse.lastNotification.title}</strong>
            <span>{pulse.lastNotification.preview}</span>
          </div>
          <button type="button" onClick={onDismissPulseToast} aria-label="Dismiss notification">
            <X size={12} />
          </button>
        </div>
      )}

      {/* Multi-Window Layer */}
      {windows.map((win) => {
        if (win.minimized) return null;
        const isFocused = win.appId === focusedWindowId;
        return (
          <section
            key={win.appId}
            className={`orion-window${win.maximized ? " orion-window--maximized" : ""}${
              isFocused ? " orion-window--focused" : " orion-window--inactive"
            }`}
            style={
              win.maximized
                ? { zIndex: win.zIndex }
                : {
                    left: `${win.x}px`,
                    top: `${win.y}px`,
                    width: `${win.width}px`,
                    height: `${win.height}px`,
                    zIndex: win.zIndex,
                  }
            }
            onClick={(e) => e.stopPropagation()}
            onMouseDown={() => {
              if (!isFocused) {
                const zTarget = nextZ + 1;
                setNextZ(zTarget);
                setWindows((prev) =>
                  prev.map((w) =>
                    w.appId === win.appId ? { ...w, zIndex: zTarget } : w,
                  ),
                );
              }
            }}
          >
            <header
              className="orion-window__titlebar"
              onDoubleClick={() => toggleMaximize(win.appId)}
              onMouseDown={(e) => {
                if (win.maximized) return;
                if ((e.target as HTMLElement).closest("button")) return;
                dragRef.current = {
                  mode: "move",
                  appId: win.appId,
                  startX: e.clientX,
                  startY: e.clientY,
                  origX: win.x,
                  origY: win.y,
                  origW: win.width,
                  origH: win.height,
                };
              }}
            >
              <span className="orion-window__title">
                <span className="orion-window__title-icon">{renderWindowIcon(win.appId)}</span>
                <span>{win.title}</span>
              </span>
              <div className="orion-window__controls">
                <button
                  type="button"
                  onClick={() => toggleMinimize(win.appId)}
                  aria-label="Minimize"
                  title="Minimize"
                >
                  <Minus size={11} strokeWidth={2.6} />
                </button>
                <button
                  type="button"
                  onClick={() => toggleMaximize(win.appId)}
                  aria-label={win.maximized ? "Restore" : "Maximize"}
                  title={win.maximized ? "Restore" : "Maximize"}
                >
                  {win.maximized ? (
                    <Copy size={10} strokeWidth={2.2} />
                  ) : (
                    <Square size={10} strokeWidth={2.4} />
                  )}
                </button>
                <button
                  type="button"
                  className="orion-window__close"
                  onClick={() => closeWindow(win.appId)}
                  aria-label="Close"
                  title="Close"
                >
                  <X size={11} strokeWidth={2.6} />
                </button>
              </div>
            </header>
            <div className="orion-window__content">{renderWindowContent(win.appId)}</div>
            {!win.maximized && (
              <div
                className="orion-window__resizer"
                aria-hidden="true"
                onMouseDown={(e) => {
                  e.stopPropagation();
                  dragRef.current = {
                    mode: "resize",
                    appId: win.appId,
                    startX: e.clientX,
                    startY: e.clientY,
                    origX: win.x,
                    origY: win.y,
                    origW: win.width,
                    origH: win.height,
                  };
                }}
              />
            )}
          </section>
        );
      })}

      {/* Right-Click Contextual Desktop Menu */}
      {contextMenu && (
        <div
          className="orion-ctx"
          style={{ left: `${contextMenu.x}px`, top: `${contextMenu.y}px` }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => {
              setExplorerFolder("C:/Downloads");
              openOrFocusApp("app_explorer");
            }}
          >
            <Folder size={13} /> <span>Open C:\Downloads</span>
          </button>
          <button type="button" onClick={() => openOrFocusApp("app_terminal")}>
            <Terminal size={13} /> <span>Open Orion Terminal</span>
          </button>
          <button type="button" onClick={() => openOrFocusApp("app_sysmonitor")}>
            <Cpu size={13} /> <span>System &amp; Hardware Monitor</span>
          </button>
          <hr />
          <button type="button" onClick={() => openOrFocusApp("app_controlpanel")}>
            <Settings size={13} /> <span>Desktop Wallpaper &amp; Settings</span>
          </button>
        </div>
      )}

      {/* Classic 2-Column 2005 Start Menu */}
      {startMenuOpen && (
        <div className="orion-startmenu" onClick={(e) => e.stopPropagation()}>
          <div className="orion-startmenu__head">
            <span className="orion-startmenu__avatar">
              {os.ownership === "public" ? "LB" : "206"}
            </span>
            <div>
              <strong>{osProfile.displayName}</strong>
              <span>{os.displayName} · {computeTotalRamMb(os.hardware)} MB RAM</span>
            </div>
          </div>
          <div className="orion-startmenu__cols">
            <div className="orion-startmenu__left">
              <button type="button" onClick={() => openOrFocusApp("app_voyager")}>
                <span className="orion-sm-ico orion-ico--voyager"><Globe size={13} /></span>
                <span><strong>Voyager Browser</strong><small>2005 Web &amp; Directory</small></span>
              </button>
              <button type="button" onClick={() => openOrFocusApp("app_pulse")}>
                <span className="orion-sm-ico orion-ico--pulse"><MessageCircle size={13} /></span>
                <span><strong>Pulse Messenger</strong><small>Online Chat &amp; Buddies</small></span>
              </button>
              <button type="button" onClick={() => openOrFocusApp("app_mailbox")}>
                <span className="orion-sm-ico orion-ico--mailbox"><Mail size={13} /></span>
                <span><strong>Orion Mailbox</strong><small>Student Email Inbox</small></span>
              </button>
              <button type="button" onClick={() => openOrFocusApp("app_flashfetch")}>
                <span className="orion-sm-ico orion-ico--flashfetch"><Download size={13} /></span>
                <span><strong>FlashFetch 3.1</strong><small>Download Queue</small></span>
              </button>
              <button type="button" onClick={() => openOrFocusApp("app_zipmate")}>
                <span className="orion-sm-ico orion-ico--zipmate"><FileArchive size={13} /></span>
                <span><strong>ZipMate 4.0</strong><small>Extract .ZIP Archives</small></span>
              </button>
              {os.installed.soft_retroamp && (
                <button type="button" onClick={() => openOrFocusApp("app_retroamp")}>
                  <span className="orion-sm-ico orion-ico--retroamp"><Music size={13} /></span>
                  <span><strong>RetroAmp 2.3</strong><small>Music &amp; CD-R Player</small></span>
                </button>
              )}
              <button type="button" onClick={() => openOrFocusApp("app_photobox")}>
                <span className="orion-sm-ico orion-ico--photobox"><Camera size={13} /></span>
                <span><strong>PhotoBox Studio</strong><small>35mm Film Viewer</small></span>
              </button>
              {os.installed.soft_weatherbuddy && (
                <button type="button" onClick={() => openOrFocusApp("app_weatherbuddy")}>
                  <span className="orion-sm-ico orion-ico--weather"><CloudRain size={13} /></span>
                  <span><strong>WeatherBuddy</strong><small>Alderbrook Forecast</small></span>
                </button>
              )}
              {os.installed.soft_safesweep && (
                <button type="button" onClick={() => openOrFocusApp("app_safesweep")}>
                  <span className="orion-sm-ico orion-ico--safesweep"><ShieldCheck size={13} /></span>
                  <span><strong>SafeSweep 2.1</strong><small>Toolbar &amp; Adware Cleaner</small></span>
                </button>
              )}
              <button type="button" onClick={() => openOrFocusApp("app_terminal")}>
                <span className="orion-sm-ico orion-ico--terminal"><Terminal size={13} /></span>
                <span><strong>Orion Terminal</strong><small>Command Prompt</small></span>
              </button>
            </div>

            <div className="orion-startmenu__right">
              <button
                type="button"
                onClick={() => {
                  setExplorerFolder("C:");
                  openOrFocusApp("app_explorer");
                }}
              >
                <HardDrive size={13} /> <span>My Computer (C:)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setExplorerFolder("C:/Downloads");
                  openOrFocusApp("app_explorer");
                }}
              >
                <Download size={13} /> <span>Downloads</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setExplorerFolder("C:/Documents");
                  openOrFocusApp("app_explorer");
                }}
              >
                <Folder size={13} /> <span>Documents</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setExplorerFolder("C:/Music");
                  openOrFocusApp("app_explorer");
                }}
              >
                <Music size={13} /> <span>Music</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setExplorerFolder("C:/Pictures");
                  openOrFocusApp("app_explorer");
                }}
              >
                <Camera size={13} /> <span>Pictures</span>
              </button>
              <hr />
              <button type="button" onClick={() => openOrFocusApp("app_sysmonitor")}>
                <Cpu size={13} /> <span>System Monitor</span>
              </button>
              <button type="button" onClick={() => openOrFocusApp("app_addremove")}>
                <Package size={13} /> <span>Add / Remove</span>
              </button>
              <button type="button" onClick={() => openOrFocusApp("app_controlpanel")}>
                <Settings size={13} /> <span>Control Panel</span>
              </button>
              <button type="button" onClick={() => openOrFocusApp("app_os_setup")}>
                <Disc size={13} /> <span>OS CD Setup</span>
              </button>
            </div>
          </div>
          <div className="orion-startmenu__footer">
            <button type="button" onClick={handleReboot}>
              <RefreshCw size={12} /> <span>Reboot</span>
            </button>
            {os.ownership === "personal" && (
              <button type="button" className="orion-sm-shutdown" onClick={handleShutDown}>
                <Power size={12} /> <span>Shut Down</span>
              </button>
            )}
            <button type="button" onClick={onExitDesktop}>
              <span>Step Away</span>
            </button>
          </div>
        </div>
      )}

      {/* Orion Taskbar & System Tray */}
      <footer className="orion-taskbar" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className={startMenuOpen ? "orion-startbtn orion-startbtn--active" : "orion-startbtn"}
          onClick={() => setStartMenuOpen((prev) => !prev)}
        >
          <span className="orion-startbtn__orb" aria-hidden="true" />
          <span>Orion</span>
        </button>

        <div className="orion-taskbar__wins">
          {windows.map((win) => {
            const active = !win.minimized && win.appId === focusedWindowId;
            return (
              <button
                key={win.appId}
                type="button"
                className={active ? "orion-taskbtn orion-taskbtn--active" : "orion-taskbtn"}
                onClick={() =>
                  win.minimized || !active ? openOrFocusApp(win.appId) : toggleMinimize(win.appId)
                }
              >
                <span className="orion-taskbtn__icon">{renderWindowIcon(win.appId)}</span>
                <span className="orion-taskbtn__label">{win.title}</span>
              </button>
            );
          })}
        </div>

        <div className="orion-tray">
          {isHddBusy && (
            <span
              className="orion-tray__hdd"
              title={`Disk Active (${os.hardware.storage.rpm} RPM)`}
              aria-label="Hard Drive Busy"
            />
          )}
          {perfProfile.ramStats.statusLabel !== "Smooth" && (
            <button
              type="button"
              className="orion-tray__btn orion-tray__btn--ramwarn orion-num"
              onClick={() => openOrFocusApp("app_sysmonitor")}
              title={`Memory ${perfProfile.ramStats.statusLabel}: ${perfProfile.ramStats.totalUsedMb}/${perfProfile.ramStats.totalRamMb} MB — Click for System Monitor`}
            >
              <AlertTriangle size={11} />
              <span>
                {perfProfile.ramStats.statusLabel === "Heavy Swapping" ? "RAM Low" : "RAM Busy"}
              </span>
            </button>
          )}
          {activeDownloadCount > 0 && (
            <button
              type="button"
              className="orion-tray__btn orion-tray__btn--dl orion-num"
              onClick={() => openOrFocusApp("app_flashfetch")}
              title={`${activeDownloadCount} active download(s) — ${activeDownloadPct}%`}
            >
              <Download size={12} />
              <span>{activeDownloadPct}%</span>
            </button>
          )}
          <button
            type="button"
            className="orion-tray__btn"
            onClick={() => openOrFocusApp("app_pulse")}
            title="Pulse Messenger"
          >
            <MessageCircle size={12} />
            {pulseUnread > 0 && <span className="orion-tray__badge">{pulseUnread}</span>}
          </button>
          <button
            type="button"
            className="orion-tray__btn"
            onClick={handleToggleNetwork}
            title={
              os.networkConnected
                ? `Connected (${os.hardware.networkCard.speedLabel} · ${perfProfile.effectiveKbps} KB/s) — Click to disconnect`
                : "Offline — Click to dial / connect"
            }
          >
            {os.networkConnected ? <Wifi size={12} /> : <WifiOff size={12} />}
            <span>{os.networkConnected ? os.hardware.networkCard.speedLabel : "Offline"}</span>
          </button>
          <button
            type="button"
            className="orion-tray__btn"
            onClick={() => onUpdateOs((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))}
            title={os.soundEnabled ? "Mute OS Sound" : "Unmute OS Sound"}
          >
            {os.soundEnabled ? <Volume2 size={12} /> : <VolumeX size={12} />}
          </button>
          <span className="orion-tray__clock orion-num">
            D{currentDay} · {formattedTime}
          </span>
        </div>
      </footer>
    </div>
  );
}
