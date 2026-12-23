import type { EmailClientState, MessengerState } from "./comms";

export type DesktopPowerState = "off" | "on";

export type DesktopAppId =
  | "app_file_explorer"
  | "app_notepad"
  | "app_system_info"
  | "app_browser"
  | "app_messenger"
  | "app_email";

export type DesktopFileKind = "folder" | "text_file";

export interface DesktopFileNode {
  readonly fileId: string;
  readonly parentId: string | null;
  readonly name: string;
  readonly kind: DesktopFileKind;
  readonly sizeBytes: number;
  readonly content?: string;
  readonly modifiedDay: number;
  readonly readOnly?: boolean;
}

export interface DesktopIconEntry {
  readonly iconId: string;
  readonly label: string;
  readonly targetKind: "app" | "file";
  readonly targetId: string;
}

export interface DesktopWindow {
  readonly windowId: string;
  readonly appId: DesktopAppId;
  readonly title: string;
  readonly zIndex: number;
  readonly minimized: boolean;
  readonly fileId: string | null;
  readonly folderId: string | null;
}

export interface DesktopHardwareSpec {
  readonly machineLabel: string;
  readonly cpuLabel: string;
  readonly ramMb: number;
  readonly maxOpenWindows: number;
  readonly diskQuotaBytes: number;
}

export interface DesktopBrowserState {
  readonly currentUrl: string;
  readonly history: readonly string[];
  readonly historyIndex: number;
}

export interface DesktopState {
  readonly power: DesktopPowerState;
  readonly hardware: DesktopHardwareSpec;
  readonly icons: readonly DesktopIconEntry[];
  readonly files: readonly DesktopFileNode[];
  readonly windows: readonly DesktopWindow[];
  readonly activeWindowId: string | null;
  readonly selectedIconId: string | null;
  readonly selectedFileId: string | null;
  readonly nextWindowSeq: number;
  readonly nextFileSeq: number;
  readonly browser: DesktopBrowserState;
  readonly messenger: MessengerState;
  readonly email: EmailClientState;
  readonly statusMessage: string | null;
}
