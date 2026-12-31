import { useState } from "react";
import {
  Camera,
  CheckCircle2,
  Cpu,
  Disc,
  Download,
  FileArchive,
  FileAudio,
  FileImage,
  FileText,
  Folder,
  FolderUp,
  HardDrive,
  Mail,
  Music,
  Package,
  RefreshCw,
  Reply,
  RotateCcw,
  Settings,
  ShieldAlert,
  Trash2,
  Volume2,
  VolumeX,
  Wifi,
} from "lucide-react";

import { computeTotalRamMb } from "../../computer/hardwareSystem";
import { getOsProfile } from "../../computer/osGenerations";
import {
  checkOrionSoftwareCompatibility,
  computeOrionDiskStats,
  computeOrionPerformanceProfile,
  computeOrionRamStats,
  getOrionSoftwarePackage,
  type InstallerOptions,
  type OrionAppId,
  type OrionOsState,
  type OrionSoftwareId,
  type OrionVfsNode,
} from "../../computer/orionSoftwareSuite";
import { CONNECTION_TIERS } from "../../computer/progressiveInternet";
import type { EmailClientState } from "../comms";

function formatBytes(bytes: number): string {
  if (bytes >= 1_000_000_000) return `${(bytes / 1_000_000_000).toFixed(2)} GB`;
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  if (bytes >= 1000) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${bytes} B`;
}

function getFileTypeLabel(node: OrionVfsNode): string {
  switch (node.kind) {
    case "folder":
      return "File Folder";
    case "installer":
      return "Setup Application";
    case "portable_exe":
      return "Portable App";
    case "archive":
      return "ZIP Archive";
    case "audio":
      return "MP3 Audio";
    case "image":
      return "JPEG Image";
    default:
      return "Text Document";
  }
}

export interface FileExplorerAppProps {
  readonly os: OrionOsState;
  readonly initialFolder?: string;
  readonly onOpenVfsNode: (node: OrionVfsNode) => void;
  readonly onCreateNote: (folderPath: string, fileName: string) => void;
  readonly onTrashFile: (path: string) => void;
}

export function FileExplorerApp({
  os,
  initialFolder = "C:/Downloads",
  onOpenVfsNode,
  onCreateNote,
  onTrashFile,
}: FileExplorerAppProps) {
  const [cwd, setCwd] = useState(initialFolder);
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [newNoteName, setNewNoteName] = useState("");
  const [showNewForm, setShowNewForm] = useState(false);

  const items = os.vfs
    .filter((node) => !node.trashed && node.parentPath === cwd)
    .sort((a, b) => {
      if (a.kind === "folder" && b.kind !== "folder") return -1;
      if (a.kind !== "folder" && b.kind === "folder") return 1;
      return a.name.localeCompare(b.name);
    });

  const disk = computeOrionDiskStats(os);

  const goUp = (): void => {
    if (cwd === "C:") return;
    const idx = cwd.lastIndexOf("/");
    setCwd(idx > 0 ? cwd.slice(0, idx) : "C:");
    setSelectedPath(null);
  };

  const renderIcon = (node: OrionVfsNode) => {
    switch (node.kind) {
      case "folder":
        return <Folder size={15} className="fe-ico fe-ico--folder" />;
      case "installer":
      case "portable_exe":
        return <Package size={15} className="fe-ico fe-ico--exe" />;
      case "archive":
        return <FileArchive size={15} className="fe-ico fe-ico--zip" />;
      case "audio":
        return <FileAudio size={15} className="fe-ico fe-ico--audio" />;
      case "image":
        return <FileImage size={15} className="fe-ico fe-ico--img" />;
      default:
        return <FileText size={15} className="fe-ico fe-ico--txt" />;
    }
  };

  const handleOpen = (node: OrionVfsNode): void => {
    if (node.kind === "folder") {
      setCwd(node.path);
      setSelectedPath(null);
      return;
    }
    onOpenVfsNode(node);
  };

  const selectedNode = items.find((i) => i.path === selectedPath) ?? null;
  const totalFolderBytes = items.reduce((sum, item) => sum + item.sizeBytes, 0);
  const hasInstallerHere =
    cwd === "C:/Downloads" && items.some((item) => item.kind === "installer");

  const sidebarFolders: readonly {
    readonly label: string;
    readonly path: string;
    readonly icon: React.ReactNode;
  }[] = [
    { label: "Local Disk (C:)", path: "C:", icon: <HardDrive size={14} className="fe-ico--exe" /> },
    { label: "Desktop", path: "C:/Desktop", icon: <Folder size={14} className="fe-ico--folder" /> },
    { label: "Documents", path: "C:/Documents", icon: <FileText size={14} className="fe-ico--txt" /> },
    { label: "Downloads", path: "C:/Downloads", icon: <Download size={14} className="fe-ico--exe" /> },
    { label: "Music", path: "C:/Music", icon: <Music size={14} className="fe-ico--audio" /> },
    { label: "Pictures", path: "C:/Pictures", icon: <Camera size={14} className="fe-ico--img" /> },
    { label: "Program Files", path: "C:/Program Files", icon: <Folder size={14} className="fe-ico--folder" /> },
  ];

  return (
    <div className="fe-shell">
      <div className="fe-toolbar">
        <button type="button" className="orion-btn" onClick={goUp} disabled={cwd === "C:"}>
          <FolderUp size={13} />
          <span>Up</span>
        </button>
        <div className="fe-address-wrap">
          <span className="fe-address-label">Address</span>
          <div className="fe-path">{cwd.replace(/\//g, "\\")}</div>
        </div>
        <button
          type="button"
          className="orion-btn"
          onClick={() => setShowNewForm((prev) => !prev)}
        >
          New .txt
        </button>
        {selectedNode && !selectedNode.readOnly && selectedNode.kind !== "folder" && (
          <button
            type="button"
            className="orion-btn"
            onClick={() => {
              onTrashFile(selectedNode.path);
              setSelectedPath(null);
            }}
          >
            <Trash2 size={12} />
            <span>Trash</span>
          </button>
        )}
      </div>

      {showNewForm && (
        <form
          className="fe-new-form"
          onSubmit={(e) => {
            e.preventDefault();
            const clean = newNoteName.trim();
            if (!clean) return;
            const finalName = clean.endsWith(".txt") ? clean : `${clean}.txt`;
            onCreateNote(cwd, finalName);
            setNewNoteName("");
            setShowNewForm(false);
          }}
        >
          <input
            type="text"
            value={newNoteName}
            onChange={(e) => setNewNoteName(e.target.value)}
            placeholder="study_notes.txt"
          />
          <button type="submit" className="orion-btn orion-btn--primary">
            Create File
          </button>
          <button type="button" className="orion-btn" onClick={() => setShowNewForm(false)}>
            Cancel
          </button>
        </form>
      )}

      <div className="fe-body">
        <aside className="fe-sidebar" aria-label="Folders">
          <div className="fe-sidebar__title">System Places</div>
          {sidebarFolders.map((entry) => (
            <button
              key={entry.path}
              type="button"
              className={cwd === entry.path ? "fe-nav fe-nav--active" : "fe-nav"}
              onClick={() => {
                setCwd(entry.path);
                setSelectedPath(null);
              }}
            >
              {entry.icon}
              <span>{entry.label}</span>
            </button>
          ))}
        </aside>

        <div className="fe-list-wrap">
          {hasInstallerHere && (
            <div className="fe-tip-banner">
              <Package size={14} />
              <span>
                Downloaded setup ready — double-click an <strong>.exe</strong> file (or press Open) to start the Orion Installer Wizard.
              </span>
            </div>
          )}

          <div className="fe-table-head">
            <span>Name</span>
            <span>Type</span>
            <span className="fe-col-right">Size</span>
            <span className="fe-col-right">Action</span>
          </div>

          <div className="fe-list">
            {items.length === 0 ? (
              <div className="fe-empty">
                <p>This folder is currently empty.</p>
              </div>
            ) : (
              items.map((node) => (
                <div
                  key={node.path}
                  className={selectedPath === node.path ? "fe-row fe-row--selected" : "fe-row"}
                  onClick={() => setSelectedPath(node.path)}
                  onDoubleClick={() => handleOpen(node)}
                >
                  <div className="fe-row__name">
                    {renderIcon(node)}
                    <span className="fe-row__filename">{node.name}</span>
                  </div>
                  <span className="fe-row__type">{getFileTypeLabel(node)}</span>
                  <span className="fe-row__meta fe-col-right">
                    {node.kind === "folder" ? "—" : formatBytes(node.sizeBytes)}
                  </span>
                  <div className="fe-col-right">
                    <button
                      type="button"
                      className="orion-btn orion-btn--compact"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpen(node);
                      }}
                    >
                      {node.kind === "installer" ? "Install" : "Open"}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <footer className="fe-statusbar">
        <span>
          {items.length} object(s) {selectedNode ? `· Selected: ${selectedNode.name}` : ""}
        </span>
        <span className="orion-num">
          Folder: {formatBytes(totalFolderBytes)} · Free on C: {formatBytes(disk.freeBytes)}
        </span>
      </footer>
    </div>
  );
}

export interface NotepadAppProps {
  readonly file: OrionVfsNode | null;
  readonly onSave: (path: string, content: string) => void;
}

export function NotepadApp({ file, onSave }: NotepadAppProps) {
  const [draft, setDraft] = useState(file?.content ?? "");
  const [savedNotice, setSavedNotice] = useState(false);

  if (!file) {
    return (
      <div className="notepad-shell">
        <p className="fe-empty">
          Open any <code>.txt</code> file from File Explorer or Desktop to read and edit it here.
        </p>
      </div>
    );
  }

  const isDirty = draft !== (file.content ?? "");
  const lineCount = draft.split("\n").length;

  return (
    <div className="notepad-shell">
      <div className="notepad-bar">
        <div className="notepad-bar__path">
          <FileText size={14} />
          <strong>
            {file.path.replace(/\//g, "\\")}
            {isDirty ? " *" : ""}
          </strong>
          {file.readOnly && <span className="notepad-ro">Read-Only</span>}
        </div>
        <div className="notepad-bar__right">
          {savedNotice && <span className="notepad-saved">Saved!</span>}
          {!file.readOnly && (
            <button
              type="button"
              className="orion-btn orion-btn--primary"
              disabled={!isDirty}
              onClick={() => {
                onSave(file.path, draft);
                setSavedNotice(true);
                window.setTimeout(() => setSavedNotice(false), 1600);
              }}
            >
              Save File
            </button>
          )}
        </div>
      </div>
      <textarea
        className="notepad-area"
        value={draft}
        readOnly={Boolean(file.readOnly)}
        onChange={(e) => setDraft(e.target.value)}
        aria-label="Notepad text editor"
      />
      <footer className="fe-statusbar">
        <span>Orion Notepad · ANSI Text</span>
        <span className="orion-num">
          {lineCount} line(s) · {draft.length} chars
        </span>
      </footer>
    </div>
  );
}

export interface MailboxClientAppProps {
  readonly emailState: EmailClientState;
  readonly onSelectEmail: (emailId: string) => void;
  readonly onSendEmail: (to: string, subject: string, body: string) => void;
}

export function MailboxClientApp({
  emailState,
  onSelectEmail,
  onSendEmail,
}: MailboxClientAppProps) {
  const [composing, setComposing] = useState(false);
  const [folderFilter, setFolderFilter] = useState<"all" | "inbox" | "sent">("all");
  const [toDraft, setToDraft] = useState("mara.k@alderbrook.local");
  const [subjectDraft, setSubjectDraft] = useState("");
  const [bodyDraft, setBodyDraft] = useState("");

  const visibleMessages = emailState.messages.filter((m) =>
    folderFilter === "all" ? true : m.folder === folderFilter,
  );
  const selected =
    visibleMessages.find((m) => m.emailId === emailState.selectedEmailId) ??
    visibleMessages[0] ??
    null;
  const unreadCount = emailState.messages.filter((m) => !m.read && m.folder === "inbox").length;

  return (
    <div className="mb-shell">
      <div className="mb-toolbar">
        <div className="mb-brand">
          <Mail size={15} />
          <strong>Orion Mailbox 2.0</strong>
          <span className="mb-unread-label">{unreadCount} unread</span>
        </div>
        <div className="mb-toolbar__right">
          {!composing && (
            <div className="orion-seg">
              {(["all", "inbox", "sent"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  className={folderFilter === tab ? "orion-seg__btn orion-seg__btn--active" : "orion-seg__btn"}
                  onClick={() => setFolderFilter(tab)}
                >
                  {tab === "all" ? "All" : tab === "inbox" ? "Inbox" : "Sent"}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            className="orion-btn orion-btn--primary"
            onClick={() => setComposing((prev) => !prev)}
          >
            {composing ? "Back to Inbox" : "Compose Mail"}
          </button>
        </div>
      </div>

      {composing ? (
        <form
          className="mb-compose"
          onSubmit={(e) => {
            e.preventDefault();
            if (!subjectDraft.trim() || !bodyDraft.trim()) return;
            onSendEmail(
              toDraft.trim() || "mara.k@alderbrook.local",
              subjectDraft.trim(),
              bodyDraft.trim(),
            );
            setSubjectDraft("");
            setBodyDraft("");
            setComposing(false);
          }}
        >
          <label>
            <span>To:</span>
            <input type="text" value={toDraft} onChange={(e) => setToDraft(e.target.value)} />
          </label>
          <label>
            <span>Subject:</span>
            <input
              type="text"
              value={subjectDraft}
              onChange={(e) => setSubjectDraft(e.target.value)}
              placeholder="Midterm study notes / Checking in"
            />
          </label>
          <textarea
            value={bodyDraft}
            onChange={(e) => setBodyDraft(e.target.value)}
            placeholder="Write your message..."
            rows={8}
          />
          <div className="wiz-footer">
            <button type="button" className="orion-btn" onClick={() => setComposing(false)}>
              Discard
            </button>
            <button type="submit" className="orion-btn orion-btn--primary">
              Send Email
            </button>
          </div>
        </form>
      ) : (
        <div className="mb-split">
          <aside className="mb-list">
            {visibleMessages.length === 0 ? (
              <p className="fe-empty">No messages in this folder.</p>
            ) : (
              visibleMessages.map((msg) => (
                <button
                  key={msg.emailId}
                  type="button"
                  className={
                    msg.emailId === selected?.emailId
                      ? "mb-row mb-row--active"
                      : msg.read
                        ? "mb-row"
                        : "mb-row mb-row--unread"
                  }
                  onClick={() => onSelectEmail(msg.emailId)}
                >
                  <strong>{msg.subject}</strong>
                  <small>
                    {msg.folder === "sent" ? `To: ${msg.fromLabel}` : msg.fromLabel} · Day {msg.dayNumber}
                  </small>
                </button>
              ))
            )}
          </aside>
          <section className="mb-reader">
            {selected ? (
              <>
                <div className="mb-reader__head">
                  <div>
                    <h3>{selected.subject}</h3>
                    <p className="mb-meta">
                      {selected.folder === "sent" ? "To:" : "From:"} <strong>{selected.fromLabel}</strong> · Day{" "}
                      {selected.dayNumber}
                    </p>
                  </div>
                  {selected.folder === "inbox" && (
                    <button
                      type="button"
                      className="orion-btn"
                      onClick={() => {
                        setToDraft(selected.fromLabel);
                        setSubjectDraft(
                          selected.subject.startsWith("Re:")
                            ? selected.subject
                            : `Re: ${selected.subject}`,
                        );
                        setBodyDraft("");
                        setComposing(true);
                      }}
                    >
                      <Reply size={12} />
                      <span>Reply</span>
                    </button>
                  )}
                </div>
                <div className="mb-body">{selected.body}</div>
              </>
            ) : (
              <p className="fe-empty">Select a message from your inbox.</p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export interface InstallerWizardAppProps {
  readonly os: OrionOsState;
  readonly softwareId: OrionSoftwareId | null;
  readonly onRunInstall: (
    softwareId: OrionSoftwareId,
    options: InstallerOptions,
  ) => { readonly ok: boolean; readonly message: string };
  readonly onClose: () => void;
  readonly onLaunchApp: (appId: OrionAppId) => void;
}

export function InstallerWizardApp({
  os,
  softwareId,
  onRunInstall,
  onClose,
  onLaunchApp,
}: InstallerWizardAppProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [installing, setInstalling] = useState(false);
  const [installMode, setInstallMode] = useState<"recommended" | "custom">("recommended");
  const [desktopShortcut, setDesktopShortcut] = useState(true);
  const [launchAtStartup, setLaunchAtStartup] = useState(false);
  const [includeBundledToolbar, setIncludeBundledToolbar] = useState(true);
  const [setHijackedHomepage, setSetHijackedHomepage] = useState(true);
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const [resultOk, setResultOk] = useState(false);

  const pkg = softwareId ? getOrionSoftwarePackage(softwareId) : undefined;
  if (!pkg) {
    return (
      <div className="wiz-shell">
        <p className="fe-empty">
          No installer executable selected. Double-click a downloaded <code>.exe</code> in C:\Downloads.
        </p>
      </div>
    );
  }

  const compatErrors = checkOrionSoftwareCompatibility(os, pkg.softwareId);
  const hasBundleTrap = Boolean(pkg.bundledToolbarName);

  const handleInstallNow = (): void => {
    setInstalling(true);
    const options: InstallerOptions =
      installMode === "recommended"
        ? {
            desktopShortcut: true,
            launchAtStartup: pkg.softwareId === "soft_pulse_5" || pkg.softwareId === "soft_pulse_6",
            includeBundledToolbar: hasBundleTrap,
            setHijackedHomepage: Boolean(pkg.hijackedHomepage),
          }
        : {
            desktopShortcut,
            launchAtStartup,
            includeBundledToolbar: hasBundleTrap && includeBundledToolbar,
            setHijackedHomepage: Boolean(pkg.hijackedHomepage) && setHijackedHomepage,
          };

    const perf = computeOrionPerformanceProfile(os, ["app_installer"]);
    window.setTimeout(() => {
      const res = onRunInstall(pkg.softwareId, options);
      setResultOk(res.ok);
      setResultMsg(res.message);
      setInstalling(false);
      setStep(3);
    }, perf.installerCopyMs);
  };

  return (
    <div className="wiz-layout">
      <aside className="wiz-sidebar">
        <Package size={28} />
        <strong>Orion Setup</strong>
        <small>InstallShield 2005</small>
        <ol className="wiz-steps">
          <li className={step === 1 ? "wiz-step--active" : step > 1 ? "wiz-step--done" : ""}>
            1. System Check
          </li>
          <li className={step === 2 ? "wiz-step--active" : step > 2 ? "wiz-step--done" : ""}>
            2. Setup Type
          </li>
          <li className={step === 3 ? "wiz-step--active" : ""}>3. Complete</li>
        </ol>
      </aside>

      <div className="wiz-main">
        <header className="wiz-header">
          <h3>
            {pkg.name} v{pkg.version}
          </h3>
          <span>{pkg.installerFileName}</span>
        </header>

        {step === 1 && (
          <div className="wiz-body">
            <p>{pkg.description}</p>
            <div className="wiz-specs">
              <div>
                <span>Minimum OS</span>
                <strong>Orion OS {pkg.minOsMajor}.0+</strong>
              </div>
              <div>
                <span>Minimum RAM</span>
                <strong className="orion-num">
                  {pkg.minRamMb} MB (Installed: {computeTotalRamMb(os.hardware)} MB)
                </strong>
              </div>
              <div>
                <span>Disk Required</span>
                <strong className="orion-num">{formatBytes(pkg.diskRequiredBytes)}</strong>
              </div>
            </div>

            {compatErrors.length > 0 ? (
              <div className="wiz-error">
                <ShieldAlert size={18} />
                <div>
                  <strong>System Requirements Not Met</strong>
                  <ul>
                    {compatErrors.map((err) => (
                      <li key={err}>{err}</li>
                    ))}
                  </ul>
                  <small>
                    Upgrade hardware at Alderbrook Byte &amp; Circuit or TechMart/BidBay, then install parts at your Desk Tower Workbench.
                  </small>
                </div>
              </div>
            ) : (
              <div className="wiz-ok">
                <CheckCircle2 size={16} />
                <span>Your system meets all hardware and OS requirements.</span>
              </div>
            )}

            <div className="wiz-footer">
              <button type="button" className="orion-btn" onClick={onClose}>
                Cancel
              </button>
              <button
                type="button"
                className="orion-btn orion-btn--primary"
                disabled={compatErrors.length > 0}
                onClick={() => setStep(2)}
              >
                Next &gt;
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="wiz-body">
            <p className="wiz-dest">
              Destination: <code>C:\Program Files\{pkg.name.replace(/\s+/g, "_")}</code>
            </p>

            <div className="wiz-modes">
              <label className="wiz-radio">
                <input
                  type="radio"
                  checked={installMode === "recommended"}
                  onChange={() => setInstallMode("recommended")}
                />
                <span>
                  <strong>Recommended Express Setup</strong>
                  <small>
                    {hasBundleTrap
                      ? `Installs ${pkg.name} plus partner offers (${pkg.bundledToolbarName} & default homepage).`
                      : "Creates desktop shortcut and installs standard components."}
                  </small>
                </span>
              </label>
              <label className="wiz-radio">
                <input
                  type="radio"
                  checked={installMode === "custom"}
                  onChange={() => setInstallMode("custom")}
                />
                <span>
                  <strong>Custom Setup (Advanced)</strong>
                  <small>Choose exact shortcuts and opt out of optional browser add-ons.</small>
                </span>
              </label>
            </div>

            {installMode === "custom" && (
              <div className="wiz-checks">
                <label>
                  <input
                    type="checkbox"
                    checked={desktopShortcut}
                    onChange={(e) => setDesktopShortcut(e.target.checked)}
                  />
                  <span>Create Orion Desktop shortcut</span>
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={launchAtStartup}
                    onChange={(e) => setLaunchAtStartup(e.target.checked)}
                  />
                  <span>Launch automatically when Orion starts</span>
                </label>
                {hasBundleTrap && (
                  <>
                    <label className="wiz-trap-check">
                      <input
                        type="checkbox"
                        checked={includeBundledToolbar}
                        onChange={(e) => setIncludeBundledToolbar(e.target.checked)}
                      />
                      <span>Install optional partner add-on: {pkg.bundledToolbarName}</span>
                    </label>
                    <label className="wiz-trap-check">
                      <input
                        type="checkbox"
                        checked={setHijackedHomepage}
                        onChange={(e) => setSetHijackedHomepage(e.target.checked)}
                      />
                      <span>Set Voyager homepage to SearchMate Express</span>
                    </label>
                  </>
                )}
              </div>
            )}

            {installing && (
              <div className="wiz-copying">
                <span>Copying files to C:\Program Files...</span>
                <div className="sys-meter">
                  <div className="sys-meter__fill wiz-copying__bar" style={{ width: "82%" }} />
                </div>
              </div>
            )}

            <div className="wiz-footer">
              <button type="button" className="orion-btn" disabled={installing} onClick={() => setStep(1)}>
                &lt; Back
              </button>
              <button
                type="button"
                className="orion-btn orion-btn--primary"
                disabled={installing}
                onClick={handleInstallNow}
              >
                {installing ? "Installing..." : "Install Now"}
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="wiz-body">
            <div className={resultOk ? "wiz-ok" : "wiz-error"}>
              {resultOk ? <CheckCircle2 size={18} /> : <ShieldAlert size={18} />}
              <span>{resultMsg}</span>
            </div>
            <div className="wiz-footer">
              <button type="button" className="orion-btn" onClick={onClose}>
                Finish
              </button>
              {resultOk && (
                <button
                  type="button"
                  className="orion-btn orion-btn--primary"
                  onClick={() => {
                    onClose();
                    onLaunchApp(pkg.appWindowId);
                  }}
                >
                  Launch {pkg.name}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export interface OsSetupWizardAppProps {
  readonly os: OrionOsState;
  readonly onUpgradeOsFromDisc: () => { readonly ok: boolean; readonly message: string };
}

export function OsSetupWizardApp({ os, onUpgradeOsFromDisc }: OsSetupWizardAppProps) {
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [upgraded, setUpgraded] = useState(false);

  const disc = os.hardware.insertedDisc;
  const currentProfile = getOsProfile(os.osId);
  const targetProfile =
    disc?.discKind === "os_installer" && disc.osTarget ? getOsProfile(disc.osTarget) : null;

  return (
    <div className="wiz-layout">
      <aside className="wiz-sidebar">
        <Disc size={28} />
        <strong>Orion OS CD</strong>
        <small>Retail Upgrade</small>
      </aside>

      <div className="wiz-main">
        <header className="wiz-header">
          <h3>Orion OS CD-ROM Setup</h3>
          <span>
            Current: {currentProfile.displayName} ({computeTotalRamMb(os.hardware)} MB RAM)
          </span>
        </header>

        <div className="wiz-body">
          {!disc ? (
            <div className="wiz-error">
              <ShieldAlert size={18} />
              <span>
                Optical drive ({os.hardware.opticalDrive.name}) is empty. Insert an Orion OS 6.0 or 7.0 Retail Install CD at your Room 206 PC Tower Workbench first.
              </span>
            </div>
          ) : !targetProfile ? (
            <div className="wiz-error">
              <Disc size={18} />
              <span>
                Inserted disc &quot;{disc.title}&quot; is not an Orion OS installation CD.
              </span>
            </div>
          ) : (
            <>
              <p>
                Detected bootable media: <strong>{disc.title}</strong>
              </p>
              <div className="wiz-specs">
                <div>
                  <span>Target OS</span>
                  <strong>{targetProfile.displayName}</strong>
                </div>
                <div>
                  <span>Minimum RAM</span>
                  <strong className="orion-num">
                    {targetProfile.minRamMb} MB (Installed: {computeTotalRamMb(os.hardware)} MB)
                  </strong>
                </div>
                <div>
                  <span>Free Disk Required</span>
                  <strong className="orion-num">
                    {(targetProfile.minDiskBytes / 1_000_000_000).toFixed(1)} GB
                  </strong>
                </div>
              </div>
              <button
                type="button"
                className="orion-btn orion-btn--primary"
                onClick={() => {
                  const res = onUpgradeOsFromDisc();
                  setStatusMessage(res.message);
                  setUpgraded(res.ok);
                }}
              >
                <RefreshCw size={13} />
                <span>Begin In-Place Upgrade to {targetProfile.displayName}</span>
              </button>
            </>
          )}

          {statusMessage && (
            <div className={upgraded ? "wiz-ok" : "wiz-error"}>{statusMessage}</div>
          )}
        </div>
      </div>
    </div>
  );
}

export interface SystemMonitorAppProps {
  readonly os: OrionOsState;
  readonly openAppIds: readonly OrionAppId[];
}

export function SystemMonitorApp({ os, openAppIds }: SystemMonitorAppProps) {
  const perf = computeOrionPerformanceProfile(os, openAppIds);
  const ram = computeOrionRamStats(os, openAppIds);
  const disk = computeOrionDiskStats(os);
  const profile = getOsProfile(os.osId);
  const tier = CONNECTION_TIERS[os.hardware.networkCard.connectionTierId];
  const ramPct = Math.min(100, Math.round((ram.totalUsedMb / Math.max(1, ram.totalRamMb)) * 100));
  const diskPct = Math.min(100, Math.round((disk.usedBytes / Math.max(1, disk.totalBytes)) * 100));
  const isBalanced = perf.bottleneckLabel.startsWith("Balanced");

  return (
    <div className="sys-shell">
      <section className="sys-perf-banner">
        <div className="sys-perf-banner__head">
          <strong>Live Hardware Performance Benchmark</strong>
          <span className="sys-perf-tier">{perf.speedTierLabel}</span>
        </div>
        <div className="sys-perf-metrics orion-num">
          <div className="sys-perf-metric">
            <span>BIOS Boot</span>
            <strong>{(perf.bootDurationMs / 1000).toFixed(2)}s</strong>
          </div>
          <div className="sys-perf-metric">
            <span>App Launch</span>
            <strong>{perf.appLaunchDelayMs} ms</strong>
          </div>
          <div className="sys-perf-metric">
            <span>Web Load</span>
            <strong>{(perf.pageLoadTotalMs / 1000).toFixed(2)}s</strong>
          </div>
          <div className="sys-perf-metric">
            <span>Line Speed</span>
            <strong>{perf.effectiveKbps} KB/s</strong>
          </div>
        </div>
        <div
          className={
            isBalanced
              ? "sys-perf-bottleneck sys-perf-bottleneck--clear"
              : "sys-perf-bottleneck"
          }
        >
          Active Bottleneck: <strong>{perf.bottleneckLabel}</strong>
        </div>
      </section>

      <div className="sys-grid">
        <section className="sys-card">
          <h4>
            <Cpu size={14} /> Memory &amp; OS
          </h4>
          <p>
            <strong>{profile.displayName}</strong> · {os.hardware.cpu.name}
          </p>
          <div className="sys-meter">
            <div
              className={`sys-meter__fill ${ram.statusLabel === "Heavy Swapping" ? "sys-meter__fill--danger" : ""}`}
              style={{ width: `${ramPct}%` }}
            />
          </div>
          <small className="orion-num">
            {ram.totalUsedMb} MB / {ram.totalRamMb} MB ({ram.statusLabel}) ·{" "}
            {os.hardware.ramSticks.length}/{os.hardware.motherboard.ramSlots} RAM Slots
          </small>
          {os.searchMateToolbarInstalled && (
            <p className="sys-warn">SearchMate Toolbar is consuming +28 MB RAM in background!</p>
          )}
        </section>

        <section className="sys-card">
          <h4>
            <HardDrive size={14} /> Local Disk (C:)
          </h4>
          <p>
            <strong>{os.hardware.storage.name}</strong>
          </p>
          <div className="sys-meter">
            <div className="sys-meter__fill" style={{ width: `${diskPct}%` }} />
          </div>
          <small className="orion-num">
            Used: {formatBytes(disk.usedBytes)} · Free: {formatBytes(disk.freeBytes)} /{" "}
            {formatBytes(disk.totalBytes)} · {os.hardware.storage.rpm} RPM
          </small>
        </section>
      </div>

      <section className="sys-bom">
        <h4>Installed Physical Hardware Manifest</h4>
        <div className="sys-bom__rows">
          <div>
            <span>Motherboard</span>
            <strong>{os.hardware.motherboard.name}</strong>
          </div>
          <div>
            <span>Processor</span>
            <strong className="orion-num">
              {os.hardware.cpu.name} ({os.hardware.cpu.clockMhz} MHz)
            </strong>
          </div>
          <div>
            <span>Memory Sticks</span>
            <strong>{os.hardware.ramSticks.map((s) => s.name).join(" + ")}</strong>
          </div>
          <div>
            <span>Network Card</span>
            <strong>
              {os.hardware.networkCard.name} ({tier?.displayName ?? os.hardware.networkCard.speedLabel})
            </strong>
          </div>
          <div>
            <span>Sound Card</span>
            <strong>{os.hardware.soundCard.name}</strong>
          </div>
          <div>
            <span>Optical Drive</span>
            <strong>
              {os.hardware.opticalDrive.name} · Disc: {os.hardware.insertedDisc?.title ?? "Empty"}
            </strong>
          </div>
          <div>
            <span>Monitor</span>
            <strong>{os.hardware.monitor.name}</strong>
          </div>
        </div>
        {os.ownership === "personal" && (
          <p className="sys-tip">
            To swap physical hardware parts, Shut Down Orion first, step away, and open the{" "}
            <strong>PC Tower Workbench</strong> at your Room 206 Oak Desk.
          </p>
        )}
      </section>
    </div>
  );
}

export interface ControlPanelAppProps {
  readonly os: OrionOsState;
  readonly onSetWallpaper: (wallpaperId: OrionOsState["wallpaperId"]) => void;
  readonly onToggleSound: () => void;
  readonly onToggleNetwork: () => void;
}

export function ControlPanelApp({
  os,
  onSetWallpaper,
  onToggleSound,
  onToggleNetwork,
}: ControlPanelAppProps) {
  const wallpapers: readonly {
    readonly id: OrionOsState["wallpaperId"];
    readonly label: string;
    readonly swatch: string;
  }[] = [
    {
      id: "petrol",
      label: "Orion Petrol 2005",
      swatch: "radial-gradient(circle at 22% 20%, #4b8ea3 0%, #1c4154 55%, #0e222e 100%)",
    },
    {
      id: "harbor",
      label: "Harbor Teal 4.8",
      swatch: "linear-gradient(155deg, #2d7378 0%, #194850 58%, #0e282e 100%)",
    },
    {
      id: "canal_bliss",
      label: "Alderbrook Ridge 6.0",
      swatch: "linear-gradient(180deg, #3c7ec2 0%, #86bce0 48%, #478a47 52%, #24522a 100%)",
    },
    {
      id: "lumen",
      label: "Lumen Glass 7.0",
      swatch: "radial-gradient(circle at 75% 22%, #6ec5e8 0%, #1c5380 48%, #0c1b33 100%)",
    },
    {
      id: "sand",
      label: "Cedar Dusk Sand",
      swatch: "linear-gradient(155deg, #9c7e58 0%, #634d38 58%, #2e241b 100%)",
    },
  ];

  return (
    <div className="cp-shell">
      <h4>
        <Settings size={14} /> Desktop Appearance &amp; Wallpaper
      </h4>
      <div className="cp-wp-grid">
        {wallpapers.map((wp) => (
          <button
            key={wp.id}
            type="button"
            className={os.wallpaperId === wp.id ? "cp-wp-card cp-wp-card--active" : "cp-wp-card"}
            onClick={() => onSetWallpaper(wp.id)}
          >
            <span className="cp-wp-swatch" style={{ background: wp.swatch }} />
            <span>{wp.label}</span>
          </button>
        ))}
      </div>

      <h4>
        <Wifi size={14} /> Network &amp; Audio Devices
      </h4>
      <div className="cp-grid">
        <button type="button" className="orion-btn" onClick={onToggleNetwork}>
          <Wifi size={13} />
          <span>{os.networkConnected ? "Disconnect Network" : "Connect Network"}</span>
        </button>
        <button type="button" className="orion-btn" onClick={onToggleSound}>
          {os.soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
          <span>OS Sound Effects: {os.soundEnabled ? "Enabled" : "Muted"}</span>
        </button>
      </div>
    </div>
  );
}

export interface AddRemoveProgramsAppProps {
  readonly os: OrionOsState;
  readonly onUninstall: (softwareId: OrionSoftwareId) => {
    readonly ok: boolean;
    readonly message: string;
  };
}

export function AddRemoveProgramsApp({ os, onUninstall }: AddRemoveProgramsAppProps) {
  const [notice, setNotice] = useState<string | null>(null);
  const entries = Object.values(os.installed).filter(
    (rec): rec is NonNullable<typeof rec> => Boolean(rec && !rec.portable),
  );

  return (
    <div className="ar-shell">
      <p className="ar-hint">
        Installed programs registered in Orion OS. Portable apps extracted from <code>.zip</code> archives run directly from folders and do not appear here.
      </p>
      {notice && <div className="wiz-ok">{notice}</div>}
      <div className="ar-list">
        {entries.map((rec) => (
          <div key={rec.softwareId} className="ar-row">
            <div>
              <strong>
                {rec.name} v{rec.version}
              </strong>
              <small className="orion-num">
                {rec.installPath.replace(/\//g, "\\")} · {formatBytes(rec.diskBytes)}
              </small>
            </div>
            <button
              type="button"
              className="orion-btn"
              disabled={rec.softwareId === "soft_voyager_2" || rec.softwareId === "soft_mailbox"}
              onClick={() => {
                const res = onUninstall(rec.softwareId);
                setNotice(res.message);
              }}
            >
              Uninstall
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export interface TrashAppProps {
  readonly os: OrionOsState;
  readonly onRestore: (path: string) => void;
  readonly onEmptyTrash: () => void;
}

export function TrashApp({ os, onRestore, onEmptyTrash }: TrashAppProps) {
  const trashed = os.vfs.filter((n) => n.trashed);
  return (
    <div className="fe-shell">
      <div className="mb-toolbar">
        <div className="mb-brand">
          <Trash2 size={14} />
          <strong>Orion Trash ({trashed.length} item(s))</strong>
        </div>
        <button
          type="button"
          className="orion-btn"
          disabled={trashed.length === 0}
          onClick={onEmptyTrash}
        >
          Empty Trash
        </button>
      </div>
      <div className="ar-shell">
        {trashed.length === 0 ? (
          <p className="fe-empty">Trash is empty.</p>
        ) : (
          <div className="ar-list">
            {trashed.map((node) => (
              <div key={node.path} className="ar-row">
                <div>
                  <strong>{node.name}</strong>
                  <small className="orion-num">{formatBytes(node.sizeBytes)}</small>
                </div>
                <button type="button" className="orion-btn" onClick={() => onRestore(node.path)}>
                  <RotateCcw size={12} />
                  <span>Restore</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
