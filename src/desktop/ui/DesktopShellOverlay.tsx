import { useState, type MouseEvent } from "react";

import { generateBuddyReply } from "../../app/gameFlow";
import { getOsProfile } from "../../computer/osGenerations";
import {
  INITIAL_SOFTWARE_CATALOG,
  checkSoftwareCompatibility,
  computeTerminalResourceSnapshot,
  type ComputerTerminal,
} from "../../computer/pcSimulator";
import {
  CONNECTION_TIERS,
  type ProgressivePageLoadState,
} from "../../computer/progressiveInternet";
import type { MessengerPresence } from "../comms";
import type { DesktopAppId, DesktopState, DesktopWindow } from "../contracts";
import {
  DESKTOP_ROOT_FOLDER_ID,
  activateDesktopIconDoubleClick,
  bootDesktop,
  browserGoBack,
  browserGoForward,
  closeWindow,
  createTextFile,
  focusWindow,
  getUsedDiskBytes,
  listFolderChildren,
  minimizeWindow,
  navigateBrowserSingleClick,
  navigateExplorerFolder,
  openDesktopApp,
  openLocalFileDoubleClick,
  saveTextFile,
  selectDesktopIcon,
  selectEmail,
  selectLocalFile,
  selectMessengerThread,
  sendEmailMessage,
  sendMessengerMessage,
  setAwayMessage,
  setMessengerPresence,
  shutdownDesktop,
} from "../desktopReducer";
import { DEFAULT_BROWSER_HOME_URL, resolveInWorldUrl } from "../webCatalog";

export interface DesktopShellOverlayProps {
  readonly state: DesktopState;
  readonly formattedTime: string;
  readonly currentDay: number;
  readonly onStateChange: (next: DesktopState) => void;
  readonly onExitDesktop: () => void;
  readonly terminal?: ComputerTerminal;
  readonly isNetworkConnected?: boolean;
  readonly activePageLoad?: ProgressivePageLoadState | null;
  readonly fleetNotice?: string | null;
  readonly onToggleNetwork?: () => void;
  readonly onLoginAccount?: (handle: string) => void;
  readonly onLogoutAccount?: () => void;
  readonly onInstallSoftware?: (softwareId: string) => void;
  readonly onLaunchSoftware?: (softwareId: string) => void;
  readonly onStopProcess?: (processId: string) => void;
  readonly onQueueDownload?: (softwareId: string) => void;
  readonly onNavigateUrl?: (url: string) => void;
  readonly weatherLabel?: string;
  readonly currentHour?: number;
  readonly studentRank?: number | null;
}

const PRESENCE_OPTIONS: readonly MessengerPresence[] = [
  "online",
  "away",
  "invisible",
];

const START_MENU_APPS: readonly {
  readonly appId: DesktopAppId;
  readonly label: string;
  readonly badge: string;
}[] = [
  { appId: "app_file_explorer", label: "My Documents", badge: "DIR" },
  { appId: "app_browser", label: "Web Browser", badge: "WEB" },
  { appId: "app_messenger", label: "Away Messenger", badge: "IM" },
  { appId: "app_email", label: "Hometown Mail", badge: "MAIL" },
  { appId: "app_notepad", label: "Notepad", badge: "TXT" },
  { appId: "app_system_info", label: "System Monitor", badge: "SYS" },
];

function getIconBadge(iconId: string, label: string): { readonly label: string; readonly tone: string } {
  const key = `${iconId} ${label}`.toLowerCase();
  if (key.includes("browser") || key.includes("web")) return { label: "WEB", tone: "blue" };
  if (key.includes("messenger") || key.includes("chat")) return { label: "IM", tone: "amber" };
  if (key.includes("email") || key.includes("mail")) return { label: "MAIL", tone: "teal" };
  if (key.includes("notepad") || key.includes(".txt") || key.includes("readme")) return { label: "TXT", tone: "paper" };
  if (key.includes("system")) return { label: "SYS", tone: "slate" };
  return { label: "DIR", tone: "gold" };
}

