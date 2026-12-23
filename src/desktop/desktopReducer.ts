import {
  buildOfflineBuddyReply,
  createInitialEmailState,
  createInitialMessengerState,
  type InWorldEmail,
  type MessengerMessage,
  type MessengerPresence,
} from "./comms";
import type {
  DesktopAppId,
  DesktopFileNode,
  DesktopHardwareSpec,
  DesktopIconEntry,
  DesktopState,
  DesktopWindow,
} from "./contracts";
import { DEFAULT_BROWSER_HOME_URL, resolveInWorldUrl } from "./webCatalog";

export const DESKTOP_ROOT_FOLDER_ID = "folder_root";
export const DESKTOP_DOCUMENTS_FOLDER_ID = "folder_documents";
export const DESKTOP_SCHOOLWORK_FOLDER_ID = "folder_schoolwork";

export const DEFAULT_DESKTOP_HARDWARE: DesktopHardwareSpec = {
  machineLabel: "Home Desk PC (2005)",
  cpuLabel: "1.8 GHz Single-Core",
  ramMb: 512,
  maxOpenWindows: 6,
  diskQuotaBytes: 64 * 1024,
};

export const INITIAL_DESKTOP_ICONS: readonly DesktopIconEntry[] = [
  {
    iconId: "icon_my_files",
    label: "My Files",
    targetKind: "app",
    targetId: "app_file_explorer",
  },
  {
    iconId: "icon_notepad",
    label: "Notepad",
    targetKind: "app",
    targetId: "app_notepad",
  },
  {
    iconId: "icon_browser",
    label: "Web Browser",
    targetKind: "app",
    targetId: "app_browser",
  },
  {
    iconId: "icon_messenger",
    label: "Away Messenger",
    targetKind: "app",
    targetId: "app_messenger",
  },
  {
    iconId: "icon_email",
    label: "Mail",
    targetKind: "app",
    targetId: "app_email",
  },
  {
    iconId: "icon_system_info",
    label: "System Info",
    targetKind: "app",
    targetId: "app_system_info",
  },
  {
    iconId: "icon_readme",
    label: "readme.txt",
    targetKind: "file",
    targetId: "file_readme_txt",
  },
];

function computeByteSize(text: string): number {
  return text.length;
}

export function createInitialDesktopFiles(): readonly DesktopFileNode[] {
  const readmeContent =
    "Senior Year Desktop Notes (2005)\n\nDouble-click icons or local files to open them.\nSingle-click selects an item without launching it.\nInside the Web Browser, links open with a single click.";
  const studyNotesContent =
    "Study Checklist\n- Review algebra and literature notes before Midterm (Day 14).\n- Major Exam falls on Day 28.";
  const shiftNotesContent =
    "Part-Time Schedule\n- Corner Mart shifts run afternoons and evenings.\n- School Library Aide shifts run weekdays after class.";

  return [
    {
      fileId: DESKTOP_ROOT_FOLDER_ID,
      parentId: null,
      name: "Local Disk",
      kind: "folder",
      sizeBytes: 0,
      modifiedDay: 1,
      readOnly: true,
    },
    {
      fileId: DESKTOP_DOCUMENTS_FOLDER_ID,
      parentId: DESKTOP_ROOT_FOLDER_ID,
      name: "Documents",
      kind: "folder",
      sizeBytes: 0,
      modifiedDay: 1,
    },
    {
      fileId: DESKTOP_SCHOOLWORK_FOLDER_ID,
      parentId: DESKTOP_DOCUMENTS_FOLDER_ID,
      name: "Schoolwork",
      kind: "folder",
      sizeBytes: 0,
      modifiedDay: 1,
    },
    {
      fileId: "file_readme_txt",
      parentId: DESKTOP_ROOT_FOLDER_ID,
      name: "readme.txt",
      kind: "text_file",
      sizeBytes: computeByteSize(readmeContent),
      content: readmeContent,
      modifiedDay: 1,
      readOnly: true,
    },
    {
      fileId: "file_study_notes_txt",
      parentId: DESKTOP_SCHOOLWORK_FOLDER_ID,
      name: "study_notes.txt",
      kind: "text_file",
      sizeBytes: computeByteSize(studyNotesContent),
      content: studyNotesContent,
      modifiedDay: 1,
    },
    {
      fileId: "file_shift_notes_txt",
      parentId: DESKTOP_DOCUMENTS_FOLDER_ID,
      name: "shift_notes.txt",
      kind: "text_file",
      sizeBytes: computeByteSize(shiftNotesContent),
      content: shiftNotesContent,
      modifiedDay: 1,
    },
  ];
}

