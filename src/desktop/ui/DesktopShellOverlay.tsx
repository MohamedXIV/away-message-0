import { useState, type MouseEvent } from "react";

import type { MessengerPresence } from "../comms";
import type { DesktopState, DesktopWindow } from "../contracts";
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
}

const PRESENCE_OPTIONS: readonly MessengerPresence[] = [
  "online",
  "away",
  "invisible",
];

export function DesktopShellOverlay({
  state,
  formattedTime,
  currentDay,
  onStateChange,
  onExitDesktop,
}: DesktopShellOverlayProps) {
  const [contextIconId, setContextIconId] = useState<string | null>(null);
  const [draftNoteName, setDraftNoteName] = useState("");
  const [draftBuffers, setDraftBuffers] = useState<Record<string, string>>({});
  const [urlInput, setUrlInput] = useState(state.browser.currentUrl);
  const [chatDraft, setChatDraft] = useState("");
  const [awayDraft, setAwayDraft] = useState(state.messenger.awayMessage);
  const [emailTo, setEmailTo] = useState("Classmate (Study Partner)");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");

  const visibleWindows = [...state.windows]
    .filter((win) => !win.minimized)
    .sort((a, b) => a.zIndex - b.zIndex);

  const usedBytes = getUsedDiskBytes(state.files);

  const handleIconContextMenu = (
    event: MouseEvent<HTMLButtonElement>,
    iconId: string,
  ): void => {
    event.preventDefault();
    onStateChange(selectDesktopIcon(state, iconId));
    setContextIconId(iconId);
  };

  const renderWindowBody = (win: DesktopWindow) => {
    if (win.appId === "app_file_explorer") {
      const folderId = win.folderId ?? DESKTOP_ROOT_FOLDER_ID;
      const currentFolder = state.files.find(
        (node) => node.fileId === folderId,
      );
      const children = listFolderChildren(state.files, folderId);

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
              onClick={() => {
                const next = browserGoBack(state);
                setUrlInput(next.browser.currentUrl);
                onStateChange(next);
              }}
            >
              Back
            </button>
            <button
              type="button"
              className="clock-button"
              disabled={!canForward}
              onClick={() => {
                const next = browserGoForward(state);
                setUrlInput(next.browser.currentUrl);
                onStateChange(next);
              }}
            >
              Fwd
            </button>
            <button
              type="button"
              className="clock-button"
              onClick={() => {
                const next = navigateBrowserSingleClick(
                  state,
                  DEFAULT_BROWSER_HOME_URL,
                );
                setUrlInput(next.browser.currentUrl);
                onStateChange(next);
              }}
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
              onClick={() => {
                const next = navigateBrowserSingleClick(state, urlInput);
                setUrlInput(next.browser.currentUrl);
                onStateChange(next);
              }}
            >
              Go
            </button>
          </div>
          <div className="desktop-webpage">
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
                  onClick={() => {
                    const next = navigateBrowserSingleClick(
                      state,
                      link.targetUrl,
                    );
                    setUrlInput(next.browser.currentUrl);
                    onStateChange(next);
                  }}
                >
                  {link.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (win.appId === "app_messenger") {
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
              placeholder="Type a message..."
            />
            <button
              type="button"
              className="clock-button"
              onClick={() => {
                onStateChange(
                  sendMessengerMessage(
                    state,
                    chatDraft,
                    currentDay,
                    formattedTime,
                  ),
                );
                setChatDraft("");
              }}
            >
              Send
            </button>
          </div>
        </div>
      );
    }

    if (win.appId === "app_email") {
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
                <span>{msg.folder === "sent" ? "[SENT]" : msg.read ? "[READ]" : "[NEW]"}</span>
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

    return (
      <div className="desktop-sysinfo">
        <p>{state.hardware.machineLabel}</p>
        <p>{`CPU: ${state.hardware.cpuLabel}`}</p>
        <p>{`Memory: ${state.hardware.ramMb} MB RAM (${state.windows.length}/${state.hardware.maxOpenWindows} windows)`}</p>
        <p>{`Disk Used: ${usedBytes} / ${state.hardware.diskQuotaBytes} bytes`}</p>
      </div>
    );
  };

  return (
    <section
      className="desktop-overlay"
      aria-label="In-world desktop computer"
      onClick={() => setContextIconId(null)}
    >
      <div className="desktop-overlay__topbar">
        <span>{state.hardware.machineLabel}</span>
        <div className="nav-bar__group">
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
            {state.icons.map((icon) => (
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
                    onStateChange(selectDesktopIcon(state, icon.iconId));
                  }}
                  onDoubleClick={(event) => {
                    event.stopPropagation();
                    setContextIconId(null);
                    onStateChange(
                      activateDesktopIconDoubleClick(state, icon.iconId),
                    );
                  }}
                  onContextMenu={(event) =>
                    handleIconContextMenu(event, icon.iconId)
                  }
                >
                  {icon.label}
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
            ))}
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

          <div className="desktop-taskbar">
            <div className="nav-bar__group">
              <span className="nav-bar__label">Taskbar</span>
              {state.windows.map((win) => (
                <button
                  key={win.windowId}
                  type="button"
                  className={
                    state.activeWindowId === win.windowId && !win.minimized
                      ? "clock-button clock-button--active"
                      : "clock-button"
                  }
                  onClick={() => onStateChange(focusWindow(state, win.windowId))}
                >
                  {win.title}
                </button>
              ))}
            </div>
            <span className="clock-bar__time">{formattedTime}</span>
          </div>
          {state.statusMessage && (
            <p className="desktop-status">{state.statusMessage}</p>
          )}
        </div>
      )}
    </section>
  );
}