export function DesktopShellOverlay({
  state,
  formattedTime,
  currentDay,
  onStateChange,
  onExitDesktop,
  terminal,
  isNetworkConnected = true,
  activePageLoad = null,
  fleetNotice = null,
  onToggleNetwork,
  onLoginAccount,
  onLogoutAccount,
  onInstallSoftware,
  onLaunchSoftware,
  onStopProcess,
  onQueueDownload,
  onNavigateUrl,
  weatherLabel = "Crisp Autumn",
  currentHour = 9,
  studentRank = null,
}: DesktopShellOverlayProps) {
  const [contextIconId, setContextIconId] = useState<string | null>(null);
  const [startMenuOpen, setStartMenuOpen] = useState(false);
  const [draftNoteName, setDraftNoteName] = useState("");
  const [draftBuffers, setDraftBuffers] = useState<Record<string, string>>({});
  const [urlInput, setUrlInput] = useState(state.browser.currentUrl);
  const [chatDraft, setChatDraft] = useState("");
  const [awayDraft, setAwayDraft] = useState(state.messenger.awayMessage);
  const [emailTo, setEmailTo] = useState("Classmate (Study Partner)");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [loginHandleDraft, setLoginHandleDraft] = useState("senior_2005");

  const handleSendChat = (): void => {
    const trimmed = chatDraft.trim();
    if (!trimmed) {
      return;
    }
    const baseNext = sendMessengerMessage(state, trimmed, currentDay, formattedTime);
    const activeThread = baseNext.messenger.threads.find(
      (t) => t.threadId === baseNext.messenger.activeThreadId,
    );
    if (!activeThread || activeThread.messages.length === 0) {
      onStateChange(baseNext);
      setChatDraft("");
      return;
    }
    const liveReply = generateBuddyReply({
      buddyLabel: activeThread.buddyLabel,
      playerMessage: trimmed,
      awayMessage: baseNext.messenger.awayMessage,
      weatherLabel,
      hour: currentHour,
      studentRank,
    });
    const nextThreads = baseNext.messenger.threads.map((thread) => {
      if (thread.threadId !== activeThread.threadId) {
        return thread;
      }
      const lastIndex = thread.messages.length - 1;
      const lastMsg = thread.messages[lastIndex];
      if (!lastMsg || lastMsg.senderKind !== "buddy") {
        return thread;
      }
      return {
        ...thread,
        messages: [
          ...thread.messages.slice(0, lastIndex),
          { ...lastMsg, text: liveReply },
        ],
      };
    });
    onStateChange({
      ...baseNext,
      messenger: {
        ...baseNext.messenger,
        threads: nextThreads,
      },
    });
    setChatDraft("");
  };

  const visibleWindows = [...state.windows]
    .filter((win) => !win.minimized)
    .sort((a, b) => a.zIndex - b.zIndex);

  const usedBytes = getUsedDiskBytes(state.files);
  const osProfile = terminal ? getOsProfile(terminal.hardware.osId) : null;
  const connectionTier = terminal
    ? CONNECTION_TIERS[terminal.hardware.connectionTierId]
    : null;
  const resources = terminal ? computeTerminalResourceSnapshot(terminal) : null;

  const requiresAccountLogin =
    terminal !== undefined &&
    terminal.ownership === "public" &&
    terminal.accountSession.activeAccountHandle === null;

  const navigateWithSim = (nextState: DesktopState): void => {
    setUrlInput(nextState.browser.currentUrl);
    onStateChange(nextState);
    onNavigateUrl?.(nextState.browser.currentUrl);
  };

  const handleIconContextMenu = (
    event: MouseEvent<HTMLButtonElement>,
    iconId: string,
  ): void => {
    event.preventDefault();
    onStateChange(selectDesktopIcon(state, iconId));
    setContextIconId(iconId);
  };

  const renderPublicLoginGate = (serviceLabel: string) => (
    <div className="desktop-login-gate">
      <p>
        <strong>{`${serviceLabel} — Public Terminal Sign-In Required`}</strong>
      </p>
      <p className="desktop-hint">
        This is a shared public computer. Sign in to your online account to
        access your messages, and remember to sign out before leaving.
      </p>
      <div className="desktop-explorer__new">
        <input
          type="text"
          className="desktop-input"
          value={loginHandleDraft}
          onChange={(event) => setLoginHandleDraft(event.target.value)}
          placeholder="Account handle..."
        />
        <button
          type="button"
          className="clock-button clock-button--active"
          onClick={() => onLoginAccount?.(loginHandleDraft)}
        >
          Sign In
        </button>
      </div>
    </div>
  );

  const renderWindowBody = (win: DesktopWindow) => {
    if (win.appId === "app_file_explorer") {
      const folderId = win.folderId ?? DESKTOP_ROOT_FOLDER_ID;
      const currentFolder = state.files.find(
        (node) => node.fileId === folderId,
      );
      const children = listFolderChildren(state.files, folderId);
      const vfsFiles = terminal
        ? Object.values(terminal.vfs.entries).filter(
            (entry) => entry.kind === "file" && entry.source === "download",
          )
        : [];

      return (
        <div className="desktop-explorer">
          <div className="desktop-explorer__toolbar">
            <span>{currentFolder ? currentFolder.name : "Local Disk"}</span>
            {currentFolder?.parentId && (
              <button
                type="button"
                className="clock-button"
                onClick={() =>
                  onStateChange(
                    navigateExplorerFolder(
                      state,
                      win.windowId,
                      currentFolder.parentId ?? DESKTOP_ROOT_FOLDER_ID,
                    ),
                  )
                }
              >
                Up
              </button>
            )}
          </div>
          <div className="desktop-explorer__list">
            {children.map((node) => (
              <button
                key={node.fileId}
                type="button"
                className={
                  state.selectedFileId === node.fileId
                    ? "desktop-file-row desktop-file-row--selected"
                    : "desktop-file-row"
                }
                onClick={() =>
                  onStateChange(selectLocalFile(state, node.fileId))
                }
                onDoubleClick={() =>
                  onStateChange(
                    openLocalFileDoubleClick(state, node.fileId, win.windowId),
                  )
                }
              >
                <span>{node.kind === "folder" ? "[DIR]" : "[TXT]"}</span>
                <span>{node.name}</span>
                <span className="desktop-file-row__meta">
                  {node.kind === "folder" ? "Folder" : `${node.sizeBytes} B`}
                </span>
              </button>
            ))}
            {vfsFiles.map((entry) => (
              <div key={entry.path} className="desktop-file-row">
                <span>[DL]</span>
                <span>{entry.name}</span>
                <span className="desktop-file-row__meta">
                  {`${Math.round(entry.sizeBytes / 1_000_000)} MB`}
                </span>
              </div>
            ))}
          </div>
          <div className="desktop-explorer__new">
            <input
              type="text"
              className="desktop-input"
              placeholder="New note filename (e.g. todo.txt)"
              value={draftNoteName}
              onChange={(event) => setDraftNoteName(event.target.value)}
            />
            <button
              type="button"
              className="clock-button"
              onClick={() => {
                onStateChange(
                  createTextFile(state, folderId, draftNoteName, "", currentDay),
                );
                setDraftNoteName("");
              }}
            >
              New Note
            </button>
          </div>
          <p className="desktop-hint">
            Single-click selects. Double-click opens folders and local files.
          </p>
        </div>
      );
    }

    if (win.appId === "app_notepad") {
      const file = win.fileId
        ? state.files.find((node) => node.fileId === win.fileId)
        : undefined;
      const bufferKey = win.fileId ?? win.windowId;
      const currentText = draftBuffers[bufferKey] ?? file?.content ?? "";

      return (
        <div className="desktop-notepad">
          <textarea
            className="desktop-notepad__editor"
            value={currentText}
            readOnly={Boolean(file?.readOnly)}
            onChange={(event) =>
              setDraftBuffers((prev) => ({
                ...prev,
                [bufferKey]: event.target.value,
              }))
            }
          />
          <div className="desktop-notepad__footer">
            <span>
              {file
                ? file.readOnly
                  ? `${file.name} (Read-Only)`
                  : `${file.name} (Day ${file.modifiedDay})`
                : "Scratchpad (unsaved)"}
            </span>
            {file && !file.readOnly && (
              <button
                type="button"
                className="clock-button"
                onClick={() =>
                  onStateChange(
                    saveTextFile(state, file.fileId, currentText, currentDay),
                  )
                }
              >
                Save
              </button>
            )}
          </div>
        </div>
      );
    }

    if (win.appId === "app_browser") {
      const resolved = resolveInWorldUrl(state.browser.currentUrl);
      const canBack = state.browser.historyIndex > 0;
      const canForward =
        state.browser.historyIndex < state.browser.history.length - 1;

      return (
        <div className="desktop-browser">
          <div className="desktop-explorer__new">
            <button
              type="button"
              className="clock-button"
              disabled={!canBack}
              onClick={() => navigateWithSim(browserGoBack(state))}
            >
              Back
            </button>
            <button
              type="button"
              className="clock-button"
              disabled={!canForward}
              onClick={() => navigateWithSim(browserGoForward(state))}
            >
              Fwd
            </button>
            <button
              type="button"
              className="clock-button"
              onClick={() =>
                navigateWithSim(
                  navigateBrowserSingleClick(state, DEFAULT_BROWSER_HOME_URL),
                )
              }
            >
              Home
            </button>
            <input
              type="text"
              className="desktop-input"
              value={urlInput}
              onChange={(event) => setUrlInput(event.target.value)}
            />
            <button
              type="button"
              className="clock-button"
              onClick={() =>
                navigateWithSim(navigateBrowserSingleClick(state, urlInput))
              }
            >
              Go
            </button>
          </div>

          {!isNetworkConnected ? (
            <div className="desktop-webpage">
              <h4>Offline — No Network Connection</h4>
              <p>
                {connectionTier?.requiresDialupHandshake
                  ? `Your ${connectionTier.displayName} is currently disconnected.`
                  : "Network cable or campus link is disconnected."}
              </p>
              {onToggleNetwork && (
                <button
                  type="button"
                  className="clock-button clock-button--active"
                  onClick={onToggleNetwork}
                >
                  {connectionTier?.requiresDialupHandshake
                    ? "Dial Up 56k Modem"
                    : "Connect Network"}
                </button>
              )}
            </div>
          ) : (
            <div className="desktop-webpage">
              <div className="desktop-net-status">
                <span>{connectionTier?.displayName ?? "Connected"}</span>
                <span>
                  {activePageLoad
                    ? activePageLoad.fromCache
                      ? "Cached"
                      : activePageLoad.status === "complete"
                        ? "Loaded"
                        : activePageLoad.status === "loading_text"
                          ? "Loading text..."
                          : activePageLoad.status === "loading_assets"
                            ? "Loading images..."
                            : "Unsupported Browser"
                    : "Ready"}
                </span>
              </div>
              <p className="desktop-hint">{resolved.page.categoryLabel}</p>
              <h4>{resolved.page.title}</h4>
              {resolved.page.bodyLines.map((line) => (
                <p key={line}>{line}</p>
              ))}
              <div className="nav-bar__group">
                {resolved.page.links.map((link) => (
                  <button
                    key={link.linkId}
                    type="button"
                    className="desktop-weblink"
                    onClick={() =>
                      navigateWithSim(
                        navigateBrowserSingleClick(state, link.targetUrl),
                      )
                    }
                  >
                    {link.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      );
    }

    if (win.appId === "app_messenger") {
      if (requiresAccountLogin) {
        return renderPublicLoginGate("Away Messenger");
      }

      const activeThread =
        state.messenger.threads.find(
          (t) => t.threadId === state.messenger.activeThreadId,
        ) ?? state.messenger.threads[0];

      return (
        <div className="desktop-messenger">
          <div className="nav-bar__group">
            {PRESENCE_OPTIONS.map((status) => (
              <button
                key={status}
                type="button"
                className={
                  state.messenger.presence === status
                    ? "clock-button clock-button--active"
                    : "clock-button"
                }
                onClick={() =>
                  onStateChange(setMessengerPresence(state, status))
                }
              >
                {status}
              </button>
            ))}
          </div>
          <div className="desktop-explorer__new">
            <input
              type="text"
              className="desktop-input"
              value={awayDraft}
              onChange={(event) => setAwayDraft(event.target.value)}
              placeholder="Set away message..."
            />
            <button
              type="button"
              className="clock-button"
              onClick={() => onStateChange(setAwayMessage(state, awayDraft))}
            >
              Set Away
            </button>
          </div>
          <div className="nav-bar__group">
            {state.messenger.threads.map((thread) => (
              <button
                key={thread.threadId}
                type="button"
                className={
                  thread.threadId === activeThread?.threadId
                    ? "clock-button clock-button--active"
                    : "clock-button"
                }
                onClick={() =>
                  onStateChange(selectMessengerThread(state, thread.threadId))
                }
              >
                {`${thread.buddyLabel} (${thread.buddyStatus})`}
              </button>
            ))}
          </div>
          {activeThread && (
            <div className="desktop-chatlog">
              {activeThread.messages.map((msg) => (
                <p key={msg.messageId} className="desktop-chatline">
                  <strong>{`${msg.senderLabel} [${msg.timeLabel}]: `}</strong>
                  {msg.text}
                </p>
              ))}
            </div>
          )}
          <div className="desktop-explorer__new">
            <input
              type="text"
              className="desktop-input"
              value={chatDraft}
              onChange={(event) => setChatDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  handleSendChat();
                }
              }}
              placeholder="Type a message and press Enter..."
            />
            <button
              type="button"
              className="clock-button clock-button--active"
              onClick={handleSendChat}
            >
              Send
            </button>
          </div>
        </div>
      );
    }

    if (win.appId === "app_email") {
      if (requiresAccountLogin) {
        return renderPublicLoginGate("Hometown Mail");
      }

      const selected = state.email.messages.find(
        (m) => m.emailId === state.email.selectedEmailId,
      );

      return (
        <div className="desktop-email">
          <div className="desktop-explorer__list">
            {state.email.messages.map((msg) => (
              <button
                key={msg.emailId}
                type="button"
                className={
                  state.email.selectedEmailId === msg.emailId
                    ? "desktop-file-row desktop-file-row--selected"
                    : "desktop-file-row"
                }
                onClick={() => onStateChange(selectEmail(state, msg.emailId))}
              >
                <span>
                  {msg.folder === "sent"
                    ? "[SENT]"
                    : msg.read
                      ? "[READ]"
                      : "[NEW]"}
                </span>
                <span>{msg.subject}</span>
                <span className="desktop-file-row__meta">{msg.fromLabel}</span>
              </button>
            ))}
          </div>
          {selected && (
            <div className="desktop-webpage">
              <h4>{selected.subject}</h4>
              <p className="desktop-hint">
                {`From: ${selected.fromLabel} -> To: ${selected.toLabel} (Day ${selected.dayNumber})`}
              </p>
              <p>{selected.body}</p>
            </div>
          )}
          <div className="desktop-email__compose">
            <input
              type="text"
              className="desktop-input"
              value={emailTo}
              onChange={(event) => setEmailTo(event.target.value)}
              placeholder="To"
            />
            <input
              type="text"
              className="desktop-input"
              value={emailSubject}
              onChange={(event) => setEmailSubject(event.target.value)}
              placeholder="Subject"
            />
            <textarea
              className="desktop-notepad__editor"
              value={emailBody}
              onChange={(event) => setEmailBody(event.target.value)}
              placeholder="Write email..."
            />
            <button
              type="button"
              className="clock-button"
              onClick={() => {
                onStateChange(
                  sendEmailMessage(
                    state,
                    emailTo,
                    emailSubject,
                    emailBody,
                    currentDay,
                  ),
                );
                setEmailSubject("");
                setEmailBody("");
              }}
            >
              Send Email
            </button>
          </div>
        </div>
      );
    }

    // System Monitor, Processes, Downloads & Software Center
    const runningProcs = terminal ? Object.values(terminal.processes) : [];
    const downloadJobs = terminal ? Object.values(terminal.downloads) : [];

    return (
      <div className="desktop-sysinfo">
        <p>
          <strong>{terminal?.displayName ?? state.hardware.machineLabel}</strong>
          {osProfile ? ` · ${osProfile.displayName} (${osProfile.releaseYear})` : ""}
        </p>
        <p>{`CPU: ${terminal?.hardware.cpuLabel ?? state.hardware.cpuLabel}`}</p>
        {resources ? (
          <div className="desktop-resource-grid">
            <span>{`RAM: ${resources.usedRamMb}/${resources.totalRamMb} MB`}</span>
            <span>{`Pagefile: ${resources.pagefileUsedMb}/${resources.maxPagefileMb} MB`}</span>
            <span>{`CPU: ${Math.round(resources.cpuUtilizationRatio * 100)}%`}</span>
            <span>{`Bottleneck: ${resources.activeBottleneck}`}</span>
          </div>
        ) : (
          <p>{`Memory: ${state.hardware.ramMb} MB RAM (${state.windows.length}/${state.hardware.maxOpenWindows} windows)`}</p>
        )}
        <p>
          {terminal
            ? `Disk Free: ${(terminal.hardware.freeDiskBytes / 1_000_000_000).toFixed(2)} GB`
            : `Disk Used: ${usedBytes} / ${state.hardware.diskQuotaBytes} bytes`}
        </p>

        {terminal && (
          <>
            <div className="desktop-sys-section">
              <strong>Running Processes ({runningProcs.length})</strong>
              {runningProcs.length === 0 ? (
                <p className="desktop-hint">Idle — only OS kernel services running.</p>
              ) : (
                runningProcs.map((proc) => (
                  <div key={proc.processId} className="desktop-sys-row">
                    <span>{`${proc.softwareId} (${proc.residentMemoryMb + proc.workingMemoryMb} MB)`}</span>
                    {onStopProcess && (
                      <button
                        type="button"
                        className="inventory-action"
                        onClick={() => onStopProcess(proc.processId)}
                      >
                        End
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>

            {downloadJobs.length > 0 && (
              <div className="desktop-sys-section">
                <strong>Downloads ({downloadJobs.length})</strong>
                {downloadJobs.map((job) => {
                  const pct = Math.round(
                    (job.downloadedBytes / Math.max(1, job.totalBytes)) * 100,
                  );
                  return (
                    <div key={job.jobId} className="desktop-sys-row">
                      <span>{job.fileName}</span>
                      <span>{`${pct}% (${job.status})`}</span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="desktop-sys-section">
              <strong>Software Catalog</strong>
              {INITIAL_SOFTWARE_CATALOG.map((soft) => {
                const isInstalled = Boolean(
                  terminal.installedSoftware[soft.softwareId],
                );
                const compatErrors = checkSoftwareCompatibility(soft, terminal);
                return (
                  <div key={soft.softwareId} className="desktop-sys-row">
                    <span>{`${soft.name} ${soft.version}`}</span>
                    <div className="nav-bar__group">
                      {isInstalled ? (
                        onLaunchSoftware && (
                          <button
                            type="button"
                            className="inventory-action"
                            onClick={() => onLaunchSoftware(soft.softwareId)}
                          >
                            Run
                          </button>
                        )
                      ) : compatErrors.length > 0 ? (
                        <span className="desktop-hint">
                          {`Needs: ${compatErrors.join("/")}`}
                        </span>
                      ) : (
                        <>
                          {onQueueDownload && (
                            <button
                              type="button"
                              className="inventory-action"
                              onClick={() => onQueueDownload(soft.softwareId)}
                            >
                              DL
                            </button>
                          )}
                          {onInstallSoftware && (
                            <button
                              type="button"
                              className="inventory-action"
                              onClick={() => onInstallSoftware(soft.softwareId)}
                            >
                              Install
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    );
  };

  const eraClass = terminal
    ? `desktop-overlay desktop-overlay--${terminal.hardware.osId}`
    : "desktop-overlay";

  return (
    <section
      className={eraClass}
      aria-label="In-world desktop computer"
      onClick={() => {
        setContextIconId(null);
        setStartMenuOpen(false);
      }}
    >
      <div className="desktop-overlay__topbar">
        <div className="nav-bar__group">
          <span>{terminal?.displayName ?? state.hardware.machineLabel}</span>
          {osProfile && (
            <span className="desktop-badge">{osProfile.displayName}</span>
          )}
          {terminal && (
            <span className="desktop-badge">
              {terminal.ownership === "public" ? "Public PC" : "Personal PC"}
            </span>
          )}
        </div>
        <div className="nav-bar__group">
          {terminal && onToggleNetwork && (
            <button
              type="button"
              className={
                isNetworkConnected
                  ? "clock-button clock-button--active"
                  : "clock-button"
              }
              onClick={onToggleNetwork}
            >
              {isNetworkConnected
                ? `${connectionTier?.displayName ?? "Online"} ✓`
                : "Connect Net"}
            </button>
          )}
          {terminal && terminal.accountSession.activeAccountHandle && onLogoutAccount && (
            <button
              type="button"
              className="clock-button"
              onClick={onLogoutAccount}
            >
              {`Sign Out (${terminal.accountSession.activeAccountHandle})`}
            </button>
          )}
          {state.power === "on" ? (
            <button
              type="button"
              className="clock-button"
              onClick={() => onStateChange(shutdownDesktop(state))}
            >
              Shut Down
            </button>
          ) : (
            <button
              type="button"
              className="clock-button clock-button--active"
              onClick={() => onStateChange(bootDesktop(state))}
            >
              Power On
            </button>
          )}
          <button
            type="button"
            className="clock-button"
            onClick={onExitDesktop}
          >
            Step Away from PC
          </button>
        </div>
      </div>

      {state.power === "off" ? (
        <div className="desktop-screen desktop-screen--off">
          <p>Monitor in standby. Click Power On to boot the desktop.</p>
        </div>
      ) : (
        <div className="desktop-screen">
          <div className="desktop-icons" aria-label="Desktop icons">
            {state.icons.map((icon) => {
              const badge = getIconBadge(icon.iconId, icon.label);
              return (
                <div key={icon.iconId} className="desktop-icon-slot">
                  <button
                    type="button"
                    className={
                      state.selectedIconId === icon.iconId
                        ? "desktop-icon desktop-icon--selected"
                        : "desktop-icon"
                    }
                    onClick={(event) => {
                      event.stopPropagation();
                      setContextIconId(null);
                      setStartMenuOpen(false);
                      onStateChange(selectDesktopIcon(state, icon.iconId));
                    }}
                    onDoubleClick={(event) => {
                      event.stopPropagation();
                      setContextIconId(null);
                      setStartMenuOpen(false);
                      onStateChange(
                        activateDesktopIconDoubleClick(state, icon.iconId),
                      );
                    }}
                    onContextMenu={(event) =>
                      handleIconContextMenu(event, icon.iconId)
                    }
                  >
                    <span
                      className={`desktop-icon__glyph desktop-icon__glyph--${badge.tone}`}
                      aria-hidden="true"
                    >
                      {badge.label}
                    </span>
                    <span className="desktop-icon__label">{icon.label}</span>
                  </button>
                  {contextIconId === icon.iconId && (
                    <div
                      className="desktop-context-menu"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <button
                        type="button"
                        className="inventory-action"
                        onClick={() => {
                          setContextIconId(null);
                          onStateChange(
                            activateDesktopIconDoubleClick(state, icon.iconId),
                          );
                        }}
                      >
                        Open
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="desktop-windows">
            {visibleWindows.map((win) => (
              <div
                key={win.windowId}
                className={
                  state.activeWindowId === win.windowId
                    ? "desktop-window desktop-window--active"
                    : "desktop-window"
                }
                onMouseDown={() => onStateChange(focusWindow(state, win.windowId))}
              >
                <div className="desktop-window__header">
                  <span>{win.title}</span>
                  <div className="nav-bar__group">
                    <button
                      type="button"
                      className="inventory-action"
                      onClick={(event) => {
                        event.stopPropagation();
                        onStateChange(minimizeWindow(state, win.windowId));
                      }}
                    >
                      _
                    </button>
                    <button
                      type="button"
                      className="inventory-action"
                      onClick={(event) => {
                        event.stopPropagation();
                        onStateChange(closeWindow(state, win.windowId));
                      }}
                    >
                      X
                    </button>
                  </div>
                </div>
                <div className="desktop-window__body">
                  {renderWindowBody(win)}
                </div>
              </div>
            ))}
          </div>

          {startMenuOpen && (
            <div
              className="desktop-start-menu"
              role="menu"
              aria-label="Start Menu"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="desktop-start-menu__header">
                <strong>
                  {terminal?.accountSession.activeAccountHandle ??
                    (terminal?.ownership === "public" ? "Guest User" : "senior_2005")}
                </strong>
                <span>{osProfile?.displayName ?? "Orion OS 5.0"}</span>
              </div>
              <div className="desktop-start-menu__list">
                {START_MENU_APPS.map((item) => (
                  <button
                    key={item.appId}
                    type="button"
                    role="menuitem"
                    className="desktop-start-menu__item"
                    onClick={() => {
                      setStartMenuOpen(false);
                      onStateChange(openDesktopApp(state, item.appId));
                    }}
                  >
                    <span className="desktop-start-menu__badge">{item.badge}</span>
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
              <div className="desktop-start-menu__footer">
                <button
                  type="button"
                  className="desktop-start-menu__power"
                  onClick={() => {
                    setStartMenuOpen(false);
                    onStateChange(shutdownDesktop(state));
                  }}
                >
                  Shut Down
                </button>
                <button
                  type="button"
                  className="desktop-start-menu__power"
                  onClick={() => {
                    setStartMenuOpen(false);
                    onExitDesktop();
                  }}
                >
                  Step Away
                </button>
              </div>
            </div>
          )}

          <div className="desktop-taskbar">
            <div className="desktop-taskbar__left">
              <button
                type="button"
                className={
                  startMenuOpen
                    ? "desktop-start-btn desktop-start-btn--open"
                    : "desktop-start-btn"
                }
                onClick={(event) => {
                  event.stopPropagation();
                  setStartMenuOpen((prev) => !prev);
                }}
              >
                Start
              </button>
              <div className="desktop-taskbar__apps">
                {state.windows.map((win) => (
                  <button
                    key={win.windowId}
                    type="button"
                    className={
                      state.activeWindowId === win.windowId && !win.minimized
                        ? "desktop-task-btn desktop-task-btn--active"
                        : "desktop-task-btn"
                    }
                    onClick={() => onStateChange(focusWindow(state, win.windowId))}
                  >
                    {win.title}
                  </button>
                ))}
              </div>
            </div>
            <div className="desktop-systray">
              <span className="desktop-systray__net">
                {isNetworkConnected ? "ONLINE" : "OFFLINE"}
              </span>
              <span className="desktop-systray__clock">{formattedTime}</span>
            </div>
          </div>
          {(fleetNotice ?? state.statusMessage) && (
            <p className="desktop-status">
              {fleetNotice ?? state.statusMessage}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