export function createInitialDesktopState(
  power: DesktopState["power"] = "on",
): DesktopState {
  return {
    power,
    hardware: DEFAULT_DESKTOP_HARDWARE,
    icons: INITIAL_DESKTOP_ICONS,
    files: createInitialDesktopFiles(),
    windows: [],
    activeWindowId: null,
    selectedIconId: null,
    selectedFileId: null,
    nextWindowSeq: 1,
    nextFileSeq: 1,
    browser: {
      currentUrl: DEFAULT_BROWSER_HOME_URL,
      history: [DEFAULT_BROWSER_HOME_URL],
      historyIndex: 0,
    },
    messenger: createInitialMessengerState(),
    email: createInitialEmailState(),
    statusMessage: null,
  };
}

export function getUsedDiskBytes(files: readonly DesktopFileNode[]): number {
  return files.reduce((sum, node) => sum + node.sizeBytes, 0);
}

export function listFolderChildren(
  files: readonly DesktopFileNode[],
  folderId: string,
): readonly DesktopFileNode[] {
  return files
    .filter((node) => node.parentId === folderId)
    .sort((a, b) => {
      if (a.kind !== b.kind) {
        return a.kind === "folder" ? -1 : 1;
      }
      return a.name.localeCompare(b.name);
    });
}

function getNextZIndex(windows: readonly DesktopWindow[]): number {
  return windows.reduce((max, win) => Math.max(max, win.zIndex), 0) + 1;
}

function getAppDefaultTitle(appId: DesktopAppId): string {
  switch (appId) {
    case "app_file_explorer":
      return "My Files";
    case "app_notepad":
      return "Notepad";
    case "app_system_info":
      return "System Info";
    case "app_browser":
      return "Web Browser";
    case "app_messenger":
      return "Away Messenger";
    case "app_email":
      return "Mail";
  }
}

export function bootDesktop(state: DesktopState): DesktopState {
  if (state.power === "on") {
    return state;
  }

  return {
    ...state,
    power: "on",
    statusMessage: "Desktop booted.",
  };
}

export function shutdownDesktop(state: DesktopState): DesktopState {
  if (state.power === "off") {
    return state;
  }

  return {
    ...state,
    power: "off",
    windows: [],
    activeWindowId: null,
    selectedIconId: null,
    selectedFileId: null,
    statusMessage: "Desktop shut down.",
  };
}

export function selectDesktopIcon(
  state: DesktopState,
  iconId: string | null,
): DesktopState {
  if (state.power !== "on") {
    return state;
  }

  return {
    ...state,
    selectedIconId: iconId,
    statusMessage: null,
  };
}

export function selectLocalFile(
  state: DesktopState,
  fileId: string | null,
): DesktopState {
  if (state.power !== "on") {
    return state;
  }

  return {
    ...state,
    selectedFileId: fileId,
    statusMessage: null,
  };
}

export function focusWindow(
  state: DesktopState,
  windowId: string,
): DesktopState {
  if (state.power !== "on") {
    return state;
  }

  const target = state.windows.find((win) => win.windowId === windowId);
  if (!target) {
    return state;
  }

  const nextZ = getNextZIndex(state.windows);
  return {
    ...state,
    windows: state.windows.map((win) =>
      win.windowId === windowId
        ? { ...win, minimized: false, zIndex: nextZ }
        : win,
    ),
    activeWindowId: windowId,
    statusMessage: null,
  };
}

