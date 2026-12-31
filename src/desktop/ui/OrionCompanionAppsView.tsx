import { useEffect, useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  CloudRain,
  Disc,
  Download,
  FileArchive,
  Music,
  Pause,
  Play,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Terminal as TerminalIcon,
  Wind,
} from "lucide-react";

import { PHOTO_GALLERY_CATALOG, type PhotoGalleryItem } from "../../computer/internet2005";
import {
  checkOrionSoftwareCompatibility,
  executeOrionTerminalCommand,
  type OrionOsState,
  type OrionVfsNode,
} from "../../computer/orionSoftwareSuite";
import { CONNECTION_TIERS } from "../../computer/progressiveInternet";
import { RETROAMP_TRACKS, playRetroAmpStep } from "./orionAudio";

export interface FlashFetchAppProps {
  readonly os: OrionOsState;
  readonly onTogglePause: (taskId: string) => void;
  readonly onOpenCompletedFile: (fileName: string) => void;
  readonly onOpenDownloadHub: () => void;
}

export function FlashFetchApp({
  os,
  onTogglePause,
  onOpenCompletedFile,
  onOpenDownloadHub,
}: FlashFetchAppProps) {
  const tier = CONNECTION_TIERS[os.hardware.networkCard.connectionTierId];
  const hasBoost = Boolean(os.installed.soft_flashfetch);
  const baseBytesPerMin = tier?.bytesPerGameMinute ?? 260_000;
  const effectiveBytesPerMin = Math.round(baseBytesPerMin * (hasBoost ? 1.35 : 1));
  const kbPerMin = Math.round(effectiveBytesPerMin / 1024);

  return (
    <div className="ff-shell">
      <div className="ff-header">
        <div>
          <strong className="ff-header__title">
            <Download size={14} /> FlashFetch 3.1 Download Manager
          </strong>
          <small className="orion-num">
            Line: {tier?.displayName ?? os.hardware.networkCard.speedLabel} (~{kbPerMin} KB/min)
            {hasBoost ? " · +35% Multi-Stream Boost" : ""}
          </small>
        </div>
        <button type="button" className="orion-btn" onClick={onOpenDownloadHub}>
          Browse DownloadHub
        </button>
      </div>

      {os.downloads.length === 0 ? (
        <p className="fe-empty">
          No downloads queued yet. Visit DownloadHub, PulseWeb, or MyPlace in Voyager Browser to
          queue installers or ZIP archives.
        </p>
      ) : (
        <div className="ff-list">
          {os.downloads.map((task) => {
            const pct = Math.min(
              100,
              Math.round((task.downloadedBytes / Math.max(1, task.totalBytes)) * 100),
            );
            const remainingBytes = Math.max(0, task.totalBytes - task.downloadedBytes);
            const estMinutes = Math.max(
              1,
              Math.ceil(remainingBytes / Math.max(1, Math.min(effectiveBytesPerMin, task.sourceMaxBytesPerMin))),
            );
            return (
              <div key={task.taskId} className="ff-row">
                <div className="ff-row__top">
                  <strong>{task.fileName}</strong>
                  <span className="orion-num">
                    {pct}% · {(task.downloadedBytes / 1_000_000).toFixed(2)} /{" "}
                    {(task.totalBytes / 1_000_000).toFixed(2)} MB · {task.status.toUpperCase()}
                  </span>
                </div>
                <div className="sys-meter">
                  <div className="sys-meter__fill" style={{ width: `${pct}%` }} />
                </div>
                <div className="ff-row__actions">
                  {task.status === "completed" ? (
                    <button
                      type="button"
                      className="orion-btn orion-btn--primary"
                      onClick={() => onOpenCompletedFile(task.fileName)}
                    >
                      Open / Install {task.fileName}
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="orion-btn"
                        onClick={() => onTogglePause(task.taskId)}
                      >
                        {task.status === "downloading" ? (
                          <>
                            <Pause size={12} /> <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <Play size={12} /> <span>Resume</span>
                          </>
                        )}
                      </button>
                      <span className="ff-row__eta orion-num">
                        {task.status === "downloading"
                          ? `Est. ~${estMinutes} game min left`
                          : "Paused — resumes from saved bytes"}
                      </span>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export interface RetroAmpAppProps {
  readonly os: OrionOsState;
  readonly initialTrackId?: string | null;
  readonly onPlaybackChange?: (trackId: string | null) => void;
}

export function RetroAmpApp({ os, initialTrackId, onPlaybackChange }: RetroAmpAppProps) {
  const availableTrackIds = new Set(
    os.vfs
      .filter((n) => !n.trashed && n.kind === "audio" && n.trackId)
      .map((n) => n.trackId!),
  );
  const hasLucaCd = os.hardware.insertedDisc?.partId === "hw_disc_luca_mix";
  if (hasLucaCd) {
    availableTrackIds.add("track_ridge_dusk");
  }

  const playlist = RETROAMP_TRACKS.filter((t) => availableTrackIds.has(t.trackId));
  const fallbackList = playlist.length > 0 ? playlist : [RETROAMP_TRACKS[0]];

  const initialIdx = initialTrackId
    ? Math.max(0, fallbackList.findIndex((t) => t.trackId === initialTrackId))
    : 0;
  const [trackIndex, setTrackIndex] = useState(initialIdx);
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(0);

  const safeIndex = trackIndex % fallbackList.length;
  const currentTrack = fallbackList[safeIndex];

  useEffect(() => {
    if (onPlaybackChange) {
      onPlaybackChange(playing && os.soundEnabled ? currentTrack.trackId : null);
    }
    if (!playing) return;
    const msPerStep = Math.max(220, Math.round(60000 / currentTrack.bpm / 2));
    const timer = window.setInterval(() => {
      setStep((prev) => {
        const next = prev + 1;
        if (!onPlaybackChange) {
          playRetroAmpStep(currentTrack, next, os.soundEnabled);
        }
        return next;
      });
    }, msPerStep);
    return () => window.clearInterval(timer);
  }, [playing, currentTrack, os.soundEnabled, onPlaybackChange]);

  useEffect(() => {
    return () => {
      onPlaybackChange?.(null);
    };
  }, [onPlaybackChange]);

  const elapsedSec = Math.floor(step * 0.35) % 180;
  const elapsedLabel = `${String(Math.floor(elapsedSec / 60)).padStart(2, "0")}:${String(
    elapsedSec % 60,
  ).padStart(2, "0")}`;

  const bars = Array.from({ length: 14 }, (_, idx) =>
    playing ? 18 + ((step * 19 + idx * 29 + (idx % 3) * 11) % 78) : 10,
  );

  return (
    <div className="ra-shell">
      <div className="ra-deck">
        <div className="ra-deck__top">
          <span className="ra-brand">RETROAMP 2.3</span>
          <span className="ra-spec-pills orion-num">
            <span>{os.hardware.soundCard.richAudio ? "192 kbps" : "128 kbps"}</span>
            <span>44 kHz</span>
            <span>STEREO</span>
          </span>
        </div>

        <div className="ra-screen">
          <div className="ra-led orion-num">{elapsedLabel}</div>
          <div className="ra-meta">
            <div className="ra-meta__title">
              <Music size={13} />
              <strong>{currentTrack.title}</strong>
            </div>
            <span>
              {currentTrack.artist} · {currentTrack.durationLabel}
            </span>
            <small>
              {os.hardware.soundCard.name}
              {os.hardware.soundCard.richAudio ? " · 24-Bit Rich EQ" : " · 16-Bit"}
            </small>
          </div>
          <div className="ra-eq" aria-hidden="true">
            {bars.map((height, idx) => (
              <span key={idx} style={{ height: `${height}%` }} />
            ))}
          </div>
        </div>

        <div className="ra-controls">
          <button
            type="button"
            className="ra-btn"
            onClick={() => {
              setStep(0);
              setTrackIndex((prev) => (prev - 1 + fallbackList.length) % fallbackList.length);
            }}
            title="Previous track"
          >
            <SkipBack size={13} />
          </button>
          <button
            type="button"
            className="ra-btn ra-btn--play"
            onClick={() => setPlaying((prev) => !prev)}
          >
            {playing ? <Pause size={13} /> : <Play size={13} />}
            <span>{playing ? "Pause" : "Play"}</span>
          </button>
          <button
            type="button"
            className="ra-btn"
            onClick={() => {
              setStep(0);
              setTrackIndex((prev) => (prev + 1) % fallbackList.length);
            }}
            title="Next track"
          >
            <SkipForward size={13} />
          </button>
          {hasLucaCd && (
            <span className="ra-cd-badge">
              <Disc size={11} /> CD-R Mounted
            </span>
          )}
        </div>
      </div>

      <div className="ra-playlist">
        <div className="ra-playlist__head">
          <strong>PLAYLIST EDITOR</strong>
          <span className="orion-num">{fallbackList.length} track(s)</span>
        </div>
        {fallbackList.map((tr, idx) => (
          <button
            key={tr.trackId}
            type="button"
            className={idx === safeIndex ? "ra-track ra-track--active" : "ra-track"}
            onClick={() => {
              setStep(0);
              setTrackIndex(idx);
              setPlaying(true);
            }}
          >
            <span>
              {idx + 1}. {tr.title} — {tr.artist}
            </span>
            <small className="orion-num">{tr.durationLabel}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

export interface PhotoBoxAppProps {
  readonly os: OrionOsState;
  readonly initialImageId?: string | null;
}

type DarkroomTone = "natural" | "warm35" | "bw";

function PhotoSceneArt({ photo }: { readonly photo: PhotoGalleryItem }) {
  switch (photo.motif) {
    case "motel_window":
      return (
        <svg viewBox="0 0 320 180" className="pb-scene-svg" aria-hidden="true">
          <rect x="0" y="122" width="320" height="58" fill="#0d1520" opacity="0.72" />
          <rect x="34" y="54" width="66" height="68" fill="#121e2d" opacity="0.85" />
          <rect x="44" y="68" width="22" height="24" fill="#f0b663" opacity="0.78" />
          <rect x="70" y="68" width="18" height="24" fill="#e09a47" opacity="0.52" />
          <circle cx="242" cy="64" r="24" fill="#f4bc68" opacity="0.18" />
          <circle cx="242" cy="64" r="7" fill="#ffd995" opacity="0.92" />
          <rect x="240" y="68" width="4" height="56" fill="#0f1824" />
          <line x1="160" y1="0" x2="160" y2="180" stroke="#080d14" strokeWidth="5" opacity="0.55" />
          <line x1="0" y1="106" x2="320" y2="106" stroke="#080d14" strokeWidth="4" opacity="0.5" />
        </svg>
      );
    case "lantern_cafe":
      return (
        <svg viewBox="0 0 320 180" className="pb-scene-svg" aria-hidden="true">
          <circle cx="96" cy="54" r="46" fill="#f7c97a" opacity="0.22" />
          <circle cx="96" cy="54" r="14" fill="#ffdf9c" opacity="0.85" />
          <line x1="96" y1="0" x2="96" y2="40" stroke="#24160e" strokeWidth="3" />
          <rect x="0" y="132" width="320" height="48" fill="#1f130c" opacity="0.82" />
          <path d="M188 134 h44 l-5 24 h-34 z" fill="#f0dfc6" opacity="0.88" />
          <path d="M204 124 q-6 -12 4 -24 q8 -10 -2 -22" fill="none" stroke="#fff3db" strokeWidth="2.5" opacity="0.55" />
          <path d="M216 124 q6 -10 -3 -20 q-6 -9 4 -20" fill="none" stroke="#fff3db" strokeWidth="2" opacity="0.4" />
        </svg>
      );
    case "cedar_mist":
      return (
        <svg viewBox="0 0 320 180" className="pb-scene-svg" aria-hidden="true">
          <path d="M0 116 L46 68 L84 108 L138 52 L192 106 L252 62 L320 114 L320 180 L0 180 Z" fill="#10211f" opacity="0.78" />
          <ellipse cx="160" cy="126" rx="185" ry="26" fill="#dce6dd" opacity="0.25" />
          <ellipse cx="90" cy="144" rx="140" ry="18" fill="#eef4ea" opacity="0.22" />
          <rect x="0" y="148" width="320" height="32" fill="#0d1817" opacity="0.85" />
          <line x1="20" y1="164" x2="300" y2="164" stroke="#d9c29c" strokeWidth="2" strokeDasharray="16 14" opacity="0.55" />
        </svg>
      );
    case "neon_rain":
    default:
      return (
        <svg viewBox="0 0 320 180" className="pb-scene-svg" aria-hidden="true">
          <rect x="58" y="34" width="128" height="34" rx="4" fill="#2a101c" stroke="#ff7a6b" strokeWidth="2.5" />
          <text x="122" y="56" textAnchor="middle" fill="#ffc48c" fontSize="13" fontWeight="700" letterSpacing="2">
            CEDARWAY
          </text>
          <rect x="0" y="114" width="320" height="66" fill="#0d0c16" opacity="0.82" />
          <ellipse cx="124" cy="148" rx="74" ry="16" fill="#f58352" opacity="0.26" />
          <ellipse cx="124" cy="148" rx="48" ry="8" fill="#ff9678" opacity="0.34" />
          <line x1="220" y1="12" x2="210" y2="48" stroke="#c8d4f0" strokeWidth="1" opacity="0.32" />
          <line x1="264" y1="26" x2="254" y2="62" stroke="#c8d4f0" strokeWidth="1" opacity="0.28" />
          <line x1="42" y1="18" x2="32" y2="54" stroke="#c8d4f0" strokeWidth="1" opacity="0.25" />
        </svg>
      );
  }
}

export function PhotoBoxApp({ os, initialImageId }: PhotoBoxAppProps) {
  const compatErrors = checkOrionSoftwareCompatibility(os, "soft_photobox");
  const isInstalled = Boolean(os.installed.soft_photobox);

  const vfsImageIds = new Set(
    os.vfs
      .filter((n) => !n.trashed && n.kind === "image" && n.imageId)
      .map((n) => n.imageId!),
  );
  const availablePhotos = PHOTO_GALLERY_CATALOG.filter((p) => vfsImageIds.has(p.imageId));
  const [selectedId, setSelectedId] = useState(
    initialImageId ?? availablePhotos[0]?.imageId ?? PHOTO_GALLERY_CATALOG[0].imageId,
  );
  const [darkroomContrast, setDarkroomContrast] = useState(106);
  const [exposure, setExposure] = useState(100);
  const [tone, setTone] = useState<DarkroomTone>("natural");

  if (!isInstalled || compatErrors.length > 0) {
    return (
      <div className="pb-blocked">
        <Camera size={28} />
        <h3>PhotoBox Studio 3.0 — System Requirement Gate</h3>
        <p>
          Viewing high-resolution 35mm darkroom scans (such as Amara&apos;s Roll #14) requires{" "}
          <strong>Orion OS 6.0+</strong> and at least <strong>768 MB RAM</strong>, plus installing
          PhotoBox 3.0 from DownloadHub.
        </p>
        {compatErrors.length > 0 && (
          <ul>
            {compatErrors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  const activePhoto =
    availablePhotos.find((p) => p.imageId === selectedId) ?? availablePhotos[0];

  const toneFilter =
    tone === "warm35"
      ? "sepia(24%) saturate(118%)"
      : tone === "bw"
        ? "grayscale(100%)"
        : "";

  return (
    <div className="pb-shell">
      <aside className="pb-thumbs">
        <strong>C:\Pictures ({availablePhotos.length})</strong>
        {availablePhotos.map((photo, idx) => (
          <button
            key={photo.imageId}
            type="button"
            className={
              photo.imageId === activePhoto?.imageId ? "pb-thumb pb-thumb--active" : "pb-thumb"
            }
            onClick={() => setSelectedId(photo.imageId)}
          >
            <span
              className="pb-thumb__swatch"
              style={{
                background: `linear-gradient(135deg, ${photo.palette[0]}, ${photo.palette[1]}, ${photo.palette[2]})`,
              }}
            />
            <div>
              <strong>
                {String(idx + 1).padStart(2, "0")} · {photo.title}
              </strong>
              <small>{photo.dateLabel}</small>
            </div>
          </button>
        ))}
      </aside>
      {activePhoto && (
        <section className="pb-viewer">
          <div className="pb-film-strip">
            <div className="pb-sprockets" aria-hidden="true">
              {Array.from({ length: 12 }, (_, i) => (
                <span key={i} />
              ))}
            </div>
            <div
              className="pb-film-frame"
              style={{
                background: `linear-gradient(155deg, ${activePhoto.palette[0]} 0%, ${activePhoto.palette[1]} 58%, ${activePhoto.palette[2]} 100%)`,
                filter: `contrast(${darkroomContrast}%) brightness(${exposure}%) ${toneFilter}`.trim(),
              }}
            >
              <PhotoSceneArt photo={activePhoto} />
              <div className="pb-film-grain" />
              <div className="pb-film-stamp orion-num">35MM · {activePhoto.dateLabel}</div>
              <div className="pb-film-caption">
                <h3>{activePhoto.title}</h3>
                <p>{activePhoto.caption}</p>
              </div>
            </div>
            <div className="pb-sprockets" aria-hidden="true">
              {Array.from({ length: 12 }, (_, i) => (
                <span key={i} />
              ))}
            </div>
          </div>

          <div className="pb-controls">
            <div className="pb-meta-spec">{activePhoto.cameraSpec}</div>
            <div className="pb-sliders">
              <label>
                <span className="orion-num">Contrast {darkroomContrast}%</span>
                <input
                  type="range"
                  min={80}
                  max={145}
                  value={darkroomContrast}
                  onChange={(e) => setDarkroomContrast(Number(e.target.value))}
                />
              </label>
              <label>
                <span className="orion-num">Exposure {exposure}%</span>
                <input
                  type="range"
                  min={75}
                  max={130}
                  value={exposure}
                  onChange={(e) => setExposure(Number(e.target.value))}
                />
              </label>
              <div className="pb-tones">
                {(
                  [
                    ["natural", "Natural"],
                    ["warm35", "Warm 35mm"],
                    ["bw", "B&W"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    className={tone === id ? "pb-tone-btn pb-tone-btn--active" : "pb-tone-btn"}
                    onClick={() => setTone(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export interface ZipMateAppProps {
  readonly os: OrionOsState;
  readonly onExtractArchive: (archivePath: string) => {
    readonly ok: boolean;
    readonly message: string;
    readonly extractedNames: readonly string[];
  };
}

export function ZipMateApp({ os, onExtractArchive }: ZipMateAppProps) {
  const [report, setReport] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<readonly string[]>([]);
  const archives: readonly OrionVfsNode[] = os.vfs.filter(
    (n) => !n.trashed && n.kind === "archive",
  );

  return (
    <div className="ar-shell">
      <div className="mb-toolbar">
        <strong className="ff-header__title">
          <FileArchive size={14} /> ZipMate 4.0 Archive Extractor
        </strong>
        <span className="orion-num">{archives.length} archive(s) found</span>
      </div>

      {report && (
        <div className="wiz-ok">
          <div>
            <strong>{report}</strong>
            {extracted.length > 0 && (
              <ul>
                {extracted.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {archives.length === 0 ? (
        <p className="fe-empty">
          No <code>.zip</code> files in your folders yet. Download Amara&apos;s Roll #14 ZIP,
          Luca&apos;s Mixtape ZIP, or Portable ZipMate from Voyager Browser!
        </p>
      ) : (
        <div className="ar-list">
          {archives.map((zip) => (
            <div key={zip.path} className="ar-row">
              <div className="ar-row__info">
                <strong>{zip.name}</strong>
                <small className="orion-num">
                  {zip.path.replace(/\//g, "\\")} · {zip.archivePayload?.length ?? 0} file(s) ·{" "}
                  {(zip.sizeBytes / 1_000_000).toFixed(2)} MB
                </small>
                {zip.archivePayload && zip.archivePayload.length > 0 && (
                  <div className="ar-row__contents">
                    {zip.archivePayload.map((item) => (
                      <span key={item.name} className="ar-file-chip">
                        {item.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <button
                type="button"
                className="orion-btn orion-btn--primary"
                onClick={() => {
                  const res = onExtractArchive(zip.path);
                  setReport(res.message);
                  setExtracted(res.extractedNames);
                }}
              >
                Extract All
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export interface WeatherBuddyAppProps {
  readonly os: OrionOsState;
  readonly weatherLabel: string;
  readonly temperatureC: number;
  readonly onOpenSafeSweep: () => void;
}

export function WeatherBuddyApp({
  os,
  weatherLabel,
  temperatureC,
  onOpenSafeSweep,
}: WeatherBuddyAppProps) {
  return (
    <div className="wb-shell">
      <div className="wb-hero">
        <div className="wb-hero__icon">
          <CloudRain size={32} />
        </div>
        <div>
          <h3>Alderbrook Ridge Weather</h3>
          <strong className="orion-num">
            {temperatureC}°C · {weatherLabel}
          </strong>
          <small>Cedarway Motel Elevation · October 2005 Live Feed</small>
        </div>
      </div>

      <div className="wb-forecast orion-num">
        <div className="wb-forecast__cell">
          <span>Morning</span>
          <strong>{temperatureC - 2}°C</strong>
          <small>Cedar Mist</small>
        </div>
        <div className="wb-forecast__cell">
          <span>Afternoon</span>
          <strong>{temperatureC}°C</strong>
          <small>{weatherLabel}</small>
        </div>
        <div className="wb-forecast__cell">
          <span>Tonight</span>
          <strong>{temperatureC - 4}°C</strong>
          <small>
            <Wind size={10} /> Coastal Fog
          </small>
        </div>
      </div>

      {os.searchMateToolbarInstalled ? (
        <div className="wiz-error">
          <div>
            <strong>SearchMate Toolbar Active</strong>
            <p>
              WeatherBuddy&apos;s Recommended setup installed SearchMate Toolbar into Voyager
              Browser (+28 MB RAM).
            </p>
            <button type="button" className="orion-btn" onClick={onOpenSafeSweep}>
              Clean with SafeSweep 2.1
            </button>
          </div>
        </div>
      ) : (
        <div className="wiz-ok">
          <CheckCircle2 size={15} />
          <span>Clean Custom installation — zero bundled toolbars active.</span>
        </div>
      )}
    </div>
  );
}

export interface SafeSweepAppProps {
  readonly os: OrionOsState;
  readonly onRunClean: () => { readonly removedCount: number; readonly report: readonly string[] };
}

export function SafeSweepApp({ os, onRunClean }: SafeSweepAppProps) {
  const [scanning, setScanning] = useState(false);
  const [lastReport, setLastReport] = useState<readonly string[] | null>(null);
  const threatCount =
    (os.searchMateToolbarInstalled ? 1 : 0) + (os.browserHomepage !== "findit.local" ? 1 : 0);

  const handleScan = (): void => {
    setScanning(true);
    window.setTimeout(() => {
      const res = onRunClean();
      setLastReport(res.report);
      setScanning(false);
    }, 450);
  };

  return (
    <div className="ss-shell">
      <div className={threatCount > 0 ? "ss-head ss-head--warn" : "ss-head"}>
        <ShieldCheck size={28} />
        <div>
          <h3>SafeSweep Cleaner 2.1</h3>
          <span>
            {threatCount > 0
              ? `Detected ${threatCount} unwanted browser modification(s)!`
              : "System looks clean — no adware toolbars or homepage hijackers detected."}
          </span>
        </div>
      </div>

      {scanning && (
        <div className="wiz-copying">
          <div className="wiz-copying__bar" />
          <span>Scanning Voyager toolbars, registry keys, and startup entries...</span>
        </div>
      )}

      <button
        type="button"
        className="orion-btn orion-btn--primary"
        disabled={scanning}
        onClick={handleScan}
      >
        {scanning ? "Scanning System..." : "Scan & Scrub System Now"}
      </button>

      {lastReport && (
        <div className="ss-log">
          {lastReport.map((line) => (
            <div key={line}>✓ {line}</div>
          ))}
        </div>
      )}
    </div>
  );
}

export interface OrionTerminalAppProps {
  readonly os: OrionOsState;
  readonly currentDay: number;
  readonly currentGameMinute: number;
  readonly onUpdateOs: (nextOs: OrionOsState) => void;
}

const TERMINAL_QUICK_CMDS = ["help", "sysinfo", "ipconfig", "dir", "tracert nightboard.local"];

export function OrionTerminalApp({
  os,
  currentDay,
  currentGameMinute,
  onUpdateOs,
}: OrionTerminalAppProps) {
  const [cwd, setCwd] = useState("C:/Downloads");
  const [input, setInput] = useState("");
  const [cmdHistory, setCmdHistory] = useState<readonly string[]>([]);
  const [historyCursor, setHistoryCursor] = useState<number>(-1);
  const [lines, setLines] = useState<readonly string[]>([
    "Orion Command Interpreter [Version 5.0.2005]",
    "Type HELP for commands (DIR, CD, TYPE, UNZIP, IPCONFIG, PING, TRACERT, NETSTAT, SYSINFO).",
    "",
  ]);
  const outputRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = outputRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [lines.length]);

  const runCommand = (rawCmd: string): void => {
    const trimmed = rawCmd.trim();
    const res = executeOrionTerminalCommand(os, cwd, rawCmd, currentDay, currentGameMinute);
    if (res.updatedOs) {
      onUpdateOs(res.updatedOs);
    }
    setCwd(res.nextCwd);
    if (trimmed) {
      setCmdHistory((prev) => [trimmed, ...prev.slice(0, 24)]);
    }
    setHistoryCursor(-1);
    if (res.clearScreen) {
      setLines([]);
    } else {
      setLines((prev) => [
        ...prev.slice(-80),
        `${cwd.replace(/\//g, "\\")}> ${rawCmd}`,
        ...res.lines,
      ]);
    }
    setInput("");
  };

  const handleSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
    runCommand(input);
  };

  return (
    <div className="term-shell">
      <div className="term-head">
        <TerminalIcon size={13} />
        <span>Orion Command Prompt — {cwd.replace(/\//g, "\\")}</span>
      </div>
      <div className="term-chips">
        {TERMINAL_QUICK_CMDS.map((cmd) => (
          <button
            key={cmd}
            type="button"
            className="term-chip"
            onClick={() => runCommand(cmd)}
          >
            {cmd}
          </button>
        ))}
      </div>
      <div ref={outputRef} className="term-output">
        {lines.map((line, idx) => (
          <pre key={idx}>{line}</pre>
        ))}
      </div>
      <form className="term-input-row" onSubmit={handleSubmit}>
        <span>{cwd.replace(/\//g, "\\")}&gt;</span>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowUp" && cmdHistory.length > 0) {
              e.preventDefault();
              const nextCursor = Math.min(cmdHistory.length - 1, historyCursor + 1);
              setHistoryCursor(nextCursor);
              setInput(cmdHistory[nextCursor]);
            } else if (e.key === "ArrowDown") {
              e.preventDefault();
              if (historyCursor <= 0) {
                setHistoryCursor(-1);
                setInput("");
              } else {
                const nextCursor = historyCursor - 1;
                setHistoryCursor(nextCursor);
                setInput(cmdHistory[nextCursor]);
              }
            }
          }}
          placeholder="help | sysinfo | ipconfig | tracert nightboard.local"
          autoFocus
        />
      </form>
    </div>
  );
}
