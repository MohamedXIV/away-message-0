import { useState } from "react";
import {
  Cpu,
  Disc,
  HardDrive,
  Monitor,
  Power,
  ShieldAlert,
  Wrench,
  X,
} from "lucide-react";

import {
  computeTotalRamMb,
  getHardwareCatalogPart,
  type ModularPcHardware,
  type OwnedHardwarePart,
} from "../../computer/hardwareSystem";

export interface HardwareWorkbenchModalProps {
  readonly hardware: ModularPcHardware;
  readonly powerState: "off" | "booting" | "on";
  readonly ownedParts: readonly OwnedHardwarePart[];
  readonly onPowerOffPc: () => void;
  readonly onInstallPart: (
    ownedId: string,
    replaceRamSlotIndex?: number,
  ) => { readonly ok: boolean; readonly message: string };
  readonly onEjectDisc: () => void;
  readonly onBootPc: () => void;
  readonly onClose: () => void;
}

export function HardwareWorkbenchModal({
  hardware,
  powerState,
  ownedParts,
  onPowerOffPc,
  onInstallPart,
  onEjectDisc,
  onBootPc,
  onClose,
}: HardwareWorkbenchModalProps) {
  const [feedback, setFeedback] = useState<{ readonly ok: boolean; readonly text: string } | null>(
    null,
  );
  const [ramReplaceSlot, setRamReplaceSlot] = useState<number>(0);

  const isPoweredOn = powerState !== "off";
  const ramFull = hardware.ramSticks.length >= hardware.motherboard.ramSlots;
  const totalRamMb = computeTotalRamMb(hardware);

  return (
    <div
      className="world-station-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Room 206 PC Tower Hardware Workbench"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="world-station-modal">
        <header className="world-station-modal__head">
          <div>
            <h2>
              <Wrench size={18} />
              <span>Room 206 — PC Tower Hardware Workbench</span>
              <span
                className={
                  isPoweredOn ? "ws-power-pill ws-power-pill--on" : "ws-power-pill ws-power-pill--off"
                }
              >
                {isPoweredOn ? "POWER ON" : "SAFE · OFF"}
              </span>
            </h2>
            <small>
              Physical modular components · Power off the tower before swapping internal parts (CDs
              may be inserted while on)
            </small>
          </div>
          <button type="button" className="ws-btn" onClick={onClose}>
            <X size={14} />
            <span>Close</span>
          </button>
        </header>

        <div className="world-station-modal__body">
          {isPoweredOn ? (
            <div className="ws-banner ws-banner--warn">
              <span>
                <ShieldAlert size={15} className="ws-inline-ico" />
                <strong>Tower Is Powered ON:</strong> Internal component swaps are locked for
                electrical safety. Shut down first to install RAM, CPU, HDD, PCI cards, or monitors.
              </span>
              <button type="button" className="ws-btn ws-btn--accent" onClick={onPowerOffPc}>
                <Power size={13} />
                <span>Shut Down PC</span>
              </button>
            </div>
          ) : (
            <div className="ws-banner ws-banner--ok">
              <span>
                <strong>Case Open &amp; Safely Powered Off:</strong> You can install or swap any
                compatible hardware part from your spare inventory below.
              </span>
              <button
                type="button"
                className="ws-btn ws-btn--accent"
                onClick={() => {
                  onClose();
                  onBootPc();
                }}
              >
                <Monitor size={13} />
                <span>Close Case &amp; Boot PC</span>
              </button>
            </div>
          )}

          {feedback && (
            <div className={feedback.ok ? "ws-banner ws-banner--ok" : "ws-banner ws-banner--warn"}>
              <span>{feedback.text}</span>
            </div>
          )}

          <div className="ws-grid">
            <section className="ws-panel">
              <h3>
                <Cpu size={15} />
                <span className="orion-num">
                  Currently Installed Hardware ({totalRamMb} MB RAM)
                </span>
              </h3>

              {/* Visual DIMM RAM Slot Strip */}
              <div className="ws-ram-board">
                <div className="ws-ram-board__head">
                  <span>Motherboard DIMM Banks</span>
                  <span className="orion-num">
                    {hardware.ramSticks.length} / {hardware.motherboard.ramSlots} populated
                  </span>
                </div>
                <div className="ws-ram-slots">
                  {Array.from({ length: hardware.motherboard.ramSlots }, (_, idx) => {
                    const stick = hardware.ramSticks[idx];
                    return (
                      <div
                        key={idx}
                        className={
                          stick ? "ws-ram-slot ws-ram-slot--filled" : "ws-ram-slot ws-ram-slot--empty"
                        }
                      >
                        <small className="orion-num">DIMM #{idx + 1}</small>
                        <strong>{stick ? stick.name : "Empty Slot"}</strong>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="ws-slot-row">
                <span>Motherboard</span>
                <strong>{hardware.motherboard.name}</strong>
              </div>
              <div className="ws-slot-row">
                <span>CPU</span>
                <strong>{hardware.cpu.name}</strong>
              </div>
              <div className="ws-slot-row">
                <span>IDE Hard Drive</span>
                <strong>{hardware.storage.name}</strong>
              </div>
              <div className="ws-slot-row">
                <span>Network / Modem</span>
                <strong>{hardware.networkCard.name}</strong>
              </div>
              <div className="ws-slot-row">
                <span>Sound Card</span>
                <strong>{hardware.soundCard.name}</strong>
              </div>
              <div className="ws-slot-row">
                <span>Optical Drive</span>
                <strong>{hardware.opticalDrive.name}</strong>
              </div>
              <div className="ws-slot-row">
                <span>Monitor</span>
                <strong>{hardware.monitor.name}</strong>
              </div>
              <div className="ws-slot-row">
                <span>CD-ROM Tray</span>
                <strong>{hardware.insertedDisc ? hardware.insertedDisc.title : "Empty"}</strong>
                {hardware.insertedDisc && (
                  <button
                    type="button"
                    className="ws-btn"
                    onClick={() => {
                      onEjectDisc();
                      setFeedback({
                        ok: true,
                        text: "Ejected disc back into your hardware inventory.",
                      });
                    }}
                  >
                    <Disc size={12} />
                    <span>Eject</span>
                  </button>
                )}
              </div>
            </section>

            <section className="ws-panel">
              <h3>
                <HardDrive size={15} />
                <span className="orion-num">Owned Parts &amp; Discs ({ownedParts.length})</span>
              </h3>

              {ramFull &&
                ownedParts.some((o) => getHardwareCatalogPart(o.partId)?.slotKind === "ram") && (
                  <div className="ws-slot-row">
                    <span>All RAM slots full — replace:</span>
                    <select
                      className="ws-select"
                      value={ramReplaceSlot}
                      onChange={(e) => setRamReplaceSlot(Number(e.target.value))}
                    >
                      {hardware.ramSticks.map((stick, idx) => (
                        <option key={`${stick.partId}_${idx}`} value={idx}>
                          Slot #{idx + 1} ({stick.name})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

              {ownedParts.length === 0 ? (
                <p className="ws-empty-note">
                  No spare hardware parts on hand yet. Visit{" "}
                  <strong>Alderbrook Byte &amp; Circuit</strong> on Alder Ave. for walk-in parts, or
                  order from <strong>TechMart / BidBay</strong> and collect delivered parcels from
                  your Upper Landing Mailbox!
                </p>
              ) : (
                ownedParts.map((owned) => {
                  const spec = getHardwareCatalogPart(owned.partId);
                  if (!spec) return null;
                  const isDisc = spec.slotKind === "os_disc" || spec.slotKind === "media_disc";
                  return (
                    <div key={owned.ownedId} className="ws-card">
                      <div>
                        <strong>{spec.displayName}</strong>
                        <small>{spec.shortSpec}</small>
                      </div>
                      <button
                        type="button"
                        className="ws-btn ws-btn--accent"
                        disabled={!isDisc && isPoweredOn}
                        onClick={() => {
                          const res = onInstallPart(
                            owned.ownedId,
                            spec.slotKind === "ram" && ramFull ? ramReplaceSlot : undefined,
                          );
                          setFeedback({ ok: res.ok, text: res.message });
                        }}
                      >
                        {isDisc
                          ? "Insert Disc"
                          : spec.slotKind === "ram" && ramFull
                            ? "Swap RAM"
                            : "Install"}
                      </button>
                    </div>
                  );
                })
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