export function minimizeWindow(
  state: DesktopState,
  windowId: string,
): DesktopState {
  if (state.power !== "on") {
    return state;
  }

  const nextWindows = state.windows.map((win) =>
    win.windowId === windowId ? { ...win, minimized: true } : win,
  );
  const topVisible = [...nextWindows]
    .filter((win) => !win.minimized)
    .sort((a, b) => b.zIndex - a.zIndex)[0];

  return {
    ...state,
    windows: nextWindows,
    activeWindowId: topVisible ? topVisible.windowId : null,
  };
}

export function closeWindow(
  state: DesktopState,
  windowId: string,
): DesktopState {
  if (state.power !== "on") {
    return state;
  }

  const nextWindows = state.windows.filter((win) => win.windowId !== windowId);
  const topVisible = [...nextWindows]
    .filter((win) => !win.minimized)
    .sort((a, b) => b.zIndex - a.zIndex)[0];

  return {
    ...state,
    windows: nextWindows,
    activeWindowId: topVisible ? topVisible.windowId : null,
  };
}

export function openDesktopApp(
  state: DesktopState,
  appId: DesktopAppId,
  options: { readonly fileId?: string; readonly folderId?: string } = {},
): DesktopState {
  if (state.power !== "on") {
    return {
      ...state,
      statusMessage: "Power on the desktop first.",
    };
  }

  const targetFileId = options.fileId ?? null;
  const targetFolderId =
    options.folderId ??
    (appId === "app_file_explorer" ? DESKTOP_ROOT_FOLDER_ID : null);

  const existing = state.windows.find(
    (win) => win.appId === appId && win.fileId === targetFileId,
  );
  if (existing) {
    return focusWindow(state, existing.windowId);
  }

  if (state.windows.length >= state.hardware.maxOpenWindows) {
    return {
      ...state,
      statusMessage: `Memory limit reached (${state.hardware.ramMb} MB RAM, max ${state.hardware.maxOpenWindows} open windows). Close a window first.`,
    };
  }

  const fileNode = targetFileId
    ? state.files.find((file) => file.fileId === targetFileId)
    : undefined;
  const title = fileNode
    ? `${fileNode.name} - Notepad`
    : getAppDefaultTitle(appId);
  const windowId = `win_${state.nextWindowSeq}`;
  const nextWindow: DesktopWindow = {
    windowId,
    appId,
    title,
    zIndex: getNextZIndex(state.windows),
    minimized: false,
    fileId: targetFileId,
    folderId: targetFolderId,
  };

  return {
    ...state,
    windows: [...state.windows, nextWindow],
    activeWindowId: windowId,
    nextWindowSeq: state.nextWindowSeq + 1,
    statusMessage: null,
  };
}

export function navigateExplorerFolder(
  state: DesktopState,
  windowId: string,
  folderId: string,
): DesktopState {
  const folder = state.files.find(
    (node) => node.fileId === folderId && node.kind === "folder",
  );
  if (!folder) {
    return state;
  }

  return {
    ...state,
    windows: state.windows.map((win) =>
      win.windowId === windowId ? { ...win, folderId: folder.fileId } : win,
    ),
    selectedFileId: null,
  };
}

export function openLocalFileDoubleClick(
  state: DesktopState,
  fileId: string,
  explorerWindowId?: string,
): DesktopState {
  if (state.power !== "on") {
    return state;
  }

  const file = state.files.find((node) => node.fileId === fileId);
  if (!file) {
    return state;
  }

  if (file.kind === "folder") {
    if (explorerWindowId) {
      return navigateExplorerFolder(state, explorerWindowId, file.fileId);
    }
    return openDesktopApp(state, "app_file_explorer", {
      folderId: file.fileId,
    });
  }

  return openDesktopApp(state, "app_notepad", { fileId: file.fileId });
}

export function activateDesktopIconDoubleClick(
  state: DesktopState,
  iconId: string,
): DesktopState {
  if (state.power !== "on") {
    return state;
  }

  const icon = state.icons.find((entry) => entry.iconId === iconId);
  if (!icon) {
    return state;
  }

  if (icon.targetKind === "app") {
    return openDesktopApp(state, icon.targetId as DesktopAppId);
  }

  return openLocalFileDoubleClick(state, icon.targetId);
}

