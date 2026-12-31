import { useState } from "react";
import {
  Camera,
  CheckCircle2,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";

import type {
  BidBayVisualKind,
  OwnedBidBayFlipItem,
} from "../../computer/onlineWork2005";
import { playOrionSfx } from "../../desktop/ui/orionAudio";

export interface DeskRestorationModalProps {
  readonly flipInventory: readonly OwnedBidBayFlipItem[];
  readonly onCompleteRestoration: (flipId: string, qualityBonusPct: number) => void;
  readonly onClose: () => void;
}

const GRIME_SPOTS: readonly {
  readonly id: string;
  readonly cx: number;
  readonly cy: number;
  readonly r: number;
  readonly label: string;
}[] = [
  { id: "g1", cx: 112, cy: 86, r: 19, label: "Sticker residue" },
  { id: "g2", cx: 218, cy: 76, r: 17, label: "Dust film" },
  { id: "g3", cx: 158, cy: 148, r: 21, label: "Fingerprint smudge" },
  { id: "g4", cx: 248, cy: 140, r: 16, label: "Corner scuff" },
];

function ItemVisualGraphic({
  visualKind,
  wipedIds,
  onWipeSpot,
  flashOn,
}: {
  readonly visualKind: BidBayVisualKind;
  readonly wipedIds: readonly string[];
  readonly onWipeSpot: (id: string) => void;
  readonly flashOn: boolean;
}) {
  return (
    <div className={`restore-canvas ${flashOn ? "restore-canvas--flash" : ""}`}>
      <svg
        viewBox="0 0 360 220"
        className="restore-svg"
        role="img"
        aria-label="Physical item on Room 206 desk mat"
      >
        <defs>
          <linearGradient id="matGrid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#26332c" />
            <stop offset="100%" stopColor="#19231e" />
          </linearGradient>
        </defs>
        <rect x="6" y="6" width="348" height="208" rx="10" fill="url(#matGrid)" stroke="#4c6b5a" strokeWidth="1.5" />
        {/* Desk cutting mat measurement ticks */}
        {[40, 80, 120, 160, 200, 240, 280, 320].map((x) => (
          <line key={x} x1={x} y1="16" x2={x} y2="204" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
        ))}
        {[50, 90, 130, 170].map((y) => (
          <line key={y} x1="16" y1={y} x2="344" y2={y} stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
        ))}

        {/* Item Art by Visual Kind */}
        {visualKind === "cd_case" && (
          <g>
            <rect x="86" y="34" width="188" height="152" rx="6" fill="#233754" stroke="#9ec5eb" strokeWidth="2.5" />
            <rect x="86" y="34" width="22" height="152" fill="#162233" />
            <circle cx="190" cy="110" r="46" fill="#3a5c8a" stroke="#d4e6f8" strokeWidth="2" />
            <circle cx="190" cy="110" r="13" fill="#162233" />
            <text x="190" y="172" textAnchor="middle" fill="#e6f0fb" fontSize="11" fontFamily="monospace">
              BLUE NOTE · 1994 EDITION
            </text>
          </g>
        )}

        {visualKind === "camera_35mm" && (
          <g>
            <rect x="76" y="54" width="208" height="118" rx="12" fill="#252930" stroke="#9ca7b8" strokeWidth="2.5" />
            <rect x="76" y="54" width="208" height="32" rx="8" fill="#adb7c6" />
            <rect x="96" y="42" width="44" height="14" rx="4" fill="#8b96a6" />
            <circle cx="188" cy="118" r="38" fill="#14181f" stroke="#d3dbe6" strokeWidth="4" />
            <circle cx="188" cy="118" r="22" fill="#264059" stroke="#7fb2e6" strokeWidth="2" />
            <rect x="234" y="64" width="28" height="14" rx="3" fill="#f2e6c9" />
          </g>
        )}

        {visualKind === "walkman_tape" && (
          <g>
            <rect x="108" y="32" width="144" height="158" rx="10" fill="#aeb7c4" stroke="#eef3f8" strokeWidth="2.5" />
            <rect x="124" y="52" width="112" height="66" rx="5" fill="#1c2430" stroke="#6f7d8f" strokeWidth="2" />
            <circle cx="154" cy="85" r="13" fill="#3a4759" stroke="#dce5f0" strokeWidth="2" />
            <circle cx="206" cy="85" r="13" fill="#3a4759" stroke="#dce5f0" strokeWidth="2" />
            <rect x="132" y="136" width="96" height="18" rx="3" fill="#2d3a4b" />
            <text x="180" y="149" textAnchor="middle" fill="#f2be72" fontSize="10" fontFamily="monospace">
              WM-FX STEREO
            </text>
          </g>
        )}

        {visualKind === "retro_cartridge" && (
          <g>
            <rect x="96" y="34" width="168" height="152" rx="10" fill="#6b7280" stroke="#d1d5db" strokeWidth="2.5" />
            <rect x="116" y="52" width="128" height="84" rx="4" fill="#2b2142" stroke="#f2be72" strokeWidth="2" />
            <text x="180" y="92" textAnchor="middle" fill="#fff3d6" fontSize="13" fontWeight="bold">
              CHRONO 1996
            </text>
            <text x="180" y="112" textAnchor="middle" fill="#f2be72" fontSize="10" fontFamily="monospace">
              GOLD PIN EDITION
            </text>
            <rect x="122" y="152" width="116" height="22" rx="2" fill="#b48a34" />
          </g>
        )}

        {visualKind === "pc_ram_stick" && (
          <g>
            <rect x="52" y="76" width="256" height="70" rx="5" fill="#1e5c3a" stroke="#7fd1a0" strokeWidth="2" />
            {[74, 108, 142, 176, 210, 244].map((x) => (
              <rect key={x} x={x} y="90" width="24" height="32" rx="2" fill="#171b22" stroke="#475569" />
            ))}
            <rect x="60" y="136" width="240" height="10" fill="#d9a441" />
          </g>
        )}

        {/* Interactive Clickable Grime Spots */}
        {GRIME_SPOTS.map((spot) => {
          const cleaned = wipedIds.includes(spot.id);
          if (cleaned) {
            return (
              <g key={spot.id} className="restore-sparkle">
                <circle cx={spot.cx} cy={spot.cy} r="5" fill="#f7e3a1" opacity="0.9" />
              </g>
            );
          }
          return (
            <g
              key={spot.id}
              className="restore-grime-spot"
              role="button"
              tabIndex={0}
              aria-label={`Wipe ${spot.label}`}
              onClick={() => onWipeSpot(spot.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onWipeSpot(spot.id);
                }
              }}
            >
              <circle
                cx={spot.cx}
                cy={spot.cy}
                r={spot.r}
                fill="rgba(110, 84, 58, 0.78)"
                stroke="#f2be72"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
              <text
                x={spot.cx}
                y={spot.cy + 4}
                textAnchor="middle"
                fill="#fff6e6"
                fontSize="9"
                fontWeight="bold"
              >
                WIPE
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function DeskRestorationModal({
  flipInventory,
  onCompleteRestoration,
  onClose,
}: DeskRestorationModalProps) {
  const rawItems = flipInventory.filter((i) => i.status === "on_desk_raw");
  const restoredItems = flipInventory.filter((i) => i.status === "restored_ready");

  const [selectedFlipId, setSelectedFlipId] = useState<string>(
    rawItems[0]?.flipId ?? "",
  );
  const [wipedIds, setWipedIds] = useState<string[]>([]);
  const [hardwareTested, setHardwareTested] = useState(false);
  const [photoSnapped, setPhotoSnapped] = useState(false);
  const [flashOn, setFlashOn] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const activeItem =
    rawItems.find((i) => i.flipId === selectedFlipId) ?? rawItems[0] ?? null;

  const allCleaned = wipedIds.length >= GRIME_SPOTS.length;

  const resetSteps = (nextId: string) => {
    setSelectedFlipId(nextId);
    setWipedIds([]);
    setHardwareTested(false);
    setPhotoSnapped(false);
  };

  const handleWipeSpot = (spotId: string) => {
    if (wipedIds.includes(spotId)) return;
    playOrionSfx("click");
    setWipedIds((prev) => [...prev, spotId]);
  };

  const handleSnapPhoto = () => {
    if (!allCleaned || !hardwareTested || photoSnapped) return;
    playOrionSfx("confirm");
    setFlashOn(true);
    setPhotoSnapped(true);
    window.setTimeout(() => setFlashOn(false), 260);
  };

  const handleFinish = () => {
    if (!activeItem || !allCleaned || !hardwareTested || !photoSnapped) return;
    playOrionSfx("download_done");
    onCompleteRestoration(activeItem.flipId, 26);
    setNotice(
      `Restored & photographed ${activeItem.title} (+26% verified BidBay resale value)! Boot your Room 206 PC to list it on bidbay.local.`,
    );
    const remaining = rawItems.filter((i) => i.flipId !== activeItem.flipId);
    resetSteps(remaining[0]?.flipId ?? "");
  };

  return (
    <div
      className="world-station-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Room 206 Desk Restoration Mat"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="world-station-modal restore-modal">
        <header className="world-station-modal__head">
          <div>
            <h2>
              <Wrench size={18} />
              <span>Room 206 — Secondhand Restoration &amp; Photo Mat</span>
            </h2>
            <small>
              Clean grime spots by hand, verify hardware function, and take a crisp digicam
              photo before reselling on BidBay.
            </small>
          </div>
          <button type="button" className="ws-btn" onClick={onClose}>
            <X size={14} />
            <span>Close</span>
          </button>
        </header>

        <div className="world-station-modal__body">
          {notice && (
            <div className="ws-banner ws-banner--ok">
              <span>{notice}</span>
            </div>
          )}

          {rawItems.length === 0 ? (
            <div className="restore-empty">
              <Sparkles size={26} />
              <h3>Desk Mat Is Clear</h3>
              <p>
                No uncleaned BidBay finds on your desk right now. Win a secondhand
                auction on <strong>bidbay.local</strong> and pick up the physical
                parcel from your <strong>Upper Landing Mailbox</strong> to restore it here.
              </p>
              {restoredItems.length > 0 && (
                <div className="restore-ready-list">
                  <strong>Ready to List on BidBay ({restoredItems.length}):</strong>
                  {restoredItems.map((it) => (
                    <div key={it.flipId} className="restore-ready-row">
                      <CheckCircle2 size={14} />
                      <span>{it.title}</span>
                      <span>+{it.restorationBonusPct}% Mint Value</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="restore-grid">
              <aside className="restore-sidebar">
                <div className="restore-sidebar__title">
                  On Your Desk ({rawItems.length})
                </div>
                {rawItems.map((item) => (
                  <button
                    key={item.flipId}
                    type="button"
                    className={`restore-item-btn ${
                      activeItem?.flipId === item.flipId
                        ? "restore-item-btn--active"
                        : ""
                    }`}
                    onClick={() => {
                      playOrionSfx("click");
                      resetSteps(item.flipId);
                    }}
                  >
                    <strong>{item.title}</strong>
                    <span>{item.category} · Needs cleaning</span>
                  </button>
                ))}
              </aside>

              {activeItem && (
                <section className="restore-workarea">
                  <div className="restore-workarea__head">
                    <div>
                      <h3>{activeItem.title}</h3>
                      <span>
                        Step 1: Click all 4 smudge circles · Step 2: Function Test · Step 3: Listing Photo
                      </span>
                    </div>
                    <strong className="orion-num">
                      {wipedIds.length}/{GRIME_SPOTS.length} Clean
                    </strong>
                  </div>

                  <ItemVisualGraphic
                    visualKind={activeItem.visualKind}
                    wipedIds={wipedIds}
                    onWipeSpot={handleWipeSpot}
                    flashOn={flashOn}
                  />

                  <div className="restore-steps">
                    <div
                      className={`restore-step ${
                        allCleaned ? "restore-step--done" : ""
                      }`}
                    >
                      <span>1. Wipe Surface Dust &amp; Smudges</span>
                      <strong>
                        {allCleaned
                          ? "Spotless"
                          : `${wipedIds.length}/${GRIME_SPOTS.length} Wiped`}
                      </strong>
                    </div>

                    <div
                      className={`restore-step ${
                        hardwareTested ? "restore-step--done" : ""
                      }`}
                    >
                      <span>2. Mechanical &amp; Contact Check</span>
                      <button
                        type="button"
                        className="ws-btn ws-btn--accent"
                        disabled={!allCleaned || hardwareTested}
                        onClick={() => {
                          playOrionSfx("cd_spin");
                          setHardwareTested(true);
                        }}
                      >
                        {hardwareTested ? "Tested OK" : "Run Hardware Test"}
                      </button>
                    </div>

                    <div
                      className={`restore-step ${
                        photoSnapped ? "restore-step--done" : ""
                      }`}
                    >
                      <span>3. Snap 1.3MP Digicam Photo</span>
                      <button
                        type="button"
                        className="ws-btn ws-btn--accent"
                        disabled={!allCleaned || !hardwareTested || photoSnapped}
                        onClick={handleSnapPhoto}
                      >
                        <Camera size={14} />
                        <span>{photoSnapped ? "Photo Saved" : "Snap Photo"}</span>
                      </button>
                    </div>
                  </div>

                  <div className="restore-footer">
                    <button
                      type="button"
                      className="ws-btn ws-btn--accent restore-complete-btn"
                      disabled={!allCleaned || !hardwareTested || !photoSnapped}
                      onClick={handleFinish}
                    >
                      <CheckCircle2 size={15} />
                      <span>Pack Restored Item (+26% BidBay Value)</span>
                    </button>
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