export function saveTextFile(
  state: DesktopState,
  fileId: string,
  nextContent: string,
  currentDay: number,
): DesktopState {
  const target = state.files.find((node) => node.fileId === fileId);
  if (!target || target.kind !== "text_file") {
    return state;
  }

  if (target.readOnly) {
    return {
      ...state,
      statusMessage: `${target.name} is read-only.`,
    };
  }

  const nextBytes = computeByteSize(nextContent);
  const currentUsed = getUsedDiskBytes(state.files);
  const projectedUsed = currentUsed - target.sizeBytes + nextBytes;

  if (projectedUsed > state.hardware.diskQuotaBytes) {
    return {
      ...state,
      statusMessage: "Not enough free disk space to save this file.",
    };
  }

  return {
    ...state,
    files: state.files.map((node) =>
      node.fileId === fileId
        ? {
            ...node,
            content: nextContent,
            sizeBytes: nextBytes,
            modifiedDay: currentDay,
          }
        : node,
    ),
    statusMessage: `Saved ${target.name}.`,
  };
}

export function createTextFile(
  state: DesktopState,
  parentId: string,
  rawName: string,
  content: string,
  currentDay: number,
): DesktopState {
  const trimmed = rawName.trim();
  if (trimmed.length === 0 || trimmed.includes(":")) {
    return {
      ...state,
      statusMessage: "Filename must be non-empty and cannot contain colons.",
    };
  }

  const parent = state.files.find(
    (node) => node.fileId === parentId && node.kind === "folder",
  );
  if (!parent) {
    return state;
  }

  const finalName = trimmed.endsWith(".txt") ? trimmed : `${trimmed}.txt`;
  const nextBytes = computeByteSize(content);
  if (getUsedDiskBytes(state.files) + nextBytes > state.hardware.diskQuotaBytes) {
    return {
      ...state,
      statusMessage: "Not enough free disk space to create this file.",
    };
  }

  const fileId = `file_user_${state.nextFileSeq}`;
  const created: DesktopFileNode = {
    fileId,
    parentId,
    name: finalName,
    kind: "text_file",
    sizeBytes: nextBytes,
    content,
    modifiedDay: currentDay,
  };

  return {
    ...state,
    files: [...state.files, created],
    nextFileSeq: state.nextFileSeq + 1,
    selectedFileId: fileId,
    statusMessage: `Created ${finalName}.`,
  };
}

export function navigateBrowserSingleClick(
  state: DesktopState,
  rawUrl: string,
): DesktopState {
  if (state.power !== "on") {
    return state;
  }

  const resolved = resolveInWorldUrl(rawUrl);
  const nextUrl = resolved.page.url;
  const truncatedHistory = state.browser.history.slice(
    0,
    state.browser.historyIndex + 1,
  );
  const nextHistory =
    truncatedHistory[truncatedHistory.length - 1] === nextUrl
      ? truncatedHistory
      : [...truncatedHistory, nextUrl];

  return {
    ...state,
    browser: {
      currentUrl: nextUrl,
      history: nextHistory,
      historyIndex: nextHistory.length - 1,
    },
    statusMessage: resolved.blockedExternal
      ? "External URL blocked by offline in-world browser."
      : null,
  };
}

export function browserGoBack(state: DesktopState): DesktopState {
  if (state.power !== "on" || state.browser.historyIndex <= 0) {
    return state;
  }

  const nextIndex = state.browser.historyIndex - 1;
  const targetUrl =
    state.browser.history[nextIndex] ?? DEFAULT_BROWSER_HOME_URL;

  return {
    ...state,
    browser: {
      ...state.browser,
      currentUrl: targetUrl,
      historyIndex: nextIndex,
    },
  };
}

export function browserGoForward(state: DesktopState): DesktopState {
  if (
    state.power !== "on" ||
    state.browser.historyIndex >= state.browser.history.length - 1
  ) {
    return state;
  }

  const nextIndex = state.browser.historyIndex + 1;
  const targetUrl =
    state.browser.history[nextIndex] ?? DEFAULT_BROWSER_HOME_URL;

  return {
    ...state,
    browser: {
      ...state.browser,
      currentUrl: targetUrl,
      historyIndex: nextIndex,
    },
  };
}

export function setMessengerPresence(
  state: DesktopState,
  presence: MessengerPresence,
): DesktopState {
  if (state.power !== "on") {
    return state;
  }

  return {
    ...state,
    messenger: {
      ...state.messenger,
      presence,
    },
    statusMessage: `Messenger status set to ${presence}.`,
  };
}

export function setAwayMessage(
  state: DesktopState,
  awayMessage: string,
): DesktopState {
  if (state.power !== "on") {
    return state;
  }

  return {
    ...state,
    messenger: {
      ...state.messenger,
      awayMessage: awayMessage.trim(),
    },
    statusMessage: "Updated away message.",
  };
}

export function selectMessengerThread(
  state: DesktopState,
  threadId: string,
): DesktopState {
  if (
    state.power !== "on" ||
    !state.messenger.threads.some((t) => t.threadId === threadId)
  ) {
    return state;
  }

  return {
    ...state,
    messenger: {
      ...state.messenger,
      activeThreadId: threadId,
    },
  };
}

export function sendMessengerMessage(
  state: DesktopState,
  rawText: string,
  dayNumber: number,
  timeLabel: string,
): DesktopState {
  if (state.power !== "on") {
    return state;
  }

  const text = rawText.trim();
  if (text.length === 0) {
    return state;
  }

  const activeThread = state.messenger.threads.find(
    (t) => t.threadId === state.messenger.activeThreadId,
  );
  if (!activeThread) {
    return state;
  }

  const seq = state.messenger.nextMessageSeq;
  const outgoing: MessengerMessage = {
    messageId: `msg_player_${seq}`,
    senderKind: "player",
    senderLabel: "You",
    text,
    dayNumber,
    timeLabel,
  };
  const reply: MessengerMessage = {
    messageId: `msg_buddy_${seq}`,
    senderKind: "buddy",
    senderLabel: activeThread.buddyLabel,
    text: buildOfflineBuddyReply(
      activeThread.buddyId,
      text,
      state.messenger.presence,
      state.messenger.awayMessage,
    ),
    dayNumber,
    timeLabel,
  };

  return {
    ...state,
    messenger: {
      ...state.messenger,
      nextMessageSeq: seq + 1,
      threads: state.messenger.threads.map((thread) =>
        thread.threadId === activeThread.threadId
          ? { ...thread, messages: [...thread.messages, outgoing, reply] }
          : thread,
      ),
    },
    statusMessage: null,
  };
}

export function selectEmail(
  state: DesktopState,
  emailId: string,
): DesktopState {
  if (
    state.power !== "on" ||
    !state.email.messages.some((msg) => msg.emailId === emailId)
  ) {
    return state;
  }

  return {
    ...state,
    email: {
      ...state.email,
      selectedEmailId: emailId,
      messages: state.email.messages.map((msg) =>
        msg.emailId === emailId ? { ...msg, read: true } : msg,
      ),
    },
  };
}

export function sendEmailMessage(
  state: DesktopState,
  toLabel: string,
  subject: string,
  body: string,
  dayNumber: number,
): DesktopState {
  if (state.power !== "on") {
    return state;
  }

  const cleanTo = toLabel.trim();
  const cleanSubject = subject.trim();
  const cleanBody = body.trim();
  if (cleanTo.length === 0 || cleanSubject.length === 0) {
    return {
      ...state,
      statusMessage: "Email recipient and subject are required.",
    };
  }

  const seq = state.email.nextEmailSeq;
  const created: InWorldEmail = {
    emailId: `email_sent_${seq}`,
    folder: "sent",
    fromLabel: "Student",
    toLabel: cleanTo,
    subject: cleanSubject,
    body: cleanBody,
    dayNumber,
    read: true,
  };

  return {
    ...state,
    email: {
      messages: [created, ...state.email.messages],
      selectedEmailId: created.emailId,
      nextEmailSeq: seq + 1,
    },
    statusMessage: `Sent email to ${cleanTo}.`,
  };
}
